import {
  OWNERSHIP_TRANSFER_ACTION,
  OWNERSHIP_TRANSFER_KIND,
  parseLiveTransferEvents,
  parseOwnershipTransferPayload,
} from "@/backup/ownershipTransferLineage";
import { errorIssue, type Issue } from "@/domain/issues";
import { newId } from "@/domain/ids";
import {
  OWNERSHIP_TRANSFER_PREVIEW_KIND,
  isTransferableWorldReferenceType,
  ownershipTransferToken,
  type OwnershipTransferAvailability,
  type OwnershipTransferDependent,
  type OwnershipTransferItem,
  type OwnershipTransferPreview,
} from "@/domain/ownershipTransfer";
import type { Db, DbOrTx, Tx } from "../db";
import { writeAudit } from "./auditService";
import { createWorkspaceBackup } from "./backupService";
import { MutationRejectedError, NotFoundError } from "./errors";
import { resolveAvailableImage } from "./imageService";
import { findProject, listSeriesBookProjects } from "./projectService";
import { resolveAvailableReference } from "./seriesBibleService";
import { LIVE_PROJECT, LIVE_RECORD } from "./trashFilters";

/**
 * Documented structural writer for identity-preserving World-reference home changes.
 * Relocates Record.projectId. Does not rewrite historical Source rows, create a
 * content revision, unlock protection, or change worldScope, membership, or canon.
 */

const UI_ACTOR = "author";

export interface OwnershipTransferInput {
  viewingProjectId: string;
  destinationProjectId: string;
  recordIds: string[];
}

export type OwnershipTransferPreviewResult =
  | { status: "ready"; preview: OwnershipTransferPreview }
  | { status: "rejected"; issues: Issue[] };

export type OwnershipTransferApplyResult =
  | { status: "applied"; recordIds: string[]; destinationProjectId: string }
  | { status: "rejected"; issues: Issue[] };

export async function previewOwnershipTransfer(
  db: DbOrTx,
  input: OwnershipTransferInput,
): Promise<OwnershipTransferPreviewResult> {
  const viewing = await findProject(db, input.viewingProjectId);
  if (!viewing || viewing.workspace.trashedAt) {
    return rejectedPreview([errorIssue("TARGET_MISMATCH", "That book was not found.")]);
  }

  const recordIds = uniqueIds(input.recordIds);
  if (!recordIds.length) {
    return rejectedPreview([errorIssue("INVALID_CHANGE", "Select at least one World reference to transfer.")]);
  }
  if (!input.destinationProjectId) {
    return rejectedPreview([errorIssue("INVALID_CHANGE", "Select a destination book.")]);
  }

  const destination = await db.project.findFirst({
    where: { id: input.destinationProjectId, workspaceId: viewing.workspaceId, ...LIVE_PROJECT },
    select: { id: true, title: true, workspaceId: true },
  });
  if (!destination) {
    return rejectedPreview([
      errorIssue("INVALID_CHANGE", "The destination book is missing, trashed, or outside this workspace."),
    ]);
  }

  const seriesGate = await liveSeriesGate(db, [viewing.id, destination.id]);
  if (seriesGate) return rejectedPreview([errorIssue("INVALID_CHANGE", seriesGate)]);

  const titles = await projectTitles(db, viewing.workspaceId);
  const items: OwnershipTransferItem[] = [];
  const availability: OwnershipTransferAvailability[] = [];
  const blockers: string[] = [];

  for (const recordId of recordIds) {
    const item = await previewOneTransfer(db, {
      viewingProjectId: viewing.id,
      workspaceId: viewing.workspaceId,
      destination,
      recordId,
      titles,
    });
    items.push(item);
    blockers.push(...item.blockers);
    availability.push(
      ...(await listAvailability(db, {
        recordId: item.recordId,
        recordTitle: item.title,
        fromProjectId: item.fromProjectId,
        toProjectId: item.toProjectId,
        storedScope: item.storedScope,
        titles,
      })),
    );
  }

  const body: Omit<OwnershipTransferPreview, "previewToken"> = {
    kind: OWNERSHIP_TRANSFER_PREVIEW_KIND,
    viewingProjectId: viewing.id,
    workspaceId: viewing.workspaceId,
    destinationProjectId: destination.id,
    recordIds,
    items,
    availability,
    canApply: items.length > 0 && blockers.length === 0,
    blockers: [...new Set(blockers)],
    writesNothing: true,
  };
  return { status: "ready", preview: { ...body, previewToken: ownershipTransferToken(body) } };
}

export async function applyOwnershipTransfer(
  db: Db,
  input: OwnershipTransferInput & { previewToken: string; confirmed: boolean; actor?: string },
): Promise<OwnershipTransferApplyResult> {
  if (!input.confirmed) {
    return rejectedApply([errorIssue("APPROVAL_MISSING", "Confirm this ownership transfer before it is written.")]);
  }
  if (!input.previewToken) {
    return rejectedApply([errorIssue("INVALID_CHANGE", "A confirmed preview is required.")]);
  }

  try {
    return await db.$transaction(async (tx) => {
      const previewed = await previewOwnershipTransfer(tx, input);
      if (previewed.status !== "ready") throw new MutationRejectedError(previewed.issues);
      const preview = previewed.preview;
      if (preview.previewToken !== input.previewToken) {
        throw new MutationRejectedError([
          errorIssue(
            "STALE_PREVIEW",
            "The books, records, dependents, or availability consequences changed after this preview. Nothing was written.",
          ),
        ]);
      }
      if (!preview.canApply) {
        throw new MutationRejectedError([
          errorIssue(
            "BACKUP_INTEGRITY",
            preview.blockers[0] ??
              "This transfer would leave a portable backup unrestorable. Resolve the listed dependents first. Nothing was written.",
          ),
        ]);
      }

      await requireRestorableBackup(tx, preview.workspaceId, "before");

      const transferredAt = new Date().toISOString();
      for (const item of preview.items) {
        const live = await tx.record.findFirst({
          where: {
            id: item.recordId,
            projectId: preview.viewingProjectId,
            ...LIVE_RECORD,
          },
          select: {
            id: true,
            projectId: true,
            type: true,
            currentRevision: true,
            protected: true,
            authorityStatus: true,
            worldScope: true,
            body: true,
            title: true,
            fields: true,
          },
        });
        if (
          !live ||
          live.projectId !== preview.viewingProjectId ||
          !isTransferableWorldReferenceType(live.type) ||
          live.currentRevision !== item.currentRevision
        ) {
          throw new MutationRejectedError([
            errorIssue("STALE_PREVIEW", "A selected reference changed after this preview. Nothing was written."),
          ]);
        }

        const images = await tx.recordImage.findMany({
          where: { recordId: live.id },
          select: { id: true },
          orderBy: { id: "asc" },
        });
        const proofreadRuns = await tx.proofreadRun.findMany({
          where: { recordId: live.id },
          select: { id: true },
          orderBy: { id: "asc" },
        });
        const imageIds = images.map((image) => image.id);
        const proofreadRunIds = proofreadRuns.map((run) => run.id);

        await tx.record.update({
          where: { id: live.id },
          data: { projectId: preview.destinationProjectId },
        });
        if (imageIds.length) {
          await tx.recordImage.updateMany({
            where: { id: { in: imageIds } },
            data: { projectId: preview.destinationProjectId },
          });
        }
        if (proofreadRunIds.length) {
          await tx.proofreadRun.updateMany({
            where: { id: { in: proofreadRunIds } },
            data: { projectId: preview.destinationProjectId },
          });
        }

        const sequence = await nextTransferSequence(tx, live.id);
        await writeAudit(tx, {
          projectId: preview.destinationProjectId,
          action: OWNERSHIP_TRANSFER_ACTION,
          actor: input.actor ?? UI_ACTOR,
          summary: `Transferred World reference home to another book`,
          details: {
            kind: OWNERSHIP_TRANSFER_KIND,
            eventId: newId("aud"),
            sequence,
            recordId: live.id,
            recordRevision: live.currentRevision,
            fromProjectId: item.fromProjectId,
            toProjectId: preview.destinationProjectId,
            workspaceId: preview.workspaceId,
            imageIds,
            proofreadRunIds,
            transferredAt,
            previewToken: preview.previewToken,
          },
        });
      }

      await requireRestorableBackup(tx, preview.workspaceId, "after");

      return {
        status: "applied" as const,
        recordIds: preview.recordIds,
        destinationProjectId: preview.destinationProjectId,
      };
    });
  } catch (error) {
    if (error instanceof MutationRejectedError) return rejectedApply(error.issues);
    if (error instanceof NotFoundError) {
      return rejectedApply([errorIssue("TARGET_MISMATCH", "A selected book or reference was not found. Nothing was written.")]);
    }
    throw error;
  }
}

async function previewOneTransfer(
  db: DbOrTx,
  input: {
    viewingProjectId: string;
    workspaceId: string;
    destination: { id: string; title: string };
    recordId: string;
    titles: Map<string, string>;
  },
): Promise<OwnershipTransferItem> {
  const blockers: string[] = [];
  const record = await db.record.findFirst({
    where: { id: input.recordId, projectId: input.viewingProjectId, ...LIVE_RECORD },
    select: {
      id: true,
      projectId: true,
      type: true,
      title: true,
      currentRevision: true,
      protected: true,
      authorityStatus: true,
      worldScope: true,
      parentRecordId: true,
      groupId: true,
      draftId: true,
    },
  });

  if (!record) {
    blockers.push("Only live World references owned by this book can be transferred.");
    return emptyItem(input, blockers);
  }
  if (!isTransferableWorldReferenceType(record.type)) {
    blockers.push(
      "Only eligible live World references owned by this book can change home. Glossary terms, manuscript chapters, scenes, and notes stay where they are.",
    );
  }
  const home = await db.project.findFirst({
    where: { id: record.projectId, workspaceId: input.workspaceId, ...LIVE_PROJECT },
    select: { id: true, title: true },
  });
  if (!home) {
    blockers.push("The current home book is missing, trashed, or outside this workspace.");
  }
  if (record.projectId === input.destination.id) {
    blockers.push("The destination book must differ from the current home.");
  }
  if (record.parentRecordId || record.groupId || record.draftId) {
    blockers.push("A World reference with manuscript structure cannot change home.");
  }

  const seriesGate = home ? await liveSeriesGate(db, [home.id, input.destination.id]) : "The current home book is missing, trashed, or outside this workspace.";
  if (seriesGate) blockers.push(seriesGate);

  const images = await db.recordImage.findMany({
    where: { recordId: record.id },
    select: { id: true },
    orderBy: { id: "asc" },
  });
  const proofreadRuns = await db.proofreadRun.findMany({
    where: { recordId: record.id },
    select: { id: true },
    orderBy: { id: "asc" },
  });

  const dependents = home
    ? await listTransferDependents(db, {
        recordId: record.id,
        recordTitle: record.title,
        fromProjectId: home.id,
        toProjectId: input.destination.id,
        storedScope: record.worldScope,
        titles: input.titles,
      })
    : [];
  for (const dependent of dependents.filter((row) => row.blocking)) {
    blockers.push(dependent.explanation);
  }

  let nextSequence = 1;
  try {
    nextSequence = await nextTransferSequence(db, record.id);
  } catch (error) {
    blockers.push(error instanceof Error ? error.message : "Existing ownership-transfer lineage is malformed.");
  }

  return {
    recordId: record.id,
    title: record.title,
    type: record.type,
    fromProjectId: record.projectId,
    fromTitle: home?.title ?? input.titles.get(record.projectId) ?? record.projectId,
    toProjectId: input.destination.id,
    toTitle: input.destination.title,
    currentRevision: record.currentRevision,
    storedScope: record.worldScope,
    protected: record.protected,
    authorityStatus: record.authorityStatus,
    imageIds: images.map((image) => image.id),
    proofreadRunIds: proofreadRuns.map((run) => run.id),
    nextSequence,
    dependents,
    blockers: [...new Set(blockers)],
  };
}

async function listTransferDependents(
  db: DbOrTx,
  input: {
    recordId: string;
    recordTitle: string;
    fromProjectId: string;
    toProjectId: string;
    storedScope: string | null;
    titles: Map<string, string>;
  },
): Promise<OwnershipTransferDependent[]> {
  const workspaceProjects = [...input.titles.keys()];
  const destBooks = new Set((await listSeriesBookProjects(db, input.toProjectId)).map((book) => book.id));
  destBooks.add(input.toProjectId);

  const citationKeeps = (citingProjectId: string): boolean => {
    if (citingProjectId === input.toProjectId) return true;
    if (input.storedScope !== "series") return false;
    return destBooks.has(citingProjectId);
  };

  const dependents: OwnershipTransferDependent[] = [];
  const push = (kind: string, dependentId: string, viewingProjectId: string) => {
    const blocking = !citationKeeps(viewingProjectId);
    dependents.push({
      id: `${kind}:${dependentId}`,
      kind,
      dependentId,
      recordId: input.recordId,
      recordTitle: input.recordTitle,
      viewingProjectId,
      viewingTitle: input.titles.get(viewingProjectId) ?? viewingProjectId,
      blocking,
      explanation: blocking
        ? `${input.recordTitle} is cited by ${kind.replaceAll("_", " ")} in ${input.titles.get(viewingProjectId) ?? viewingProjectId}. After this transfer that citation would not stay series-compatible, so a portable backup would be unrestorable.`
        : `${input.recordTitle} stays cited by ${kind.replaceAll("_", " ")} in ${input.titles.get(viewingProjectId) ?? viewingProjectId}.`,
    });
  };

  const imageIds = (
    await db.recordImage.findMany({ where: { recordId: input.recordId }, select: { id: true } })
  ).map((image) => image.id);

  const [links, pins, cards, maps, mapPins, placeFrom, placeTo, recordFrom, recordTo, sceneLocations, eventLocations, weaveRefs, facts, evidence] =
    await Promise.all([
      db.recordLink.findMany({
        where: { toRecordId: input.recordId, projectId: { in: workspaceProjects } },
        select: { id: true, projectId: true },
      }),
      db.readingPin.findMany({
        where: { recordId: input.recordId, projectId: { in: workspaceProjects } },
        select: { id: true, projectId: true },
      }),
      db.boardCard.findMany({
        where: {
          projectId: { in: workspaceProjects },
          OR: [{ recordId: input.recordId }, ...(imageIds.length ? [{ imageId: { in: imageIds } }] : [])],
        },
        select: { id: true, projectId: true },
      }),
      imageIds.length
        ? db.worldMap.findMany({
            where: { projectId: { in: workspaceProjects }, imageId: { in: imageIds } },
            select: { id: true, projectId: true },
          })
        : Promise.resolve([]),
      db.worldMapPin.findMany({
        where: { recordId: input.recordId, projectId: { in: workspaceProjects } },
        select: { id: true, projectId: true },
      }),
      db.placeRelation.findMany({
        where: { projectId: { in: workspaceProjects }, fromRecordId: input.recordId },
        select: { id: true, projectId: true, scope: true },
      }),
      db.placeRelation.findMany({
        where: { projectId: { in: workspaceProjects }, toRecordId: input.recordId },
        select: { id: true, projectId: true, scope: true },
      }),
      db.recordRelation.findMany({
        where: { projectId: { in: workspaceProjects }, fromRecordId: input.recordId },
        select: { id: true, projectId: true, scope: true },
      }),
      db.recordRelation.findMany({
        where: { projectId: { in: workspaceProjects }, toRecordId: input.recordId },
        select: { id: true, projectId: true, scope: true },
      }),
      db.sceneLocation.findMany({
        where: { locationRecordId: input.recordId, projectId: { in: workspaceProjects } },
        select: { id: true, projectId: true },
      }),
      db.storyEventLocation.findMany({
        where: { locationRecordId: input.recordId, projectId: { in: workspaceProjects } },
        select: { id: true, projectId: true },
      }),
      db.weaveBeatWorldRef.findMany({
        where: { recordId: input.recordId, projectId: { in: workspaceProjects } },
        select: { id: true, projectId: true },
      }),
      db.establishedFact.findMany({
        where: { subjectRecordId: input.recordId, projectId: { in: workspaceProjects } },
        select: { id: true, projectId: true },
      }),
      db.factEvidence.findMany({
        where: { sourceRecordId: input.recordId, projectId: { in: workspaceProjects } },
        select: { id: true, projectId: true },
      }),
    ]);

  for (const link of links) push("manuscript_link", link.id, link.projectId);
  for (const pin of pins) push("reading_pin", pin.id, pin.projectId);
  for (const card of cards) push("board_card", card.id, card.projectId);
  for (const map of maps) push("world_map_image", map.id, map.projectId);
  for (const pin of mapPins) push("world_map_pin", pin.id, pin.projectId);
  for (const relation of [...placeFrom, ...placeTo]) {
    if (relation.scope === "series") {
      const blocking = input.storedScope !== "series" || !citationKeeps(relation.projectId);
      dependents.push({
        id: `place_relation:${relation.id}`,
        kind: "place_relation",
        dependentId: relation.id,
        recordId: input.recordId,
        recordTitle: input.recordTitle,
        viewingProjectId: relation.projectId,
        viewingTitle: input.titles.get(relation.projectId) ?? relation.projectId,
        blocking,
        explanation: blocking
          ? `${input.recordTitle} is cited by a series-scoped place relation in ${input.titles.get(relation.projectId) ?? relation.projectId}. After this transfer that relation would be unrestorable.`
          : `${input.recordTitle} stays cited by a series-scoped place relation in ${input.titles.get(relation.projectId) ?? relation.projectId}.`,
      });
    } else {
      push("place_relation", relation.id, relation.projectId);
    }
  }
  for (const relation of [...recordFrom, ...recordTo]) {
    if (relation.scope === "series") {
      const blocking = input.storedScope !== "series" || !citationKeeps(relation.projectId);
      dependents.push({
        id: `record_relation:${relation.id}`,
        kind: "record_relation",
        dependentId: relation.id,
        recordId: input.recordId,
        recordTitle: input.recordTitle,
        viewingProjectId: relation.projectId,
        viewingTitle: input.titles.get(relation.projectId) ?? relation.projectId,
        blocking,
        explanation: blocking
          ? `${input.recordTitle} is cited by a series-scoped relationship in ${input.titles.get(relation.projectId) ?? relation.projectId}. After this transfer that relationship would be unrestorable.`
          : `${input.recordTitle} stays cited by a series-scoped relationship in ${input.titles.get(relation.projectId) ?? relation.projectId}.`,
      });
    } else {
      push("record_relation", relation.id, relation.projectId);
    }
  }
  for (const location of sceneLocations) push("scene_location", location.id, location.projectId);
  for (const location of eventLocations) push("story_event_location", location.id, location.projectId);
  for (const ref of weaveRefs) push("weave_world_ref", ref.id, ref.projectId);
  for (const fact of facts) push("established_fact", fact.id, fact.projectId);
  for (const row of evidence) push("fact_evidence", row.id, row.projectId);

  return dependents;
}

async function listAvailability(
  db: DbOrTx,
  input: {
    recordId: string;
    recordTitle: string;
    fromProjectId: string;
    toProjectId: string;
    storedScope: string | null;
    titles: Map<string, string>;
  },
): Promise<OwnershipTransferAvailability[]> {
  const viewerIds = new Set<string>([input.fromProjectId, input.toProjectId]);
  for (const book of await listSeriesBookProjects(db, input.fromProjectId)) viewerIds.add(book.id);
  for (const book of await listSeriesBookProjects(db, input.toProjectId)) viewerIds.add(book.id);
  const destBooks = new Set((await listSeriesBookProjects(db, input.toProjectId)).map((book) => book.id));
  destBooks.add(input.toProjectId);

  const rows: OwnershipTransferAvailability[] = [];
  for (const viewingProjectId of [...viewerIds].sort()) {
    const current = await resolveAvailableReference(db, viewingProjectId, input.recordId);
    const hypotheticalAvailable =
      viewingProjectId === input.toProjectId || (input.storedScope === "series" && destBooks.has(viewingProjectId));
    rows.push({
      recordId: input.recordId,
      recordTitle: input.recordTitle,
      viewingProjectId,
      viewingTitle: input.titles.get(viewingProjectId) ?? viewingProjectId,
      currentAvailable: current != null,
      hypotheticalAvailable,
    });
    const images = await db.recordImage.findMany({ where: { recordId: input.recordId }, select: { id: true } });
    for (const image of images) {
      await resolveAvailableImage(db, viewingProjectId, image.id);
    }
  }
  return rows;
}

async function nextTransferSequence(db: DbOrTx, recordId: string): Promise<number> {
  const rows = await db.auditEntry.findMany({
    where: { action: OWNERSHIP_TRANSFER_ACTION },
    select: { id: true, projectId: true, action: true, detailsJson: true },
  });
  const parsed = parseLiveTransferEvents(rows);
  if (parsed.some((event) => event.malformed && (event.recordId === recordId || event.recordId == null))) {
    throw new Error("Existing ownership-transfer lineage is malformed. Nothing was written.");
  }
  let max = 0;
  for (const row of rows) {
    let details: unknown;
    try {
      details = JSON.parse(row.detailsJson) as unknown;
    } catch {
      continue;
    }
    const payload = parseOwnershipTransferPayload(details);
    if (!payload.ok || payload.payload.recordId !== recordId) continue;
    if (payload.payload.sequence > max) max = payload.payload.sequence;
  }
  return max + 1;
}

async function liveSeriesGate(db: DbOrTx, projectIds: string[]): Promise<string | null> {
  for (const projectId of projectIds) {
    const membership = await db.seriesMembership.findUnique({
      where: { projectId },
      select: { seriesId: true },
    });
    if (!membership) continue;
    const series = await db.series.findUnique({
      where: { id: membership.seriesId },
      select: { trashedAt: true },
    });
    if (!series || series.trashedAt) {
      return "A trashed series cannot be a transfer source or destination.";
    }
  }
  return null;
}

async function projectTitles(db: DbOrTx, workspaceId: string): Promise<Map<string, string>> {
  const rows = await db.project.findMany({
    where: { workspaceId },
    select: { id: true, title: true },
  });
  return new Map(rows.map((row) => [row.id, row.title]));
}

async function requireRestorableBackup(tx: Tx, workspaceId: string, when: "before" | "after"): Promise<void> {
  try {
    const backup = await createWorkspaceBackup(tx, workspaceId);
    if (backup.formatVersion !== 1 && backup.formatVersion !== 2 && backup.formatVersion !== 3) {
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
            : "This transfer would leave a portable backup unrestorable. Nothing was written.",
      ),
    ]);
  }
}

function emptyItem(
  input: {
    destination: { id: string; title: string };
    recordId: string;
  },
  blockers: string[],
): OwnershipTransferItem {
  return {
    recordId: input.recordId,
    title: input.recordId,
    type: "",
    fromProjectId: "",
    fromTitle: "",
    toProjectId: input.destination.id,
    toTitle: input.destination.title,
    currentRevision: 0,
    storedScope: null,
    protected: false,
    authorityStatus: "",
    imageIds: [],
    proofreadRunIds: [],
    nextSequence: 1,
    dependents: [],
    blockers,
  };
}

function uniqueIds(ids: readonly string[]): string[] {
  return [...new Set(ids.map((id) => id.trim()).filter(Boolean))].sort();
}

function rejectedPreview(issues: Issue[]): OwnershipTransferPreviewResult {
  return { status: "rejected", issues };
}

function rejectedApply(issues: Issue[]): OwnershipTransferApplyResult {
  return { status: "rejected", issues };
}
