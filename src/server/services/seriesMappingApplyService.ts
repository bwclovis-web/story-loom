import { errorIssue, type Issue } from "@/domain/issues";
import { newId } from "@/domain/ids";
import {
  buildLegacySeriesMappingPreview,
  mappingTimestamp,
  type LegacyMappingProjectInput,
  type LegacySeriesMappingPreview,
} from "@/domain/seriesMappingPreview";
import type { Db, DbOrTx, Tx } from "../db";
import { writeAudit } from "./auditService";
import { MutationRejectedError, NotFoundError } from "./errors";

/**
 * Confirmed legacy mapping apply.
 *
 * Creates Series and SeriesMembership rows from one preview token. It does not
 * change seriesName, bookName, assignmentRevision, worldScope, records, or
 * revisions, and it does not migrate a database that lacks the Series tables.
 */

const SERIES_COLUMNS = ["id", "workspaceId", "name", "createdAt", "trashedAt"] as const;
const MEMBERSHIP_COLUMNS = ["projectId", "seriesId", "workspaceId", "seriesPosition", "createdAt"] as const;

export const SERIES_MEMBERSHIP_AUDIT = "series.membership.apply";

export interface ConfirmedSeriesMember {
  projectId: string;
  seriesPosition: number | null;
}

export interface ConfirmedSeriesView {
  id: string;
  name: string;
  memberships: ConfirmedSeriesMember[];
}

export type SeriesSchemaStatus =
  | { status: "ready" }
  | { status: "absent" | "partial"; message: string };

export type ApplySeriesMappingResult =
  | {
      status: "applied" | "already_applied";
      series: ConfirmedSeriesView[];
      createdSeries: number;
      createdMemberships: number;
    }
  | { status: "rejected"; issues: Issue[] };

export async function seriesSchemaStatus(db: DbOrTx): Promise<SeriesSchemaStatus> {
  const rows = await db.$queryRawUnsafe<Array<{ name: string }>>(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('Series', 'SeriesMembership')`,
  );
  const present = new Set(rows.map((row) => String(row.name)));
  const hasSeries = present.has("Series");
  const hasMembership = present.has("SeriesMembership");
  if (!hasSeries && !hasMembership) {
    return {
      status: "absent",
      message:
        "This database does not have the Series tables. Confirming a mapping will not create them and will not migrate the database.",
    };
  }
  if (!hasSeries || !hasMembership) {
    return {
      status: "partial",
      message: `Series schema is partial (Series=${hasSeries ? "present" : "absent"}, SeriesMembership=${hasMembership ? "present" : "absent"}). Confirming a mapping will not migrate the database.`,
    };
  }
  const missing: string[] = [];
  for (const column of SERIES_COLUMNS) {
    if (!(await tableHasColumn(db, "Series", column))) missing.push(`Series.${column}`);
  }
  for (const column of MEMBERSHIP_COLUMNS) {
    if (!(await tableHasColumn(db, "SeriesMembership", column))) missing.push(`SeriesMembership.${column}`);
  }
  if (missing.length > 0) {
    return {
      status: "partial",
      message: `Series schema is partial (missing ${missing.join(", ")}). Confirming a mapping will not migrate the database.`,
    };
  }
  return { status: "ready" };
}

export async function readConfirmedSeries(db: Db, workspaceId: string): Promise<ConfirmedSeriesView[]> {
  const schema = await seriesSchemaStatus(db);
  if (schema.status !== "ready") return [];
  const series = await db.series.findMany({
    where: { workspaceId },
    orderBy: { id: "asc" },
    include: { memberships: { orderBy: { projectId: "asc" } } },
  });
  return series.map((row) => ({
    id: row.id,
    name: row.name,
    memberships: row.memberships.map((membership) => ({
      projectId: membership.projectId,
      seriesPosition: membership.seriesPosition,
    })),
  }));
}

export async function applyConfirmedSeriesMapping(
  db: Db,
  input: { workspaceId: string; previewToken: string; actor?: string },
): Promise<ApplySeriesMappingResult> {
  if (!input.workspaceId) return rejected([errorIssue("INVALID_CHANGE", "Workspace id is required.")]);
  if (!input.previewToken) return rejected([errorIssue("INVALID_CHANGE", "A confirmed preview is required.")]);

  const schema = await seriesSchemaStatus(db);
  if (schema.status !== "ready") {
    return rejected([errorIssue("SERIES_SCHEMA_REQUIRED", schema.message)]);
  }

  try {
    return await db.$transaction(async (tx) => {
      const workspace = await tx.workspace.findUnique({ where: { id: input.workspaceId } });
      if (!workspace) throw new NotFoundError(`Workspace ${input.workspaceId} not found`);
      const projects = await tx.project.findMany({
        where: { workspaceId: workspace.id },
        select: {
          id: true,
          workspaceId: true,
          title: true,
          seriesName: true,
          bookName: true,
          assignmentRevision: true,
          trashedAt: true,
        },
      });
      const preview = buildLegacySeriesMappingPreview({
        workspaceId: workspace.id,
        projects: projects.map(toMappingInput),
      });
      if (preview.previewToken !== input.previewToken) {
        throw new MutationRejectedError([
          errorIssue(
            "STALE_PREVIEW",
            "The projects or their assignment revisions changed after this preview. Nothing was written.",
          ),
        ]);
      }
      return applyPreview(tx, preview, input.actor ?? "author");
    });
  } catch (error) {
    if (error instanceof MutationRejectedError) return rejected(error.issues);
    throw error;
  }
}

async function applyPreview(tx: Tx, preview: LegacySeriesMappingPreview, actor: string): Promise<ApplySeriesMappingResult> {
  let createdSeries = 0;
  let createdMemberships = 0;
  const series: ConfirmedSeriesView[] = [];

  for (const group of preview.proposedGroups) {
    const matches = await tx.series.findMany({
      where: { workspaceId: preview.workspaceId, name: group.seriesName },
      orderBy: { id: "asc" },
    });
    if (matches.length > 1) {
      throw new MutationRejectedError([
        errorIssue(
          "DUPLICATE_TARGET",
          "More than one series already uses this exact name in the workspace. Nothing was written.",
        ),
      ]);
    }
    const row =
      matches[0] ??
      (await tx.series.create({
        data: {
          id: newId("ser"),
          workspaceId: preview.workspaceId,
          name: group.seriesName,
        },
      }));
    if (!matches[0]) createdSeries += 1;

    const members: ConfirmedSeriesMember[] = [];
    for (const member of group.proposedMembers) {
      if (member.trashedAt) continue;
      const project = await tx.project.findUnique({ where: { id: member.projectId } });
      if (!project || project.workspaceId !== preview.workspaceId) {
        throw new MutationRejectedError([
          errorIssue("SCOPE_VIOLATION", "A proposed project is not in this workspace. Nothing was written."),
        ]);
      }
      if (project.trashedAt) continue;
      const existing = await tx.seriesMembership.findUnique({ where: { projectId: project.id } });
      if (existing && existing.seriesId !== row.id) {
        throw new MutationRejectedError([
          errorIssue("DUPLICATE_TARGET", "A project already belongs to another series. Nothing was written."),
        ]);
      }
      if (existing && existing.seriesPosition !== null) {
        throw new MutationRejectedError([
          errorIssue(
            "INVALID_CHANGE",
            "A proposed project already has a series position. This mapping leaves series position unset. Nothing was written.",
          ),
        ]);
      }
      if (!existing) {
        await tx.seriesMembership.create({
          data: {
            projectId: project.id,
            seriesId: row.id,
            workspaceId: preview.workspaceId,
            seriesPosition: null,
          },
        });
        createdMemberships += 1;
        await writeAudit(tx, {
          projectId: project.id,
          action: SERIES_MEMBERSHIP_AUDIT,
          actor,
          summary: "Confirmed series membership",
          details: {
            seriesId: row.id,
            seriesName: row.name,
            projectId: project.id,
            seriesPosition: null,
            previewToken: preview.previewToken,
          },
        });
      }
      members.push({ projectId: project.id, seriesPosition: null });
    }
    series.push({ id: row.id, name: row.name, memberships: members });
  }

  return {
    status: createdSeries === 0 && createdMemberships === 0 ? "already_applied" : "applied",
    series,
    createdSeries,
    createdMemberships,
  };
}

function toMappingInput(project: {
  id: string;
  workspaceId: string;
  title: string;
  seriesName: string | null;
  bookName: string | null;
  assignmentRevision: number;
  trashedAt: Date | null;
}): LegacyMappingProjectInput {
  return {
    id: project.id,
    workspaceId: project.workspaceId,
    title: project.title,
    seriesName: project.seriesName,
    bookName: project.bookName,
    assignmentRevision: project.assignmentRevision,
    trashedAt: mappingTimestamp(project.trashedAt),
  };
}

async function tableHasColumn(db: DbOrTx, table: "Series" | "SeriesMembership", column: string): Promise<boolean> {
  const rows = await db.$queryRawUnsafe<Array<{ name: string }>>(`PRAGMA table_info("${table}")`);
  return rows.some((row) => String(row.name) === column);
}

function rejected(issues: Issue[]): ApplySeriesMappingResult {
  return { status: "rejected", issues };
}
