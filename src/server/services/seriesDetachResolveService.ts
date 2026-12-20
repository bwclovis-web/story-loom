import { errorIssue, type Issue } from "@/domain/issues";
import {
  isSeriesDetachRemovableKind,
  SERIES_DETACH_MAP_IMAGE_KIND,
  type SeriesDetachItem,
  type SeriesDetachPreview,
} from "@/domain/seriesDetachPreview";
import type { Db, Tx } from "../db";
import { writeAudit } from "./auditService";
import { createWorkspaceBackup } from "./backupService";
import { MutationRejectedError, NotFoundError } from "./errors";
import { previewDetachFromSeries } from "./seriesDetachPreviewService";
import { seriesSchemaStatus } from "./seriesMappingApplyService";
import { membershipReaderEnabled } from "./seriesReaderMode";

/**
 * Reviewed removal of selected blocking Series-detach dependents.
 *
 * Rebuilds the accepted WP7c preview inside the transaction. Removes only
 * confirmed blocking pins, board cards, and series-scoped relations.
 * Map-image association removal is refused. Membership stays. Detach is a
 * separate confirmed apply.
 */

export const SERIES_DETACH_RESOLVE_AUDIT = "series.detach.dependent.remove";

export const SERIES_DETACH_MAP_IMAGE_LIMITATION =
  "A map must keep its image. Removing that association would require deleting the map, its pins, or changing the schema. Nothing was written.";

export type SeriesDetachResolveResult =
  | {
      status: "applied";
      workspaceId: string;
      seriesId: string;
      projectId: string;
      removedItemIds: string[];
    }
  | { status: "rejected"; issues: Issue[] };

export interface SeriesDetachResolveInput {
  workspaceId: string;
  seriesId: string;
  projectId: string;
  previewToken: string;
  confirmed: boolean;
  selectedItemIds: string[];
  actor?: string;
}

export async function applyReviewedDependentRemoval(
  db: Db,
  input: SeriesDetachResolveInput,
): Promise<SeriesDetachResolveResult> {
  if (!input.confirmed) {
    return rejected([errorIssue("APPROVAL_MISSING", "Confirm the selected removals before they are written.")]);
  }
  if (!input.previewToken) {
    return rejected([errorIssue("INVALID_CHANGE", "A confirmed preview is required.")]);
  }
  if (!membershipReaderEnabled()) {
    return rejected([
      errorIssue("INVALID_CHANGE", "Reviewed dependent removal requires the membership reader. Nothing was written."),
    ]);
  }

  const selected = normalizeSelectedIds(input.selectedItemIds);
  if (selected.status === "rejected") return selected;

  const schema = await seriesSchemaStatus(db);
  if (schema.status !== "ready") {
    return rejected([errorIssue("SERIES_SCHEMA_REQUIRED", schema.message)]);
  }

  try {
    return await db.$transaction(async (tx) => {
      const previewed = await previewDetachFromSeries(tx, {
        workspaceId: input.workspaceId,
        seriesId: input.seriesId,
        projectId: input.projectId,
      });
      if (previewed.status !== "ready") {
        throw new MutationRejectedError(
          previewed.status === "rejected"
            ? previewed.issues
            : [errorIssue("SERIES_SCHEMA_REQUIRED", previewed.message)],
        );
      }

      const preview = previewed.preview;
      if (preview.workspaceId !== input.workspaceId || preview.seriesId !== input.seriesId) {
        throw new MutationRejectedError([
          errorIssue("TARGET_MISMATCH", "That series or book was not found. Nothing was written."),
        ]);
      }
      if (preview.previewToken !== input.previewToken) {
        throw new MutationRejectedError([
          errorIssue(
            "STALE_PREVIEW",
            "The series, books, stored scopes, dependents, or availability consequences changed after this preview. Nothing was written.",
          ),
        ]);
      }

      const chosen = resolveSelectedItems(preview, selected.ids);
      if (chosen.status === "rejected") throw new MutationRejectedError(chosen.issues);

      await requireRestorableBackup(tx, preview.workspaceId, "before");

      const removedCards = new Set<string>();
      for (const item of chosen.items) {
        if ((item.kind === "board_card" || item.kind === "board_card_image") && item.dependentId) {
          if (removedCards.has(item.dependentId)) continue;
          removedCards.add(item.dependentId);
        }
        await removeBlockingDependent(tx, preview, item);
      }

      await requireRestorableBackup(tx, preview.workspaceId, "after");

      const membership = await tx.seriesMembership.findUnique({
        where: { projectId: preview.leavingProjectId },
        select: { seriesId: true },
      });
      if (!membership || membership.seriesId !== preview.seriesId) {
        throw new MutationRejectedError([
          errorIssue("INVALID_CHANGE", "Reviewed removal must leave series membership unchanged. Nothing was written."),
        ]);
      }

      await writeAudit(tx, {
        projectId: preview.leavingProjectId,
        action: SERIES_DETACH_RESOLVE_AUDIT,
        actor: input.actor ?? "author",
        summary: `Removed ${chosen.items.length} blocking dependent${chosen.items.length === 1 ? "" : "s"} before leaving "${preview.seriesName}"`,
        details: {
          workspaceId: preview.workspaceId,
          seriesId: preview.seriesId,
          projectId: preview.leavingProjectId,
          previewToken: preview.previewToken,
          removedItemIds: chosen.items.map((item) => item.id),
          removedDependents: chosen.items.map((item) => ({
            itemId: item.id,
            kind: item.kind,
            dependentId: item.dependentId,
            recordId: item.recordId,
            viewingProjectId: item.viewingProjectId,
          })),
          membershipUnchanged: true,
        },
      });

      return {
        status: "applied" as const,
        workspaceId: preview.workspaceId,
        seriesId: preview.seriesId,
        projectId: preview.leavingProjectId,
        removedItemIds: chosen.items.map((item) => item.id),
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

function normalizeSelectedIds(
  selectedItemIds: string[],
): { status: "ok"; ids: string[] } | { status: "rejected"; issues: Issue[] } {
  if (!Array.isArray(selectedItemIds) || selectedItemIds.length === 0) {
    return {
      status: "rejected",
      issues: [errorIssue("INVALID_CHANGE", "Select at least one blocking dependent to remove. Nothing was written.")],
    };
  }
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const raw of selectedItemIds) {
    if (typeof raw !== "string" || !raw.trim()) {
      return {
        status: "rejected",
        issues: [errorIssue("INVALID_CHANGE", "A selected dependent identifier is invalid. Nothing was written.")],
      };
    }
    const id = raw.trim();
    if (seen.has(id)) {
      return {
        status: "rejected",
        issues: [errorIssue("DUPLICATE_TARGET", "A dependent was selected more than once. Nothing was written.")],
      };
    }
    seen.add(id);
    ids.push(id);
  }
  return { status: "ok", ids };
}

function resolveSelectedItems(
  preview: SeriesDetachPreview,
  selectedIds: string[],
): { status: "ok"; items: SeriesDetachItem[] } | { status: "rejected"; issues: Issue[] } {
  const byId = new Map(preview.items.map((item) => [item.id, item]));
  const items: SeriesDetachItem[] = [];
  for (const id of selectedIds) {
    const item = byId.get(id);
    if (!item) {
      return {
        status: "rejected",
        issues: [
          errorIssue(
            "TARGET_MISMATCH",
            "A selected dependent is not on the current leave preview. Nothing was written.",
          ),
        ],
      };
    }
    if (item.class !== "blocking") {
      return {
        status: "rejected",
        issues: [
          errorIssue(
            "INVALID_CHANGE",
            "Only a blocking dependent on this leave preview can be removed. Nothing was written.",
          ),
        ],
      };
    }
    if (item.kind === SERIES_DETACH_MAP_IMAGE_KIND) {
      return {
        status: "rejected",
        issues: [errorIssue("INVALID_CHANGE", SERIES_DETACH_MAP_IMAGE_LIMITATION)],
      };
    }
    if (!isSeriesDetachRemovableKind(item.kind) || !item.dependentId || !item.viewingProjectId) {
      return {
        status: "rejected",
        issues: [
          errorIssue("INVALID_CHANGE", "That blocking dependent cannot be removed by this reviewed operation. Nothing was written."),
        ],
      };
    }
    items.push(item);
  }

  const selected = new Set(selectedIds);
  for (const item of items) {
    if ((item.kind !== "board_card" && item.kind !== "board_card_image") || !item.dependentId) continue;
    const siblings = preview.items.filter(
      (row) =>
        row.class === "blocking" &&
        row.dependentId === item.dependentId &&
        (row.kind === "board_card" || row.kind === "board_card_image") &&
        !selected.has(row.id),
    );
    if (siblings.length > 0) {
      return {
        status: "rejected",
        issues: [
          errorIssue(
            "INVALID_CHANGE",
            "That board card has more than one blocking citation. Select every blocking row for that card, or keep them all. Nothing was written.",
          ),
        ],
      };
    }
  }

  return { status: "ok", items };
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
            : "This removal would leave a portable backup unrestorable. Nothing was written.",
      ),
    ]);
  }
}

async function removeBlockingDependent(tx: Tx, preview: SeriesDetachPreview, item: SeriesDetachItem): Promise<void> {
  const dependentId = item.dependentId!;
  const owningProjectId = item.viewingProjectId!;
  if (item.kind === "world_map_pin") {
    const pin = await tx.worldMapPin.findFirst({
      where: { id: dependentId, projectId: owningProjectId },
      select: { id: true, mapId: true, recordId: true, projectId: true },
    });
    if (!pin || pin.recordId !== item.recordId) {
      throw new MutationRejectedError([
        errorIssue("TARGET_MISMATCH", "That map pin is no longer the blocking dependent on this preview. Nothing was written."),
      ]);
    }
    await tx.worldMapPin.delete({ where: { id: pin.id } });
    await tx.worldMap.update({ where: { id: pin.mapId }, data: { updatedAt: new Date() } });
    await writeAudit(tx, {
      projectId: pin.projectId,
      action: "world_map_pin.remove",
      actor: "author",
      summary: "Removed a map pin",
      details: { mapId: pin.mapId, pinId: pin.id, recordId: pin.recordId, seriesDetachResolve: true },
    });
    return;
  }

  if (item.kind === "board_card" || item.kind === "board_card_image") {
    const card = await tx.boardCard.findFirst({
      where: { id: dependentId, projectId: owningProjectId },
      select: { id: true, boardId: true, kind: true, recordId: true, imageId: true, projectId: true },
    });
    if (!card) {
      throw new MutationRejectedError([
        errorIssue("TARGET_MISMATCH", "That board card is no longer the blocking dependent on this preview. Nothing was written."),
      ]);
    }
    if (item.kind === "board_card" && card.recordId !== item.recordId) {
      throw new MutationRejectedError([
        errorIssue("TARGET_MISMATCH", "That board card is no longer the blocking dependent on this preview. Nothing was written."),
      ]);
    }
    if (item.kind === "board_card_image" && !card.imageId) {
      throw new MutationRejectedError([
        errorIssue("TARGET_MISMATCH", "That board card is no longer the blocking dependent on this preview. Nothing was written."),
      ]);
    }
    await tx.boardCard.delete({ where: { id: card.id } });
    await tx.board.update({ where: { id: card.boardId }, data: { updatedAt: new Date() } });
    await writeAudit(tx, {
      projectId: card.projectId,
      action: "board_card.remove",
      actor: "author",
      summary: "Removed a card from a board",
      details: {
        boardId: card.boardId,
        cardId: card.id,
        kind: card.kind,
        recordId: card.recordId,
        imageId: card.imageId,
        seriesDetachResolve: true,
      },
    });
    return;
  }

  if (item.kind === "place_relation") {
    const row = await tx.placeRelation.findFirst({
      where: { id: dependentId, projectId: owningProjectId, scope: "series" },
      include: { from: { select: { title: true } }, to: { select: { title: true } } },
    });
    if (!row) {
      throw new MutationRejectedError([
        errorIssue(
          "TARGET_MISMATCH",
          "That series-scoped relationship is no longer the blocking dependent on this preview. Nothing was written.",
        ),
      ]);
    }
    await tx.placeRelation.delete({ where: { id: row.id } });
    await writeAudit(tx, {
      projectId: row.projectId,
      action: "place_relation.remove",
      actor: "author",
      summary: `Removed relationship between "${row.from.title}" and "${row.to.title}"`,
      details: {
        relationId: row.id,
        kind: row.kind,
        scope: row.scope,
        fromRecordId: row.fromRecordId,
        toRecordId: row.toRecordId,
        seriesDetachResolve: true,
      },
    });
    return;
  }

  if (item.kind === "record_relation") {
    const row = await tx.recordRelation.findFirst({
      where: { id: dependentId, projectId: owningProjectId, scope: "series" },
      include: { from: { select: { title: true } }, to: { select: { title: true } } },
    });
    if (!row) {
      throw new MutationRejectedError([
        errorIssue(
          "TARGET_MISMATCH",
          "That series-scoped relationship is no longer the blocking dependent on this preview. Nothing was written.",
        ),
      ]);
    }
    await tx.recordRelation.delete({ where: { id: row.id } });
    await writeAudit(tx, {
      projectId: row.projectId,
      action: "record_relation.remove",
      actor: "author",
      summary: `Removed relationship between "${row.from.title}" and "${row.to.title}"`,
      details: {
        relationId: row.id,
        kind: row.kind,
        scope: row.scope,
        fromRecordId: row.fromRecordId,
        toRecordId: row.toRecordId,
        seriesDetachResolve: true,
      },
    });
    return;
  }

  throw new MutationRejectedError([
    errorIssue("INVALID_CHANGE", "That blocking dependent cannot be removed by this reviewed operation. Nothing was written."),
  ]);
}

function rejected(issues: Issue[]): SeriesDetachResolveResult {
  return { status: "rejected", issues };
}
