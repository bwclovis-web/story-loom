import { errorIssue, type Issue } from "@/domain/issues";
import { stableStringify } from "@/domain/json";
import type { SeriesDetachClass, SeriesDetachPreview } from "@/domain/seriesDetachPreview";
import type { Db } from "../db";
import { writeAudit } from "./auditService";
import { createWorkspaceBackup } from "./backupService";
import { MutationRejectedError, NotFoundError } from "./errors";
import { previewDetachFromSeries } from "./seriesDetachPreviewService";
import { seriesSchemaStatus } from "./seriesMappingApplyService";
import { membershipReaderEnabled } from "./seriesReaderMode";

/**
 * Confirmed membership-only Series detach.
 *
 * Rebuilds the accepted WP7c preview inside the transaction. Removes only
 * the confirmed SeriesMembership row. Does not copy, unshare, relocate,
 * delete, or rewrite references.
 */

export const SERIES_DETACH_AUDIT = "series.membership.detach";

const KNOWN_CLASSES: ReadonlySet<SeriesDetachClass> = new Set([
  "blocking",
  "author_decision",
  "remaining_valid",
  "informational",
]);

export type SeriesDetachApplyResult =
  | {
      status: "applied";
      workspaceId: string;
      seriesId: string;
      projectId: string;
    }
  | { status: "rejected"; issues: Issue[] };

export interface SeriesDetachApplyInput {
  workspaceId: string;
  seriesId: string;
  projectId: string;
  previewToken: string;
  confirmed: boolean;
  actor?: string;
}

export async function applyDetachFromSeries(db: Db, input: SeriesDetachApplyInput): Promise<SeriesDetachApplyResult> {
  if (!input.confirmed) {
    return rejected([errorIssue("APPROVAL_MISSING", "Confirm this series detach before it is written.")]);
  }
  if (!input.previewToken) {
    return rejected([errorIssue("INVALID_CHANGE", "A confirmed preview is required.")]);
  }
  if (!membershipReaderEnabled()) {
    return rejected([
      errorIssue(
        "INVALID_CHANGE",
        "Series detach requires the membership reader. Nothing was written.",
      ),
    ]);
  }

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
      if (preview.previewToken !== input.previewToken) {
        throw new MutationRejectedError([
          errorIssue(
            "STALE_PREVIEW",
            "The series, books, stored scopes, dependents, or availability consequences changed after this preview. Nothing was written.",
          ),
        ]);
      }

      const refusal = applyRefusal(preview);
      if (refusal) throw new MutationRejectedError([refusal]);

      const remainingBefore = await tx.seriesMembership.findMany({
        where: { seriesId: preview.seriesId, projectId: { not: preview.leavingProjectId } },
        orderBy: { projectId: "asc" },
        select: { projectId: true, seriesPosition: true },
      });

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

      await tx.seriesMembership.delete({ where: { projectId: preview.leavingProjectId } });

      try {
        await createWorkspaceBackup(tx, preview.workspaceId);
      } catch (error) {
        throw new MutationRejectedError([
          errorIssue(
            "BACKUP_INTEGRITY",
            error instanceof Error
              ? error.message
              : "This detach would leave a portable backup unrestorable. Nothing was written.",
          ),
        ]);
      }

      const remainingAfter = await tx.seriesMembership.findMany({
        where: { seriesId: preview.seriesId },
        orderBy: { projectId: "asc" },
        select: { projectId: true, seriesPosition: true },
      });
      if (stableStringify(remainingAfter) !== stableStringify(remainingBefore)) {
        throw new MutationRejectedError([
          errorIssue("INVALID_CHANGE", "Detach would change another member's stored position. Nothing was written."),
        ]);
      }

      await writeAudit(tx, {
        projectId: preview.leavingProjectId,
        action: SERIES_DETACH_AUDIT,
        actor: input.actor ?? "author",
        summary: `Left series "${preview.seriesName}"`,
        details: {
          workspaceId: preview.workspaceId,
          seriesId: preview.seriesId,
          projectId: preview.leavingProjectId,
          removedPosition: preview.seriesPosition,
          remainingProjectIds: remainingAfter.map((row) => row.projectId),
          previewToken: preview.previewToken,
          membershipOnly: true,
        },
      });

      return {
        status: "applied" as const,
        workspaceId: preview.workspaceId,
        seriesId: preview.seriesId,
        projectId: preview.leavingProjectId,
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

function applyRefusal(preview: SeriesDetachPreview): Issue | null {
  if (preview.items.some((item) => !KNOWN_CLASSES.has(item.class))) {
    return errorIssue("INVALID_CHANGE", "Detach found an unknown dependency. Nothing was written.");
  }
  if (preview.items.some((item) => item.class === "blocking")) {
    return errorIssue(
      "DELETE_BLOCKED",
      "Detach is refused while a blocking dependency remains. Nothing was written.",
    );
  }
  return null;
}

function rejected(issues: Issue[]): SeriesDetachApplyResult {
  return { status: "rejected", issues };
}
