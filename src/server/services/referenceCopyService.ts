import {
  collectStructuredReferenceIds,
  decodeReferenceCopyProvenance,
  encodeReferenceCopyProvenance,
  isCopyableWorldReferenceType,
  normalizeCopyTitle,
  REFERENCE_COPY_KIND,
  referenceCopyRenameKey,
  referenceCopyToken,
  titlesCollide,
  type ReferenceCopyProvenance,
} from "@/domain/referenceCopy";
import { errorIssue, type Issue } from "@/domain/issues";
import { parseJsonObject, type JsonObject } from "@/domain/json";
import { isRecordType, type RecordType } from "@/domain/recordTypes";
import { aliasesOf } from "@/writing/crossRefs";
import { imageNamesInText } from "@/images/imageFormat";
import type { Db, DbOrTx, Tx } from "../db";
import { writeAudit } from "./auditService";
import { createWorkspaceBackup } from "./backupService";
import { MutationRejectedError, NotFoundError } from "./errors";
import { copyRecordImagesInTx } from "./imageService";
import { applyMutationsInTx, setRecordProtectionInTx } from "./mutationService";
import { findProject } from "./projectService";
import { resolveAvailableReference } from "./seriesBibleService";
import { LIVE_RECORD } from "./trashFilters";

const UI_ACTOR = "author";

export const REFERENCE_COPY_AUDIT = "record.reference_copy";

export interface ReferenceCopyChoiceInput {
  viewingProjectId: string;
  sourceRecordIds: string[];
  destinationProjectIds: string[];
  renames?: Record<string, string>;
  protectCopies?: boolean;
}

export interface ReferenceCopyDependent {
  kind: string;
  label: string;
  projectId: string;
}

export interface ReferenceCopyStructuredRef {
  id: string;
  kind: "record" | "relation";
  eligible: boolean;
  title: string | null;
}

export interface ReferenceCopyItem {
  sourceRecordId: string;
  sourceProjectId: string;
  sourceTitle: string;
  sourceRevision: number;
  sourceAuthorityStatus: string;
  sourceProtected: boolean;
  destinationProjectId: string;
  destinationTitle: string;
  proposedTitle: string;
  aliases: string[];
  imageCount: number;
  imageNames: string[];
  structuredRefs: ReferenceCopyStructuredRef[];
  dependents: ReferenceCopyDependent[];
  collision: boolean;
  previousCopy: { recordId: string; trashed: boolean } | null;
  blockers: string[];
}

export interface ReferenceCopyPreview {
  viewingProjectId: string;
  workspaceId: string;
  sourceRecordIds: string[];
  destinationProjectIds: string[];
  renames: Record<string, string>;
  protectCopies: boolean;
  items: ReferenceCopyItem[];
  canApply: boolean;
  previewToken: string;
}

export type ReferenceCopyPreviewResult =
  | { status: "ready"; preview: ReferenceCopyPreview }
  | { status: "rejected"; issues: Issue[] };

export type ReferenceCopyApplyResult =
  | { status: "applied"; copies: Array<{ sourceRecordId: string; destinationProjectId: string; recordId: string }> }
  | { status: "rejected"; issues: Issue[] };

export async function previewReferenceCopy(
  db: DbOrTx,
  input: ReferenceCopyChoiceInput,
): Promise<ReferenceCopyPreviewResult> {
  const viewing = await findProject(db, input.viewingProjectId);
  if (!viewing) {
    return { status: "rejected", issues: [errorIssue("TARGET_MISMATCH", "That book was not found.")] };
  }

  const sourceRecordIds = uniqueIds(input.sourceRecordIds);
  const destinationProjectIds = uniqueIds(input.destinationProjectIds);
  const renames = normalizeRenames(input.renames);
  const protectCopies = input.protectCopies === true;

  if (!sourceRecordIds.length) {
    return { status: "rejected", issues: [errorIssue("INVALID_CHANGE", "Select at least one World reference to copy.")] };
  }
  if (!destinationProjectIds.length) {
    return { status: "rejected", issues: [errorIssue("INVALID_CHANGE", "Select at least one destination book.")] };
  }

  const items: ReferenceCopyItem[] = [];
  for (const sourceRecordId of sourceRecordIds) {
    const source = await resolveAvailableReference(db, viewing.id, sourceRecordId);
    if (!source || !isRecordType(source.record.type) || !isCopyableWorldReferenceType(source.record.type)) {
      return {
        status: "rejected",
        issues: [errorIssue("INVALID_CHANGE", "Only eligible World references available to this book can be copied.")],
      };
    }
    const sourceRow = await db.record.findFirst({
      where: { id: source.record.id, ...LIVE_RECORD },
    });
    if (!sourceRow) {
      return { status: "rejected", issues: [errorIssue("IN_TRASH", "A selected reference is in the Trash.")] };
    }

    for (const destinationProjectId of destinationProjectIds) {
      items.push(
        await previewOneCopy(db, {
          viewingProjectId: viewing.id,
          workspaceId: viewing.workspaceId,
          sourceRow,
          destinationProjectId,
          renames,
        }),
      );
    }
  }

  const previewWithoutToken = {
    viewingProjectId: viewing.id,
    workspaceId: viewing.workspaceId,
    sourceRecordIds,
    destinationProjectIds,
    renames,
    protectCopies,
    items,
    canApply: items.every((item) => item.blockers.length === 0),
  };

  return {
    status: "ready",
    preview: {
      ...previewWithoutToken,
      previewToken: referenceCopyToken(previewWithoutToken),
    },
  };
}

export async function applyReferenceCopy(
  db: Db,
  input: ReferenceCopyChoiceInput & { previewToken: string; confirmed: boolean },
): Promise<ReferenceCopyApplyResult> {
  if (!input.confirmed) {
    return rejected([errorIssue("APPROVAL_MISSING", "Confirm this copy before it is written.")]);
  }
  if (!input.previewToken) {
    return rejected([errorIssue("INVALID_CHANGE", "A confirmed preview is required.")]);
  }

  try {
    return await db.$transaction(async (tx) => {
      const previewed = await previewReferenceCopy(tx, input);
      if (previewed.status !== "ready") {
        throw new MutationRejectedError(previewed.issues);
      }
      const preview = previewed.preview;
      if (preview.previewToken !== input.previewToken) {
        throw new MutationRejectedError([
          errorIssue(
            "STALE_PREVIEW",
            "The sources, destinations, names, provenance, or structured references changed after this preview. Nothing was written.",
          ),
        ]);
      }
      if (!preview.canApply) {
        throw new MutationRejectedError([
          errorIssue("INVALID_CHANGE", "This copy is refused until every listed blocker is resolved. Nothing was written."),
        ]);
      }

      try {
        await createWorkspaceBackup(tx, preview.workspaceId);
      } catch (error) {
        throw new MutationRejectedError([
          errorIssue(
            "BACKUP_INTEGRITY",
            error instanceof Error ? error.message : "The workspace backup could not be created. Nothing was written.",
          ),
        ]);
      }

      const copies: Array<{ sourceRecordId: string; destinationProjectId: string; recordId: string }> = [];
      for (const item of preview.items) {
        const source = await tx.record.findFirst({ where: { id: item.sourceRecordId, ...LIVE_RECORD } });
        if (!source || source.currentRevision !== item.sourceRevision) {
          throw new MutationRejectedError([
            errorIssue("STALE_PREVIEW", "A source revision changed after this preview. Nothing was written."),
          ]);
        }
        if (!isRecordType(source.type) || !isCopyableWorldReferenceType(source.type)) {
          throw new MutationRejectedError([
            errorIssue("INVALID_CHANGE", "Only eligible World references can be copied. Nothing was written."),
          ]);
        }
        const fields = parseJsonObject(source.fields);
        const copiedAt = new Date().toISOString();
        const provenance: ReferenceCopyProvenance = {
          sourceProjectId: source.projectId,
          sourceRecordId: source.id,
          sourceRevision: source.currentRevision,
          sourceAuthorityStatus: source.authorityStatus as ReferenceCopyProvenance["sourceAuthorityStatus"],
          sourceTitle: source.title,
          destinationProjectId: item.destinationProjectId,
          copiedAt,
        };

        const created = await applyMutationsInTx(
          tx,
          {
            projectId: item.destinationProjectId,
            actor: UI_ACTOR,
            source: {
              kind: REFERENCE_COPY_KIND,
              conversationLabel: encodeReferenceCopyProvenance(provenance),
              packageId: source.id,
              url: `reference-copy:${source.projectId}:${source.id}:${source.currentRevision}`,
            },
            scope: "reference",
            protectedOverrides: new Set(),
          },
          [
            {
              kind: "create_record",
              type: source.type as RecordType,
              title: item.proposedTitle,
              body: source.body,
              fields,
              authorityStatus: "draft",
              worldScope: "book",
            },
          ],
          {
            action: REFERENCE_COPY_AUDIT,
            summary: `Copied reference "${item.proposedTitle}"`,
          },
        );

        const recordId = created.outcomes[0]?.recordId;
        if (!recordId) {
          throw new MutationRejectedError([errorIssue("INVALID_CHANGE", "The copy did not create a record. Nothing was written.")]);
        }

        await copyRecordImagesInTx(tx, {
          sourceProjectId: source.projectId,
          sourceRecordId: source.id,
          destinationProjectId: item.destinationProjectId,
          destinationRecordId: recordId,
        });

        if (preview.protectCopies) {
          await setRecordProtectionInTx(tx, {
            projectId: item.destinationProjectId,
            recordId,
            protected: true,
            actor: UI_ACTOR,
          });
        }

        await writeAudit(tx, {
          projectId: item.destinationProjectId,
          action: REFERENCE_COPY_AUDIT,
          actor: UI_ACTOR,
          summary: `Copied "${source.title}" as a new draft reference`,
          details: {
            sourceProjectId: source.projectId,
            sourceRecordId: source.id,
            sourceRevision: source.currentRevision,
            sourceAuthorityStatus: source.authorityStatus,
            destinationProjectId: item.destinationProjectId,
            recordId,
            protected: preview.protectCopies,
          },
        });

        copies.push({
          sourceRecordId: source.id,
          destinationProjectId: item.destinationProjectId,
          recordId,
        });
      }

      return { status: "applied" as const, copies };
    });
  } catch (error) {
    if (error instanceof MutationRejectedError) return rejected(error.issues);
    if (error instanceof NotFoundError) {
      return rejected([errorIssue("TARGET_MISMATCH", "A selected book or reference was not found. Nothing was written.")]);
    }
    throw error;
  }
}

async function previewOneCopy(
  db: DbOrTx,
  input: {
    viewingProjectId: string;
    workspaceId: string;
    sourceRow: {
      id: string;
      projectId: string;
      type: string;
      title: string;
      body: string;
      fields: string;
      authorityStatus: string;
      protected: boolean;
      currentRevision: number;
    };
    destinationProjectId: string;
    renames: Record<string, string>;
  },
): Promise<ReferenceCopyItem> {
  const blockers: string[] = [];
  const destination = await db.project.findFirst({
    where: { id: input.destinationProjectId, workspaceId: input.workspaceId, trashedAt: null },
  });
  if (!destination) {
    blockers.push("The destination book is missing, trashed, or outside this workspace.");
  }

  const fields = parseJsonObject(input.sourceRow.fields);
  const aliases = aliasesOf(fields);
  const rename = input.renames[referenceCopyRenameKey(input.sourceRow.id, input.destinationProjectId)];
  const proposedTitle = normalizeCopyTitle(rename || input.sourceRow.title);
  if (!proposedTitle) blockers.push("The copy needs a title.");

  const destinationRecords = destination
    ? await db.record.findMany({
        where: { projectId: destination.id, ...LIVE_RECORD },
        select: { id: true, title: true, fields: true },
      })
    : [];

  const titleCollision = destinationRecords.some((row) => titlesCollide(row.title, proposedTitle));
  const aliasCollision = destinationRecords.some((row) => {
    const otherAliases = aliasesOf(parseJsonObject(row.fields));
    return aliases.some(
      (alias) => titlesCollide(alias, row.title) || otherAliases.some((other) => titlesCollide(alias, other)),
    );
  });
  const collision = titleCollision || aliasCollision;
  if (titleCollision && !rename) {
    blockers.push("A destination reference already uses this title. Rename the copy or cancel.");
  } else if (titleCollision && rename) {
    blockers.push("The reviewed title still collides with a destination reference.");
  }
  if (aliasCollision) {
    blockers.push("A destination reference already uses one of these aliases. The copy is refused so authored aliases stay unchanged.");
  }

  const previousCopy = destination ? await findPreviousCopy(db, destination.id, input.sourceRow.id) : null;
  if (previousCopy?.trashed) {
    blockers.push("A previous copy of this reference is in the destination Trash. Restore or permanently delete it first.");
  } else if (previousCopy) {
    blockers.push("This destination already has a live copy of that source reference.");
  }

  const images = await db.recordImage.findMany({
    where: { recordId: input.sourceRow.id, projectId: input.sourceRow.projectId },
    select: { name: true },
    orderBy: { position: "asc" },
  });
  const imageNames = images.map((image) => image.name);
  for (const name of imageNamesInText(input.sourceRow.body)) {
    if (!imageNames.includes(name)) {
      blockers.push(`The source text shows image:${name}, but that image is missing.`);
    }
  }

  const structured = collectStructuredReferenceIds(fields);
  const structuredRefs: ReferenceCopyStructuredRef[] = [];
  if (destination) {
    for (const recordId of structured.recordIds) {
      const resolved = await resolveAvailableReference(db, destination.id, recordId);
      structuredRefs.push({
        id: recordId,
        kind: "record",
        eligible: Boolean(resolved),
        title: resolved?.record.title ?? null,
      });
      if (!resolved) {
        blockers.push("A structured reference is unresolved or not eligible in the destination book.");
      }
    }
    for (const relationId of structured.relationIds) {
      const relation = await findRelation(db, relationId);
      const eligible =
        Boolean(relation) &&
        Boolean(await resolveAvailableReference(db, destination.id, relation!.fromRecordId)) &&
        Boolean(await resolveAvailableReference(db, destination.id, relation!.toRecordId));
      structuredRefs.push({
        id: relationId,
        kind: "relation",
        eligible,
        title: relation ? `${relation.kind}` : null,
      });
      if (!eligible) {
        blockers.push("A structured relationship is unresolved or not eligible in the destination book.");
      }
    }
  }

  const dependents = await listDependents(db, input.sourceRow.id);

  return {
    sourceRecordId: input.sourceRow.id,
    sourceProjectId: input.sourceRow.projectId,
    sourceTitle: input.sourceRow.title,
    sourceRevision: input.sourceRow.currentRevision,
    sourceAuthorityStatus: input.sourceRow.authorityStatus,
    sourceProtected: input.sourceRow.protected,
    destinationProjectId: input.destinationProjectId,
    destinationTitle: destination?.title ?? input.destinationProjectId,
    proposedTitle,
    aliases,
    imageCount: images.length,
    imageNames,
    structuredRefs,
    dependents,
    collision,
    previousCopy,
    blockers: [...new Set(blockers)],
  };
}

async function findPreviousCopy(
  db: DbOrTx,
  destinationProjectId: string,
  sourceRecordId: string,
): Promise<{ recordId: string; trashed: boolean } | null> {
  const sources = await db.source.findMany({
    where: { projectId: destinationProjectId, kind: REFERENCE_COPY_KIND },
    include: { revisions: { select: { recordId: true }, take: 1 } },
  });
  for (const source of sources) {
    const provenance = decodeReferenceCopyProvenance(source.conversationLabel);
    if (!provenance || provenance.sourceRecordId !== sourceRecordId) continue;
    const recordId = source.revisions[0]?.recordId;
    if (!recordId) continue;
    const record = await db.record.findFirst({ where: { id: recordId }, select: { id: true, trashedAt: true } });
    if (!record) continue;
    return { recordId: record.id, trashed: Boolean(record.trashedAt) };
  }
  return null;
}

async function findRelation(db: DbOrTx, relationId: string) {
  const recordRelation = await db.recordRelation.findFirst({
    where: { id: relationId },
    select: { id: true, kind: true, fromRecordId: true, toRecordId: true },
  });
  if (recordRelation) return recordRelation;
  return db.placeRelation.findFirst({
    where: { id: relationId },
    select: { id: true, kind: true, fromRecordId: true, toRecordId: true },
  });
}

async function listDependents(db: DbOrTx, recordId: string): Promise<ReferenceCopyDependent[]> {
  const [links, pins, cards, mapPins, recordFrom, recordTo, placeFrom, placeTo] = await Promise.all([
    db.recordLink.findMany({ where: { toRecordId: recordId }, select: { id: true, projectId: true } }),
    db.readingPin.findMany({ where: { recordId }, select: { id: true, projectId: true } }),
    db.boardCard.findMany({ where: { recordId }, select: { id: true, projectId: true } }),
    db.worldMapPin.findMany({ where: { recordId }, select: { id: true, projectId: true } }),
    db.recordRelation.findMany({ where: { fromRecordId: recordId }, select: { id: true, projectId: true, kind: true } }),
    db.recordRelation.findMany({ where: { toRecordId: recordId }, select: { id: true, projectId: true, kind: true } }),
    db.placeRelation.findMany({ where: { fromRecordId: recordId }, select: { id: true, projectId: true, kind: true } }),
    db.placeRelation.findMany({ where: { toRecordId: recordId }, select: { id: true, projectId: true, kind: true } }),
  ]);

  return [
    ...links.map((row) => ({ kind: "manuscript_link", label: "Manuscript link", projectId: row.projectId })),
    ...pins.map((row) => ({ kind: "reading_pin", label: "Reading pin", projectId: row.projectId })),
    ...cards.map((row) => ({ kind: "board_card", label: "Board card", projectId: row.projectId })),
    ...mapPins.map((row) => ({ kind: "map_pin", label: "Map pin", projectId: row.projectId })),
    ...recordFrom.map((row) => ({ kind: "record_relation", label: `Relationship ${row.kind}`, projectId: row.projectId })),
    ...recordTo.map((row) => ({ kind: "record_relation", label: `Relationship ${row.kind}`, projectId: row.projectId })),
    ...placeFrom.map((row) => ({ kind: "place_relation", label: `Place relationship ${row.kind}`, projectId: row.projectId })),
    ...placeTo.map((row) => ({ kind: "place_relation", label: `Place relationship ${row.kind}`, projectId: row.projectId })),
  ];
}

function uniqueIds(ids: readonly string[]): string[] {
  return [...new Set(ids.map((id) => id.trim()).filter(Boolean))].sort();
}

function normalizeRenames(renames: Record<string, string> | undefined): Record<string, string> {
  const next: Record<string, string> = {};
  for (const [key, value] of Object.entries(renames ?? {})) {
    const title = normalizeCopyTitle(value);
    if (title) next[key] = title;
  }
  return next;
}

function rejected(issues: Issue[]): ReferenceCopyApplyResult {
  return { status: "rejected", issues };
}
