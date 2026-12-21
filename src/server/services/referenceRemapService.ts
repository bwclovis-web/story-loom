import { errorIssue, type Issue } from "@/domain/issues";
import { parseJsonObject, type JsonObject } from "@/domain/json";
import {
  decodeReferenceCopyProvenance,
  REFERENCE_COPY_KIND,
} from "@/domain/referenceCopy";
import {
  isReferenceRemapSupportedKind,
  REFERENCE_REMAP_KIND,
  remapStructuredRecordIds,
  referenceRemapToken,
  structuredFieldsCiteRecord,
  type ReferenceRemapDependent,
  type ReferenceRemapPreview,
} from "@/domain/referenceRemap";
import { normalizeRelationScope } from "@/domain/assignments";
import { isLinkableReferenceType, isManuscriptType, isRecordType } from "@/domain/recordTypes";
import type { Db, DbOrTx, Tx } from "../db";
import { writeAudit } from "./auditService";
import { createWorkspaceBackup } from "./backupService";
import { MutationRejectedError, NotFoundError } from "./errors";
import { resolveAvailableImage } from "./imageService";
import { applyMutationsInTx } from "./mutationService";
import { findProject } from "./projectService";
import { resolveAvailableReference } from "./seriesBibleService";
import { LIVE_PROJECT, LIVE_RECORD } from "./trashFilters";

const UNAVAILABLE_REFERENCE = "That reference is missing or unavailable to this book.";
const UNAVAILABLE_COPY = "The destination copy is missing or unavailable to this workspace.";

export const REFERENCE_REMAP_AUDIT = "record.reference_remap";

export type ReferenceRemapPreviewResult =
  | { status: "ready"; preview: ReferenceRemapPreview }
  | { status: "rejected"; issues: Issue[] };

export type ReferenceRemapApplyResult =
  | { status: "applied"; remappedIds: string[] }
  | { status: "rejected"; issues: Issue[] };

export interface ReferenceRemapInput {
  viewingProjectId: string;
  sourceRecordId: string;
  copyRecordId: string;
  dependentIds: string[];
}

export async function previewReferenceRemap(
  db: DbOrTx,
  input: ReferenceRemapInput,
): Promise<ReferenceRemapPreviewResult> {
  const viewing = await findProject(db, input.viewingProjectId);
  if (!viewing || viewing.workspace.trashedAt) {
    return { status: "rejected", issues: [errorIssue("TARGET_MISMATCH", "That book was not found.")] };
  }
  const available = await resolveAvailableReference(db, viewing.id, input.sourceRecordId);
  if (!available) {
    return { status: "rejected", issues: [errorIssue("INVALID_CHANGE", UNAVAILABLE_REFERENCE)] };
  }
  const source = await db.record.findFirst({
    where: { id: available.record.id, ...LIVE_RECORD },
    select: { id: true, title: true, type: true, projectId: true, fields: true },
  });
  if (!source) {
    return { status: "rejected", issues: [errorIssue("INVALID_CHANGE", UNAVAILABLE_REFERENCE)] };
  }
  const sourceHome = await db.project.findFirst({
    where: { id: source.projectId, workspaceId: viewing.workspaceId, ...LIVE_PROJECT },
    select: { id: true },
  });
  if (!sourceHome) {
    return { status: "rejected", issues: [errorIssue("INVALID_CHANGE", UNAVAILABLE_REFERENCE)] };
  }
  const copy = await loadVerifiedCopy(db, input.copyRecordId, source.id, viewing.workspaceId);
  if (copy.status === "rejected") return copy;

  const titles = await projectTitles(db, viewing.workspaceId);
  const dependents = await listRemapDependents(db, {
    sourceId: source.id,
    copyId: copy.record.id,
    copyProjectId: copy.record.projectId,
    copyWorldScope: copy.record.worldScope,
    titles,
    workspaceProjectIds: [...titles.keys()],
  });
  const selected = uniqueIds(input.dependentIds);
  const blockers: string[] = [];
  for (const id of selected) {
    const dependent = dependents.find((row) => row.id === id);
    if (!dependent) {
      blockers.push("A selected dependent is not on the current remap preview.");
      continue;
    }
    if (!dependent.supported) blockers.push(dependent.explanation);
    if (!dependent.available) blockers.push(dependent.explanation);
  }
  const grouped = groupedCardBlocker(dependents, selected);
  if (grouped) blockers.push(grouped);

  const body: Omit<ReferenceRemapPreview, "previewToken"> = {
    kind: REFERENCE_REMAP_KIND,
    viewingProjectId: viewing.id,
    sourceRecordId: source.id,
    sourceTitle: source.title,
    copyRecordId: copy.record.id,
    copyTitle: copy.record.title,
    copyProjectId: copy.record.projectId,
    dependents,
    canApply: selected.length > 0 && blockers.length === 0,
    blockers: [...new Set(blockers)],
    writesNothing: true,
  };
  return { status: "ready", preview: { ...body, previewToken: referenceRemapToken(body) } };
}

export async function applyReferenceRemap(
  db: Db,
  input: ReferenceRemapInput & { previewToken: string; confirmed: boolean; actor?: string },
): Promise<ReferenceRemapApplyResult> {
  if (!input.confirmed) {
    return rejected([errorIssue("APPROVAL_MISSING", "Confirm this remapping before it is written.")]);
  }
  if (!input.previewToken) {
    return rejected([errorIssue("INVALID_CHANGE", "A confirmed preview is required.")]);
  }
  const selected = uniqueIds(input.dependentIds);
  if (!selected.length) {
    return rejected([errorIssue("INVALID_CHANGE", "Select at least one dependent to remap. Nothing was written.")]);
  }

  try {
    return await db.$transaction(async (tx) => {
      const previewed = await previewReferenceRemap(tx, { ...input, dependentIds: selected });
      if (previewed.status !== "ready") throw new MutationRejectedError(previewed.issues);
      const preview = previewed.preview;
      if (preview.previewToken !== input.previewToken) {
        throw new MutationRejectedError([
          errorIssue("STALE_PREVIEW", "The source, copy, or dependents changed after this preview. Nothing was written."),
        ]);
      }
      if (!preview.canApply) {
        throw new MutationRejectedError([
          errorIssue("INVALID_CHANGE", preview.blockers[0] ?? "This remapping is refused. Nothing was written."),
        ]);
      }

      const viewing = await findProject(tx, preview.viewingProjectId);
      if (!viewing || viewing.workspace.trashedAt) throw new NotFoundError("Book not found");
      const workspaceId = viewing.workspaceId;
      await requireRestorableBackup(tx, workspaceId, "before");

      for (const id of selected) {
        const dependent = preview.dependents.find((row) => row.id === id);
        if (!dependent) {
          throw new MutationRejectedError([
            errorIssue("TARGET_MISMATCH", "A selected dependent is no longer on this preview. Nothing was written."),
          ]);
        }
        await requireDependentWorkspace(tx, dependent.projectId, workspaceId);
        await remapDependent(tx, preview, dependent, workspaceId);
      }

      await requireRestorableBackup(tx, workspaceId, "after");

      await writeAudit(tx, {
        projectId: preview.viewingProjectId,
        action: REFERENCE_REMAP_AUDIT,
        actor: input.actor ?? "author",
        summary: `Remapped ${selected.length} dependent${selected.length === 1 ? "" : "s"} onto a reference copy`,
        details: {
          sourceRecordId: preview.sourceRecordId,
          copyRecordId: preview.copyRecordId,
          remappedIds: selected,
          previewToken: preview.previewToken,
        },
      });

      return { status: "applied" as const, remappedIds: selected };
    });
  } catch (error) {
    if (error instanceof MutationRejectedError) return rejected(error.issues);
    if (error instanceof NotFoundError) {
      return rejected([errorIssue("TARGET_MISMATCH", "That book or reference was not found. Nothing was written.")]);
    }
    throw error;
  }
}

export async function listLiveReferenceCopies(
  db: DbOrTx,
  sourceRecordId: string,
  workspaceId: string,
): Promise<Array<{ recordId: string; projectId: string; title: string }>> {
  const sources = await db.source.findMany({
    where: { kind: REFERENCE_COPY_KIND },
    include: { revisions: { select: { recordId: true }, take: 1 } },
  });
  const copies: Array<{ recordId: string; projectId: string; title: string }> = [];
  for (const source of sources) {
    const provenance = decodeReferenceCopyProvenance(source.conversationLabel);
    if (!provenance || provenance.sourceRecordId !== sourceRecordId) continue;
    const recordId = source.revisions[0]?.recordId;
    if (!recordId) continue;
    const record = await db.record.findFirst({
      where: { id: recordId, ...LIVE_RECORD },
      select: { id: true, projectId: true, title: true },
    });
    if (!record) continue;
    const home = await db.project.findFirst({
      where: { id: record.projectId, workspaceId, ...LIVE_PROJECT },
      select: { id: true },
    });
    if (!home) continue;
    copies.push({ recordId: record.id, projectId: record.projectId, title: record.title });
  }
  return copies.sort((a, b) => a.title.localeCompare(b.title) || a.recordId.localeCompare(b.recordId));
}

async function loadVerifiedCopy(
  db: DbOrTx,
  copyRecordId: string,
  sourceRecordId: string,
  workspaceId: string,
): Promise<
  | { status: "ok"; record: { id: string; title: string; projectId: string; type: string; worldScope: string | null } }
  | { status: "rejected"; issues: Issue[] }
> {
  const copy = await db.record.findFirst({
    where: { id: copyRecordId },
    select: { id: true, title: true, projectId: true, type: true, worldScope: true, trashedAt: true },
  });
  if (!copy || copy.trashedAt) {
    return { status: "rejected", issues: [errorIssue("INVALID_CHANGE", UNAVAILABLE_COPY)] };
  }
  const copyHome = await db.project.findFirst({
    where: { id: copy.projectId, workspaceId, ...LIVE_PROJECT },
    select: { id: true },
  });
  if (!copyHome) {
    return { status: "rejected", issues: [errorIssue("INVALID_CHANGE", UNAVAILABLE_COPY)] };
  }
  const copies = await listLiveReferenceCopies(db, sourceRecordId, workspaceId);
  if (!copies.some((row) => row.recordId === copy.id)) {
    return {
      status: "rejected",
      issues: [errorIssue("INVALID_CHANGE", "Remapping targets must be a live reference copy of the selected source.")],
    };
  }
  return { status: "ok", record: copy };
}

async function listRemapDependents(
  db: DbOrTx,
  input: {
    sourceId: string;
    copyId: string;
    copyProjectId: string;
    copyWorldScope: string | null;
    titles: Map<string, string>;
    workspaceProjectIds: string[];
  },
): Promise<ReferenceRemapDependent[]> {
  const inWorkspace = { projectId: { in: input.workspaceProjectIds } };
  const sourceImages = await db.recordImage.findMany({
    where: { recordId: input.sourceId },
    select: { id: true, name: true },
  });
  const copyImages = await db.recordImage.findMany({
    where: { recordId: input.copyId },
    select: { id: true, name: true },
  });
  const copyImageByName = new Map(copyImages.map((image) => [image.name, image.id]));
  const sourceImageIds = sourceImages.map((image) => image.id);

  const [links, pins, mapPins, cards, maps, placeFrom, placeTo, recordFrom, recordTo, records, weave, facts, evidence, locations] =
    await Promise.all([
      db.recordLink.findMany({
        where: { toRecordId: input.sourceId, ...inWorkspace },
        select: { id: true, projectId: true, fromRecordId: true },
      }),
      db.readingPin.findMany({
        where: { recordId: input.sourceId, ...inWorkspace },
        select: { id: true, projectId: true },
      }),
      db.worldMapPin.findMany({
        where: { recordId: input.sourceId, ...inWorkspace },
        select: { id: true, projectId: true },
      }),
      db.boardCard.findMany({
        where: {
          ...inWorkspace,
          OR: [{ recordId: input.sourceId }, ...(sourceImageIds.length ? [{ imageId: { in: sourceImageIds } }] : [])],
        },
        select: { id: true, projectId: true, recordId: true, imageId: true },
      }),
      sourceImageIds.length
        ? db.worldMap.findMany({
            where: { imageId: { in: sourceImageIds }, ...inWorkspace },
            select: { id: true, projectId: true, imageId: true },
          })
        : Promise.resolve([]),
      db.placeRelation.findMany({
        where: { fromRecordId: input.sourceId, ...inWorkspace },
        select: { id: true, projectId: true, fromRecordId: true, toRecordId: true, scope: true },
      }),
      db.placeRelation.findMany({
        where: { toRecordId: input.sourceId, ...inWorkspace },
        select: { id: true, projectId: true, fromRecordId: true, toRecordId: true, scope: true },
      }),
      db.recordRelation.findMany({
        where: { fromRecordId: input.sourceId, ...inWorkspace },
        select: { id: true, projectId: true, fromRecordId: true, toRecordId: true, scope: true },
      }),
      db.recordRelation.findMany({
        where: { toRecordId: input.sourceId, ...inWorkspace },
        select: { id: true, projectId: true, fromRecordId: true, toRecordId: true, scope: true },
      }),
      db.record.findMany({
        where: { projectId: { in: input.workspaceProjectIds } },
        select: { id: true, projectId: true, title: true, fields: true, trashedAt: true, type: true, protected: true },
      }),
      db.weaveBeatWorldRef.findMany({
        where: { recordId: input.sourceId, ...inWorkspace },
        select: { id: true, projectId: true },
      }),
      db.establishedFact.findMany({
        where: { subjectRecordId: input.sourceId, ...inWorkspace },
        select: { id: true, projectId: true },
      }),
      db.factEvidence.findMany({
        where: { sourceRecordId: input.sourceId, ...inWorkspace },
        select: { id: true, projectId: true },
      }),
      db.sceneLocation.findMany({
        where: { locationRecordId: input.sourceId, ...inWorkspace },
        select: { id: true, projectId: true },
      }),
    ]);

  const dependents: ReferenceRemapDependent[] = [];
  const add = async (
    kind: string,
    dependentId: string,
    projectId: string,
    citedId: string,
    proposedId: string | null,
    supported: boolean,
    available: boolean,
    explanation: string,
  ) => {
    dependents.push({
      id: `${kind}:${dependentId}`,
      kind,
      dependentId,
      projectId,
      projectTitle: input.titles.get(projectId) ?? projectId,
      citedId,
      proposedId,
      supported,
      available,
      blocking: !supported || !available,
      explanation,
    });
  };

  for (const link of links) {
    const sameProject = link.projectId === input.copyProjectId;
    const available = sameProject && Boolean(await resolveAvailableReference(db, link.projectId, input.copyId));
    await add(
      "manuscript_link",
      link.id,
      link.projectId,
      input.sourceId,
      input.copyId,
      true,
      available,
      available
        ? `Manuscript link ${link.id} can cite the copy.`
        : `Manuscript link ${link.id} can remap only when the copy belongs to the same book.`,
    );
  }
  for (const pin of pins) {
    const available = pin.projectId === input.copyProjectId && Boolean(await resolveAvailableReference(db, pin.projectId, input.copyId));
    await add(
      "reading_pin",
      pin.id,
      pin.projectId,
      input.sourceId,
      input.copyId,
      true,
      available,
      available ? `Reading pin ${pin.id} can cite the copy.` : `Reading pin ${pin.id} can remap only when the copy belongs to the same book.`,
    );
  }
  for (const pin of mapPins) {
    const available = Boolean(await resolveAvailableReference(db, pin.projectId, input.copyId));
    await add(
      "world_map_pin",
      pin.id,
      pin.projectId,
      input.sourceId,
      input.copyId,
      true,
      available,
      available ? `Map pin ${pin.id} can cite the copy.` : `Map pin ${pin.id} cannot open the copy from its book.`,
    );
  }
  for (const card of cards) {
    if (card.recordId === input.sourceId) {
      const available = Boolean(await resolveAvailableReference(db, card.projectId, input.copyId));
      await add(
        "board_card",
        card.id,
        card.projectId,
        input.sourceId,
        input.copyId,
        true,
        available,
        available ? `Board card ${card.id} can cite the copy.` : `Board card ${card.id} cannot open the copy from its book.`,
      );
    }
    if (card.imageId && sourceImageIds.includes(card.imageId)) {
      const sourceImage = sourceImages.find((image) => image.id === card.imageId);
      const proposed = sourceImage ? (copyImageByName.get(sourceImage.name) ?? null) : null;
      const available = Boolean(proposed && (await resolveAvailableImage(db, card.projectId, proposed)));
      await add(
        "board_card_image",
        card.id,
        card.projectId,
        card.imageId,
        proposed,
        true,
        available,
        available
          ? `Board card ${card.id} can cite the copied image.`
          : `Board card ${card.id} needs the matching copied image, and that image must be available to its book.`,
      );
    }
  }
  for (const map of maps) {
    const sourceImage = sourceImages.find((image) => image.id === map.imageId);
    const proposed = sourceImage ? (copyImageByName.get(sourceImage.name) ?? null) : null;
    const available = Boolean(proposed && (await resolveAvailableImage(db, map.projectId, proposed)));
    await add(
      "world_map_image",
      map.id,
      map.projectId,
      map.imageId,
      proposed,
      true,
      available,
      available
        ? `Map ${map.id} can keep an image association on the copied image.`
        : `Map ${map.id} must keep an image. The matching copied image is missing or unavailable.`,
    );
  }
  for (const relation of uniqueById([...placeFrom, ...placeTo])) {
    const verdict = await relationRemapAvailability(db, relation, input.copyId, input.copyWorldScope);
    await add(
      "place_relation",
      relation.id,
      relation.projectId,
      input.sourceId,
      input.copyId,
      true,
      verdict.available,
      verdict.explanation("Place relation"),
    );
  }
  for (const relation of uniqueById([...recordFrom, ...recordTo])) {
    const verdict = await relationRemapAvailability(db, relation, input.copyId, input.copyWorldScope);
    await add(
      "record_relation",
      relation.id,
      relation.projectId,
      input.sourceId,
      input.copyId,
      true,
      verdict.available,
      verdict.explanation("Record relation"),
    );
  }
  for (const record of records) {
    if (record.trashedAt) continue;
    const fields = parseJsonObject(record.fields);
    if (!structuredFieldsCiteRecord(fields, input.sourceId)) continue;
    const available = Boolean(await resolveAvailableReference(db, record.projectId, input.copyId));
    const unlocked = !record.protected;
    await add(
      "structured_field",
      record.id,
      record.projectId,
      input.sourceId,
      input.copyId,
      true,
      available && unlocked,
      !unlocked
        ? `Structured fields on ${record.title} stay protected until that record is unlocked.`
        : available
          ? `Structured fields on ${record.title} can cite the copy.`
          : `Structured fields on ${record.title} cannot open the copy from its book.`,
    );
  }
  for (const row of weave) {
    await add("weave_world_ref", row.id, row.projectId, input.sourceId, null, false, false, "Weave narrative references stay deferred and unchanged.");
  }
  for (const row of facts) {
    await add("established_fact", row.id, row.projectId, input.sourceId, null, false, false, "Fact citations stay deferred and unchanged.");
  }
  for (const row of evidence) {
    await add("fact_evidence", row.id, row.projectId, input.sourceId, null, false, false, "Evidence citations stay deferred and unchanged.");
  }
  for (const row of locations) {
    await add("scene_location", row.id, row.projectId, input.sourceId, null, false, false, "Scene locations stay unchanged in this package.");
  }
  for (const record of records) {
    if (record.trashedAt) continue;
    const fields = parseJsonObject(record.fields);
    if (!("characterDevelopment" in fields)) continue;
    const cited = collectCharacterCite(fields.characterDevelopment, input.sourceId);
    if (!cited) continue;
    await add(
      "character_development",
      record.id,
      record.projectId,
      input.sourceId,
      null,
      false,
      false,
      "Character-development JSON stays deferred and unchanged.",
    );
  }

  return dependents.sort((a, b) => a.id.localeCompare(b.id));
}

function collectCharacterCite(value: unknown, recordId: string): boolean {
  if (Array.isArray(value)) return value.some((item) => collectCharacterCite(item, recordId));
  if (!value || typeof value !== "object") return value === recordId;
  return Object.values(value as Record<string, unknown>).some((child) => collectCharacterCite(child, recordId));
}

async function requireDependentWorkspace(tx: Tx, projectId: string, workspaceId: string): Promise<void> {
  const home = await tx.project.findFirst({
    where: { id: projectId, workspaceId, ...LIVE_PROJECT },
    select: { id: true },
  });
  if (!home) {
    throw new MutationRejectedError([
      errorIssue("TARGET_MISMATCH", "A selected dependent is not available in this workspace. Nothing was written."),
    ]);
  }
}

async function remapDependent(
  tx: Tx,
  preview: ReferenceRemapPreview,
  dependent: ReferenceRemapDependent,
  workspaceId: string,
): Promise<void> {
  if (!dependent.proposedId) {
    throw new MutationRejectedError([errorIssue("INVALID_CHANGE", dependent.explanation)]);
  }
  if (dependent.kind === "manuscript_link") {
    const link = await tx.recordLink.findFirst({ where: { id: dependent.dependentId } });
    if (!link || link.toRecordId !== preview.sourceRecordId) {
      throw new MutationRejectedError([errorIssue("TARGET_MISMATCH", "That manuscript link changed. Nothing was written.")]);
    }
    await requireDependentWorkspace(tx, link.projectId, workspaceId);
    const duplicate = await tx.recordLink.findUnique({
      where: { fromRecordId_toRecordId: { fromRecordId: link.fromRecordId, toRecordId: preview.copyRecordId } },
    });
    if (duplicate) {
      throw new MutationRejectedError([errorIssue("DUPLICATE_TARGET", "That manuscript already links the copy. Nothing was written.")]);
    }
    const copy = await tx.record.findFirst({ where: { id: preview.copyRecordId, projectId: link.projectId, trashedAt: null } });
    if (!copy || !isRecordType(copy.type) || !isLinkableReferenceType(copy.type)) {
      throw new MutationRejectedError([errorIssue("INVALID_CHANGE", "The copy is not an eligible manuscript reference in that book.")]);
    }
    const from = await tx.record.findFirst({ where: { id: link.fromRecordId, projectId: link.projectId } });
    if (!from || !isManuscriptType(from.type)) {
      throw new MutationRejectedError([errorIssue("INVALID_CHANGE", "That manuscript link is no longer eligible.")]);
    }
    await tx.recordLink.update({ where: { id: link.id }, data: { toRecordId: preview.copyRecordId } });
    return;
  }
  if (dependent.kind === "reading_pin") {
    const pin = await tx.readingPin.findFirst({ where: { id: dependent.dependentId } });
    if (!pin || pin.recordId !== preview.sourceRecordId) {
      throw new MutationRejectedError([errorIssue("TARGET_MISMATCH", "That reading pin changed. Nothing was written.")]);
    }
    await requireDependentWorkspace(tx, pin.projectId, workspaceId);
    const duplicate = await tx.readingPin.findFirst({
      where: {
        id: { not: pin.id },
        projectId: pin.projectId,
        scopeDraftId: pin.scopeDraftId,
        recordId: preview.copyRecordId,
      },
    });
    if (duplicate) {
      throw new MutationRejectedError([
        errorIssue("DUPLICATE_TARGET", "That book already pins the copy. Nothing was written."),
      ]);
    }
    await tx.readingPin.update({ where: { id: pin.id }, data: { recordId: preview.copyRecordId } });
    return;
  }
  if (dependent.kind === "world_map_pin") {
    const pin = await tx.worldMapPin.findFirst({ where: { id: dependent.dependentId } });
    if (!pin || pin.recordId !== preview.sourceRecordId) {
      throw new MutationRejectedError([errorIssue("TARGET_MISMATCH", "That map pin changed. Nothing was written.")]);
    }
    await requireDependentWorkspace(tx, pin.projectId, workspaceId);
    await tx.worldMapPin.update({ where: { id: pin.id }, data: { recordId: preview.copyRecordId } });
    return;
  }
  if (dependent.kind === "board_card") {
    const card = await tx.boardCard.findFirst({ where: { id: dependent.dependentId } });
    if (!card || card.recordId !== preview.sourceRecordId) {
      throw new MutationRejectedError([errorIssue("TARGET_MISMATCH", "That board card changed. Nothing was written.")]);
    }
    await requireDependentWorkspace(tx, card.projectId, workspaceId);
    await tx.boardCard.update({ where: { id: card.id }, data: { recordId: preview.copyRecordId } });
    return;
  }
  if (dependent.kind === "board_card_image") {
    const card = await tx.boardCard.findFirst({ where: { id: dependent.dependentId } });
    if (!card || card.imageId !== dependent.citedId) {
      throw new MutationRejectedError([errorIssue("TARGET_MISMATCH", "That board card image changed. Nothing was written.")]);
    }
    await requireDependentWorkspace(tx, card.projectId, workspaceId);
    await tx.boardCard.update({ where: { id: card.id }, data: { imageId: dependent.proposedId } });
    return;
  }
  if (dependent.kind === "world_map_image") {
    const map = await tx.worldMap.findFirst({ where: { id: dependent.dependentId } });
    if (!map || map.imageId !== dependent.citedId) {
      throw new MutationRejectedError([errorIssue("TARGET_MISMATCH", "That map image changed. Nothing was written.")]);
    }
    await requireDependentWorkspace(tx, map.projectId, workspaceId);
    if (!dependent.proposedId) {
      throw new MutationRejectedError([errorIssue("INVALID_CHANGE", "A map must keep its image. Nothing was written.")]);
    }
    await tx.worldMap.update({ where: { id: map.id }, data: { imageId: dependent.proposedId } });
    return;
  }
  if (dependent.kind === "place_relation") {
    await remapRelation(tx, "place", dependent, preview, workspaceId);
    return;
  }
  if (dependent.kind === "record_relation") {
    await remapRelation(tx, "record", dependent, preview, workspaceId);
    return;
  }
  if (dependent.kind === "structured_field") {
    const record = await tx.record.findFirst({
      where: { id: dependent.dependentId, ...LIVE_RECORD },
    });
    if (!record) {
      throw new MutationRejectedError([errorIssue("TARGET_MISMATCH", "That structured reference changed. Nothing was written.")]);
    }
    await requireDependentWorkspace(tx, record.projectId, workspaceId);
    if (record.protected) {
      throw new MutationRejectedError([
        errorIssue("INVALID_CHANGE", "A protected record cannot remap structured fields until it is unlocked. Nothing was written."),
      ]);
    }
    const fields = parseJsonObject(record.fields);
    const remapped = remapStructuredRecordIds(fields, preview.sourceRecordId, preview.copyRecordId);
    if (!remapped.changed) {
      throw new MutationRejectedError([errorIssue("INVALID_CHANGE", "Those structured fields no longer cite the source.")]);
    }
    const unset = Object.keys(fields).filter((key) => !(key in remapped.fields));
    await applyMutationsInTx(
      tx,
      {
        projectId: record.projectId,
        actor: "author",
        source: { kind: "ui" },
        scope: "reference",
        protectedOverrides: new Set(),
      },
      [
        {
          kind: "update_record",
          recordId: record.id,
          expectedRevision: record.currentRevision,
          changes: { fields: { set: remapped.fields as JsonObject, unset } },
        },
      ],
      { action: REFERENCE_REMAP_AUDIT, summary: `Remapped structured references on "${record.title}"` },
    );
    return;
  }
  throw new MutationRejectedError([errorIssue("INVALID_CHANGE", "That dependent cannot be remapped in this package.")]);
}

async function remapRelation(
  tx: Tx,
  kind: "place" | "record",
  dependent: ReferenceRemapDependent,
  preview: ReferenceRemapPreview,
  workspaceId: string,
): Promise<void> {
  const row =
    kind === "place"
      ? await tx.placeRelation.findFirst({ where: { id: dependent.dependentId } })
      : await tx.recordRelation.findFirst({ where: { id: dependent.dependentId } });
  if (!row) {
    throw new MutationRejectedError([errorIssue("TARGET_MISMATCH", "That relationship changed. Nothing was written.")]);
  }
  await requireDependentWorkspace(tx, row.projectId, workspaceId);
  if (normalizeRelationScope(row.scope) === "series") {
    const copy = await tx.record.findFirst({
      where: { id: preview.copyRecordId, trashedAt: null },
      select: { worldScope: true },
    });
    if (copy?.worldScope !== "series") {
      throw new MutationRejectedError([
        errorIssue(
          "INVALID_CHANGE",
          "A series-scoped relation can remap only when the copy is shared with the whole series. The proposed copy is not series-shared. Nothing was written.",
        ),
      ]);
    }
  }
  const nextFrom = row.fromRecordId === preview.sourceRecordId ? preview.copyRecordId : row.fromRecordId;
  const nextTo = row.toRecordId === preview.sourceRecordId ? preview.copyRecordId : row.toRecordId;
  if (nextFrom === nextTo) {
    throw new MutationRejectedError([errorIssue("INVALID_CHANGE", "Remapping would create a prohibited self-link. Nothing was written.")]);
  }
  const duplicate =
    kind === "place"
      ? await tx.placeRelation.findFirst({
          where: {
            id: { not: row.id },
            projectId: row.projectId,
            fromRecordId: nextFrom,
            toRecordId: nextTo,
            kind: row.kind,
          },
        })
      : await tx.recordRelation.findFirst({
          where: {
            id: { not: row.id },
            projectId: row.projectId,
            fromRecordId: nextFrom,
            toRecordId: nextTo,
            kind: row.kind,
          },
        });
  if (duplicate) {
    throw new MutationRejectedError([errorIssue("DUPLICATE_TARGET", "Remapping would duplicate a stored relationship. Nothing was written.")]);
  }
  if (kind === "place") {
    await tx.placeRelation.update({ where: { id: row.id }, data: { fromRecordId: nextFrom, toRecordId: nextTo } });
  } else {
    await tx.recordRelation.update({ where: { id: row.id }, data: { fromRecordId: nextFrom, toRecordId: nextTo } });
  }
}

async function relationRemapAvailability(
  db: DbOrTx,
  relation: { id: string; projectId: string; scope: string | null },
  copyId: string,
  copyWorldScope: string | null,
): Promise<{ available: boolean; explanation: (label: string) => string }> {
  const copyAvailable = Boolean(await resolveAvailableReference(db, relation.projectId, copyId));
  if (normalizeRelationScope(relation.scope) === "series" && copyWorldScope !== "series") {
    return {
      available: false,
      explanation: (label) =>
        `${label} ${relation.id} is series-scoped and can remap only when the copy is shared with the whole series. The proposed copy is not series-shared.`,
    };
  }
  return {
    available: copyAvailable,
    explanation: (label) =>
      copyAvailable ? `${label} ${relation.id} can cite the copy.` : `${label} ${relation.id} cannot open the copy from its book.`,
  };
}

function groupedCardBlocker(dependents: ReferenceRemapDependent[], selected: string[]): string | null {
  const selectedSet = new Set(selected);
  const cards = dependents.filter((row) => row.kind === "board_card" || row.kind === "board_card_image");
  const byCard = new Map<string, ReferenceRemapDependent[]>();
  for (const card of cards) {
    const list = byCard.get(card.dependentId) ?? [];
    list.push(card);
    byCard.set(card.dependentId, list);
  }
  for (const rows of byCard.values()) {
    if (rows.length < 2) continue;
    const chosen = rows.filter((row) => selectedSet.has(row.id));
    if (chosen.length > 0 && chosen.length < rows.length) {
      return "That board card cites both a record and an image. Remap every citation for that card, or keep them all. Nothing was written.";
    }
  }
  return null;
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
            : "This remapping would leave a portable backup unrestorable. Nothing was written.",
      ),
    ]);
  }
}

async function projectTitles(db: DbOrTx, workspaceId: string): Promise<Map<string, string>> {
  const rows = await db.project.findMany({
    where: { workspaceId, ...LIVE_PROJECT },
    select: { id: true, title: true },
  });
  return new Map(rows.map((row) => [row.id, row.title]));
}

function uniqueIds(ids: readonly string[]): string[] {
  return [...new Set(ids.map((id) => id.trim()).filter(Boolean))].sort();
}

function uniqueById<T extends { id: string }>(rows: T[]): T[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    if (seen.has(row.id)) return false;
    seen.add(row.id);
    return true;
  });
}

function rejected(issues: Issue[]): ReferenceRemapApplyResult {
  return { status: "rejected", issues };
}

void isReferenceRemapSupportedKind;
