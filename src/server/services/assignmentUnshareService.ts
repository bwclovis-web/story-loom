import {
  DEDICATED_UNSHARE_KIND,
  dedicatedUnshareToken,
  type DedicatedUnshareDependent,
  type DedicatedUnsharePreview,
  type DedicatedUnshareRecord,
} from "@/domain/dedicatedUnshare";
import { errorIssue, type Issue } from "@/domain/issues";
import { parseJsonObject } from "@/domain/json";
import { collectStructuredReferenceIds } from "@/domain/referenceCopy";
import { CHARACTER_DEVELOPMENT_KEY } from "@/domain/characterDevelopment";
import { isWorldType } from "@/ui/world";
import type { Db, DbOrTx, Tx } from "../db";
import { writeAudit } from "./auditService";
import { createWorkspaceBackup } from "./backupService";
import { MutationRejectedError, NotFoundError } from "./errors";
import { resolveAvailableImage } from "./imageService";
import { listSeriesBookProjects } from "./projectService";
import { resolveAvailableReference } from "./seriesBibleService";
import { seriesSchemaStatus } from "./seriesMappingApplyService";
import { membershipReaderEnabled } from "./seriesReaderMode";
import { LIVE_PROJECT } from "./trashFilters";
import { writeRecordWorldScopeInTx } from "./assignmentService";

/**
 * Assignment-owned dedicated unshare.
 * Changes selected home references from series scope to book scope.
 * Does not detach membership, copy, remap, transfer, or delete dependents.
 */

export const DEDICATED_UNSHARE_AUDIT = "project.assign";

export type DedicatedUnsharePreviewResult =
  | { status: "ready"; preview: DedicatedUnsharePreview }
  | { status: "rejected"; issues: Issue[] };

export type DedicatedUnshareApplyResult =
  | { status: "applied"; projectId: string; recordIds: string[]; assignmentRevision: number }
  | { status: "rejected"; issues: Issue[] };

export interface DedicatedUnshareInput {
  workspaceId: string;
  seriesId: string;
  projectId: string;
  recordIds: string[];
}

export async function previewDedicatedUnshare(
  db: DbOrTx,
  input: DedicatedUnshareInput,
): Promise<DedicatedUnsharePreviewResult> {
  const gate = await gateUnshare(db, input);
  if (gate.status === "rejected") return gate;

  const selected = uniqueIds(input.recordIds);
  const records = await loadHomeSeriesRecords(db, gate.projectId);
  const siblings = (await listSeriesBookProjects(db, gate.projectId)).filter((book) => book.id !== gate.projectId);
  const titles = new Map(
    (await db.project.findMany({ where: { workspaceId: gate.workspaceId }, select: { id: true, title: true } })).map(
      (row) => [row.id, row.title],
    ),
  );

  const previewRecords: DedicatedUnshareRecord[] = [];
  const blockers: string[] = [];
  for (const record of records) {
    const chosen = selected.includes(record.id);
    const dependents = await listUnshareDependents(db, {
      record,
      homeProjectId: gate.projectId,
      siblingIds: siblings.map((book) => book.id),
      titles,
    });
    if (chosen) {
      for (const dependent of dependents.filter((row) => row.blocking)) {
        blockers.push(dependent.explanation);
      }
    }
    previewRecords.push({
      recordId: record.id,
      title: record.title,
      homeProjectId: record.projectId,
      storedScope: record.worldScope,
      selected: chosen,
      dependents,
    });
  }

  for (const recordId of selected) {
    if (!records.some((record) => record.id === recordId)) {
      blockers.push("Unshare applies only to live series-shared World references owned by this book.");
    }
  }

  const body: Omit<DedicatedUnsharePreview, "previewToken"> = {
    kind: DEDICATED_UNSHARE_KIND,
    workspaceId: gate.workspaceId,
    seriesId: gate.seriesId,
    projectId: gate.projectId,
    assignmentRevision: gate.assignmentRevision,
    records: previewRecords,
    canApply: selected.length > 0 && blockers.length === 0,
    blockers: [...new Set(blockers)],
    writesNothing: true,
  };
  return { status: "ready", preview: { ...body, previewToken: dedicatedUnshareToken(body) } };
}

export async function applyDedicatedUnshare(
  db: Db,
  input: DedicatedUnshareInput & { previewToken: string; confirmed: boolean; actor?: string },
): Promise<DedicatedUnshareApplyResult> {
  if (!input.confirmed) {
    return rejected([errorIssue("APPROVAL_MISSING", "Confirm this unshare before it is written.")]);
  }
  if (!input.previewToken) {
    return rejected([errorIssue("INVALID_CHANGE", "A confirmed preview is required.")]);
  }
  const selected = uniqueIds(input.recordIds);
  if (!selected.length) {
    return rejected([errorIssue("INVALID_CHANGE", "Select at least one home reference to unshare. Nothing was written.")]);
  }

  try {
    return await db.$transaction(async (tx) => {
      const previewed = await previewDedicatedUnshare(tx, { ...input, recordIds: selected });
      if (previewed.status !== "ready") throw new MutationRejectedError(previewed.issues);
      const preview = previewed.preview;
      if (preview.previewToken !== input.previewToken) {
        throw new MutationRejectedError([
          errorIssue(
            "STALE_PREVIEW",
            "The books, stored scopes, dependents, or availability consequences changed after this preview. Nothing was written.",
          ),
        ]);
      }
      if (!preview.canApply) {
        throw new MutationRejectedError([
          errorIssue(
            "BACKUP_INTEGRITY",
            preview.blockers[0] ??
              "This unshare would leave a portable backup unrestorable. Resolve the listed dependents first. Nothing was written.",
          ),
        ]);
      }

      await requireRestorableBackup(tx, preview.workspaceId, "before");

      const live = await tx.project.findFirst({
        where: { id: preview.projectId, ...LIVE_PROJECT },
        select: { assignmentRevision: true },
      });
      if (!live || live.assignmentRevision !== preview.assignmentRevision) {
        throw new MutationRejectedError([
          errorIssue("STALE_PREVIEW", "This preview is out of date. Preview again, then apply."),
        ]);
      }

      for (const recordId of selected) {
        const record = await tx.record.findFirst({
          where: { id: recordId, projectId: preview.projectId, trashedAt: null },
          select: { id: true, worldScope: true, type: true },
        });
        if (!record || record.worldScope !== "series" || !isWorldType(record.type)) {
          throw new MutationRejectedError([
            errorIssue("TARGET_MISMATCH", "A selected reference is no longer an eligible home series reference. Nothing was written."),
          ]);
        }
        await writeRecordWorldScopeInTx(tx, record.id, "book");
      }

      const nextRevision = live.assignmentRevision + 1;
      await tx.project.update({
        where: { id: preview.projectId },
        data: { assignmentRevision: nextRevision },
      });

      await requireRestorableBackup(tx, preview.workspaceId, "after");

      const membership = await tx.seriesMembership.findUnique({
        where: { projectId: preview.projectId },
        select: { seriesId: true },
      });
      if (!membership || membership.seriesId !== preview.seriesId) {
        throw new MutationRejectedError([
          errorIssue("INVALID_CHANGE", "Unshare must leave series membership unchanged. Nothing was written."),
        ]);
      }

      await writeAudit(tx, {
        projectId: preview.projectId,
        action: DEDICATED_UNSHARE_AUDIT,
        actor: input.actor ?? "author",
        summary: `Unshared ${selected.length} World reference${selected.length === 1 ? "" : "s"} from series scope`,
        details: {
          operation: "dedicated_unshare",
          assignmentRevision: nextRevision,
          workspaceId: preview.workspaceId,
          seriesId: preview.seriesId,
          recordIds: selected,
          worldScope: { from: "series", to: "book" },
          membershipUnchanged: true,
          previewToken: preview.previewToken,
        },
      });

      return {
        status: "applied" as const,
        projectId: preview.projectId,
        recordIds: selected,
        assignmentRevision: nextRevision,
      };
    });
  } catch (error) {
    if (error instanceof MutationRejectedError) return rejected(error.issues);
    if (error instanceof NotFoundError) {
      return rejected([errorIssue("TARGET_MISMATCH", "That series or book was not found. Nothing was written.")]);
    }
    throw error;
  }
}

async function gateUnshare(
  db: DbOrTx,
  input: DedicatedUnshareInput,
): Promise<
  | { status: "ok"; workspaceId: string; seriesId: string; projectId: string; assignmentRevision: number }
  | { status: "rejected"; issues: Issue[] }
> {
  if (!membershipReaderEnabled()) {
    return {
      status: "rejected",
      issues: [errorIssue("INVALID_CHANGE", "Dedicated unshare requires the membership reader. Nothing was written.")],
    };
  }
  const schema = await seriesSchemaStatus(db);
  if (schema.status !== "ready") {
    return { status: "rejected", issues: [errorIssue("SERIES_SCHEMA_REQUIRED", schema.message)] };
  }
  const workspace = await db.workspace.findUnique({
    where: { id: input.workspaceId },
    select: { id: true, trashedAt: true },
  });
  if (!workspace || workspace.trashedAt) throw new NotFoundError(`Workspace ${input.workspaceId} not found`);
  const series = await db.series.findUnique({
    where: { id: input.seriesId },
    select: { id: true, workspaceId: true, trashedAt: true },
  });
  if (!series || series.workspaceId !== workspace.id) throw new NotFoundError(`Series ${input.seriesId} not found`);
  if (series.trashedAt) {
    return { status: "rejected", issues: [errorIssue("INVALID_CHANGE", "A trashed series cannot unshare references.")] };
  }
  const project = await db.project.findUnique({
    where: { id: input.projectId },
    select: { id: true, workspaceId: true, trashedAt: true, assignmentRevision: true },
  });
  if (!project || project.workspaceId !== workspace.id) throw new NotFoundError(`Project ${input.projectId} not found`);
  if (project.trashedAt) {
    return { status: "rejected", issues: [errorIssue("INVALID_CHANGE", "A book in the Trash cannot unshare references.")] };
  }
  const membership = await db.seriesMembership.findUnique({
    where: { projectId: project.id },
    select: { seriesId: true, workspaceId: true },
  });
  if (!membership || membership.seriesId !== series.id || membership.workspaceId !== workspace.id) {
    return { status: "rejected", issues: [errorIssue("INVALID_CHANGE", "That book is not a live member of this series.")] };
  }
  return {
    status: "ok",
    workspaceId: workspace.id,
    seriesId: series.id,
    projectId: project.id,
    assignmentRevision: project.assignmentRevision,
  };
}

async function loadHomeSeriesRecords(db: DbOrTx, projectId: string) {
  return db.record.findMany({
    where: { projectId, worldScope: "series", trashedAt: null },
    select: { id: true, projectId: true, title: true, type: true, worldScope: true, fields: true },
    orderBy: [{ title: "asc" }, { id: "asc" }],
  }).then((rows) => rows.filter((row) => isWorldType(row.type)));
}

async function listUnshareDependents(
  db: DbOrTx,
  input: {
    record: { id: string; title: string; projectId: string };
    homeProjectId: string;
    siblingIds: string[];
    titles: Map<string, string>;
  },
): Promise<DedicatedUnshareDependent[]> {
  const viewerIds = [input.homeProjectId, ...input.siblingIds];
  const images = await db.recordImage.findMany({
    where: { recordId: input.record.id },
    select: { id: true },
  });
  const imageIds = images.map((image) => image.id);
  const [pins, cards, maps, placeFrom, placeTo, recordFrom, recordTo, links, readingPins, sceneLocations, weaveRefs, facts, evidence, eventLocations] =
    await Promise.all([
      db.worldMapPin.findMany({
        where: { recordId: input.record.id, projectId: { in: viewerIds } },
        select: { id: true, projectId: true },
      }),
      db.boardCard.findMany({
        where: {
          projectId: { in: viewerIds },
          OR: [{ recordId: input.record.id }, ...(imageIds.length ? [{ imageId: { in: imageIds } }] : [])],
        },
        select: { id: true, projectId: true, recordId: true, imageId: true },
      }),
      imageIds.length
        ? db.worldMap.findMany({
            where: { projectId: { in: viewerIds }, imageId: { in: imageIds } },
            select: { id: true, projectId: true, title: true },
          })
        : Promise.resolve([]),
      db.placeRelation.findMany({
        where: { projectId: { in: viewerIds }, fromRecordId: input.record.id },
        select: { id: true, projectId: true, scope: true },
      }),
      db.placeRelation.findMany({
        where: { projectId: { in: viewerIds }, toRecordId: input.record.id },
        select: { id: true, projectId: true, scope: true },
      }),
      db.recordRelation.findMany({
        where: { projectId: { in: viewerIds }, fromRecordId: input.record.id },
        select: { id: true, projectId: true, scope: true },
      }),
      db.recordRelation.findMany({
        where: { projectId: { in: viewerIds }, toRecordId: input.record.id },
        select: { id: true, projectId: true, scope: true },
      }),
      db.recordLink.findMany({
        where: { toRecordId: input.record.id },
        select: { id: true, projectId: true },
      }),
      db.readingPin.findMany({
        where: { recordId: input.record.id },
        select: { id: true, projectId: true },
      }),
      db.sceneLocation.findMany({
        where: { locationRecordId: input.record.id },
        select: { id: true, projectId: true },
      }),
      db.weaveBeatWorldRef.findMany({
        where: { recordId: input.record.id },
        select: { id: true, projectId: true },
      }),
      db.establishedFact.findMany({
        where: { subjectRecordId: input.record.id },
        select: { id: true, projectId: true },
      }),
      db.factEvidence.findMany({
        where: { sourceRecordId: input.record.id },
        select: { id: true, projectId: true },
      }),
      db.storyEventLocation.findMany({
        where: { locationRecordId: input.record.id },
        select: { id: true, projectId: true },
      }),
    ]);

  const dependents: DedicatedUnshareDependent[] = [];
  const push = async (
    kind: string,
    dependentId: string,
    viewingProjectId: string,
    imageId: string | null,
    extraBlocking: boolean,
  ) => {
    const sibling = viewingProjectId !== input.homeProjectId;
    const available = imageId
      ? Boolean(await resolveAvailableImage(db, viewingProjectId, imageId))
      : Boolean(await resolveAvailableReference(db, viewingProjectId, input.record.id));
    const trashedRecord = await db.record.findFirst({
      where: { id: input.record.id },
      select: { trashedAt: true },
    });
    const blocking = sibling || extraBlocking;
    dependents.push({
      id: `${kind}:${dependentId}:${viewingProjectId}`,
      kind,
      dependentId,
      recordId: input.record.id,
      recordTitle: input.record.title,
      viewingProjectId,
      viewingTitle: input.titles.get(viewingProjectId) ?? viewingProjectId,
      trashed: Boolean(trashedRecord?.trashedAt),
      blocking,
      explanation: blocking
        ? `${kind} ${dependentId} in ${input.titles.get(viewingProjectId) ?? viewingProjectId} cites ${input.record.title}. After unshare, a version 2 backup would be unrestorable while this dependent remains.`
        : `${kind} ${dependentId} in ${input.titles.get(viewingProjectId) ?? viewingProjectId} stays with ${input.record.title}.`,
    });
    void available;
  };

  for (const pin of pins) await push("world_map_pin", pin.id, pin.projectId, null, pin.projectId !== input.homeProjectId);
  for (const card of cards) {
    await push(card.imageId && card.recordId !== input.record.id ? "board_card_image" : "board_card", card.id, card.projectId, card.imageId, card.projectId !== input.homeProjectId);
  }
  for (const map of maps) await push("world_map_image", map.id, map.projectId, null, map.projectId !== input.homeProjectId);
  for (const relation of [...placeFrom, ...placeTo]) {
    await push("place_relation", relation.id, relation.projectId, null, relation.projectId !== input.homeProjectId || relation.scope === "series");
  }
  for (const relation of [...recordFrom, ...recordTo]) {
    await push("record_relation", relation.id, relation.projectId, null, relation.projectId !== input.homeProjectId || relation.scope === "series");
  }
  for (const link of links) await push("manuscript_link", link.id, link.projectId, null, link.projectId !== input.homeProjectId);
  for (const pin of readingPins) await push("reading_pin", pin.id, pin.projectId, null, pin.projectId !== input.homeProjectId);
  for (const location of sceneLocations) {
    await push("scene_location", location.id, location.projectId, null, location.projectId !== input.homeProjectId);
  }
  for (const ref of weaveRefs) {
    await push("weave_world_ref", ref.id, ref.projectId, null, ref.projectId !== input.homeProjectId);
  }
  for (const fact of facts) {
    await push("established_fact", fact.id, fact.projectId, null, fact.projectId !== input.homeProjectId);
  }
  for (const row of evidence) {
    await push("fact_evidence", row.id, row.projectId, null, row.projectId !== input.homeProjectId);
  }
  for (const location of eventLocations) {
    await push("story_event_location", location.id, location.projectId, null, location.projectId !== input.homeProjectId);
  }

  const cited = await db.record.findMany({
    where: { projectId: { in: viewerIds } },
    select: { id: true, projectId: true, title: true, fields: true, trashedAt: true },
  });
  for (const row of cited) {
    const fields = parseJsonObject(row.fields);
    const ids = collectStructuredReferenceIds(fields);
    if (!ids.recordIds.includes(input.record.id)) continue;
    const characterOnly =
      CHARACTER_DEVELOPMENT_KEY in fields &&
      collectStructuredReferenceIds({ ...fields, [CHARACTER_DEVELOPMENT_KEY]: undefined }).recordIds.includes(input.record.id) ===
        false;
    await push(
      characterOnly ? "character_development" : "structured_field",
      row.id,
      row.projectId,
      null,
      row.projectId !== input.homeProjectId,
    );
  }

  return dependents;
}

async function requireRestorableBackup(tx: Tx, workspaceId: string, when: "before" | "after"): Promise<void> {
  try {
    const backup = await createWorkspaceBackup(tx, workspaceId);
    if (backup.formatVersion !== 1 && backup.formatVersion !== 2) {
      throw new Error("The workspace backup format is not restorable. Nothing was written.");
    }
  } catch (error) {
    throw new MutationRejectedError([
      errorIssue(
        "BACKUP_INTEGRITY",
        error instanceof Error
          ? error.message
          : when === "before"
            ? "The workspace backup could not be created. Nothing was written."
            : "This unshare would leave a portable backup unrestorable. Nothing was written.",
      ),
    ]);
  }
}

function uniqueIds(ids: readonly string[]): string[] {
  return [...new Set(ids.map((id) => id.trim()).filter(Boolean))].sort();
}

function rejected(issues: Issue[]): DedicatedUnshareApplyResult {
  return { status: "rejected", issues };
}
