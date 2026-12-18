import { errorIssue, type Issue } from "@/domain/issues";
import {
  SERIES_TRASH_PREVIEW_KIND,
  seriesTrashToken,
  type SeriesTrashAvailabilityChange,
  type SeriesTrashMember,
  type SeriesTrashOperation,
  type SeriesTrashPreview,
} from "@/domain/seriesTrash";
import { isWorldType } from "@/ui/world";
import type { Db, DbOrTx, Tx } from "../db";
import { writeAudit } from "./auditService";
import { MutationRejectedError, NotFoundError } from "./errors";
import { seriesSchemaStatus } from "./seriesMappingApplyService";

/**
 * Series Trash and restoration.
 *
 * Trash sets Series.trashedAt. Restore clears it. Memberships, positions,
 * stored scopes, seriesName, and member books stay. Permanent deletion stays
 * in trashService and is allowed only for an empty trashed Series.
 */

export const SERIES_TRASH_AUDIT = "series.trash";
export const SERIES_RESTORE_AUDIT = "series.restore";

export type SeriesTrashPreviewResult =
  | { status: "ready"; preview: SeriesTrashPreview }
  | { status: "schema"; message: string }
  | { status: "rejected"; issues: Issue[] };

export type SeriesTrashApplyResult =
  | { status: "applied"; operation: SeriesTrashOperation; seriesId: string; seriesName: string; workspaceId: string }
  | { status: "rejected"; issues: Issue[] };

export interface SeriesTrashApplyInput {
  operation: SeriesTrashOperation;
  workspaceId: string;
  seriesId: string;
  previewToken: string;
  confirmed: boolean;
  actor?: string;
}

export async function previewTrashSeries(
  db: Db,
  input: { workspaceId: string; seriesId: string },
): Promise<SeriesTrashPreviewResult> {
  return previewOperation(db, { operation: "trash", workspaceId: input.workspaceId, seriesId: input.seriesId });
}

export async function previewRestoreSeries(
  db: Db,
  input: { seriesId: string; workspaceId?: string },
): Promise<SeriesTrashPreviewResult> {
  const schema = await seriesSchemaStatus(db);
  if (schema.status !== "ready") return { status: "schema", message: schema.message };
  const series = await db.series.findUnique({ where: { id: input.seriesId } });
  if (!series) throw new NotFoundError(`Series ${input.seriesId} not found`);
  if (input.workspaceId && series.workspaceId !== input.workspaceId) {
    throw new NotFoundError(`Series ${input.seriesId} not found`);
  }
  return previewOperation(db, { operation: "restore", workspaceId: series.workspaceId, seriesId: series.id });
}

export async function applySeriesTrash(db: Db, input: SeriesTrashApplyInput): Promise<SeriesTrashApplyResult> {
  if (!input.confirmed) {
    return rejected([errorIssue("APPROVAL_MISSING", "Confirm this series change before it is written.")]);
  }
  if (!input.previewToken) {
    return rejected([errorIssue("INVALID_CHANGE", "A confirmed preview is required.")]);
  }

  const schema = await seriesSchemaStatus(db);
  if (schema.status !== "ready") {
    return rejected([errorIssue("SERIES_SCHEMA_REQUIRED", schema.message)]);
  }

  try {
    return await db.$transaction(async (tx) => {
      const previewed = await buildPreview(tx, input);
      if (previewed.status !== "ready") {
        throw new MutationRejectedError(
          previewed.status === "rejected" ? previewed.issues : [errorIssue("SERIES_SCHEMA_REQUIRED", previewed.message)],
        );
      }
      if (previewed.preview.previewToken !== input.previewToken) {
        throw new MutationRejectedError([
          errorIssue(
            "STALE_PREVIEW",
            "The series, books, or stored scopes changed after this preview. Nothing was written.",
          ),
        ]);
      }
      return applyPreview(tx, previewed.preview, input.actor ?? "author");
    });
  } catch (error) {
    if (error instanceof MutationRejectedError) return rejected(error.issues);
    throw error;
  }
}

async function previewOperation(
  db: Db,
  input: { operation: SeriesTrashOperation; workspaceId: string; seriesId: string },
): Promise<SeriesTrashPreviewResult> {
  const schema = await seriesSchemaStatus(db);
  if (schema.status !== "ready") return { status: "schema", message: schema.message };
  try {
    return await buildPreview(db, input);
  } catch (error) {
    if (error instanceof MutationRejectedError) return rejected(error.issues);
    throw error;
  }
}

async function buildPreview(
  db: DbOrTx,
  input: { operation: SeriesTrashOperation; workspaceId: string; seriesId: string },
): Promise<SeriesTrashPreviewResult> {
  const workspace = await db.workspace.findUnique({ where: { id: input.workspaceId } });
  if (!workspace) throw new NotFoundError(`Workspace ${input.workspaceId} not found`);
  if (workspace.trashedAt) {
    return rejected([
      errorIssue(
        "IN_TRASH",
        input.operation === "restore"
          ? `Workspace "${workspace.name}" is also in the Trash. Restore it first.`
          : "This workspace is in the Trash. Nothing was written.",
      ),
    ]);
  }

  const series = await db.series.findUnique({ where: { id: input.seriesId } });
  if (!series || series.workspaceId !== workspace.id) {
    throw new NotFoundError(`Series ${input.seriesId} not found`);
  }

  if (input.operation === "trash" && series.trashedAt) {
    return rejected([errorIssue("IN_TRASH", "This series is already in the Trash. Nothing was written.")]);
  }
  if (input.operation === "restore" && !series.trashedAt) {
    return rejected([errorIssue("INVALID_CHANGE", "This series is not in the Trash. Nothing was written.")]);
  }

  if (input.operation === "restore") {
    const duplicate = await db.series.findFirst({
      where: { workspaceId: workspace.id, name: series.name, id: { not: series.id } },
    });
    if (duplicate) {
      return rejected([
        errorIssue(
          "DUPLICATE_TARGET",
          "Another series in this workspace already uses that exact name. Nothing was written.",
        ),
      ]);
    }
  }

  const members = await loadMembers(db, series.id);
  if (input.operation === "restore") {
    const incompatible = await restoreCompatibilityIssues(db, series.id, workspace.id, members);
    if (incompatible.length > 0) return rejected(incompatible);
  }

  const before = await liveMembership(db, workspace.id);
  const after = new Map(before);
  if (input.operation === "trash") {
    for (const member of members) after.delete(member.projectId);
  } else {
    for (const member of members) after.set(member.projectId, series.id);
  }

  const availability = await availabilityChanges(db, workspace.id, before, after, members, input.operation);

  const unsigned: Omit<SeriesTrashPreview, "previewToken"> = {
    kind: SERIES_TRASH_PREVIEW_KIND,
    operation: input.operation,
    workspaceId: workspace.id,
    workspaceName: workspace.name,
    seriesId: series.id,
    seriesName: series.name,
    trashedAt: series.trashedAt ? series.trashedAt.toISOString() : null,
    members,
    storedWorldScopesUnchanged: true,
    availabilityChanges: availability,
  };

  return { status: "ready", preview: { ...unsigned, previewToken: seriesTrashToken(unsigned) } };
}

async function applyPreview(tx: Tx, preview: SeriesTrashPreview, actor: string): Promise<SeriesTrashApplyResult> {
  if (preview.operation === "restore") {
    const incompatible = await restoreCompatibilityIssues(tx, preview.seriesId, preview.workspaceId, preview.members);
    if (incompatible.length > 0) throw new MutationRejectedError(incompatible);
  }

  await tx.series.update({
    where: { id: preview.seriesId },
    data: { trashedAt: preview.operation === "trash" ? new Date() : null },
  });

  await writeTrashAudit(tx, preview, actor);

  return {
    status: "applied",
    operation: preview.operation,
    seriesId: preview.seriesId,
    seriesName: preview.seriesName,
    workspaceId: preview.workspaceId,
  };
}

async function writeTrashAudit(tx: Tx, preview: SeriesTrashPreview, actor: string) {
  const projectIds = preview.members.map((member) => member.projectId);
  const projects =
    projectIds.length > 0
      ? await tx.project.findMany({ where: { id: { in: projectIds } }, select: { id: true }, orderBy: { id: "asc" } })
      : await tx.project.findMany({
          where: { workspaceId: preview.workspaceId, trashedAt: null },
          select: { id: true },
          orderBy: { id: "asc" },
        });
  const action = preview.operation === "trash" ? SERIES_TRASH_AUDIT : SERIES_RESTORE_AUDIT;
  const summary =
    preview.operation === "trash"
      ? `Moved series "${preview.seriesName}" to the Trash`
      : `Restored series "${preview.seriesName}" from the Trash`;
  for (const project of projects) {
    await writeAudit(tx, {
      projectId: project.id,
      action,
      actor,
      summary,
      details: {
        kind: "series",
        workspaceId: preview.workspaceId,
        seriesId: preview.seriesId,
        previewToken: preview.previewToken,
      },
    });
  }
}

async function loadMembers(db: DbOrTx, seriesId: string): Promise<SeriesTrashMember[]> {
  const rows = await db.seriesMembership.findMany({
    where: { seriesId },
    select: {
      projectId: true,
      seriesPosition: true,
      project: { select: { title: true, trashedAt: true } },
    },
    orderBy: { projectId: "asc" },
  });
  return rows.map((row) => ({
    projectId: row.projectId,
    title: row.project.title,
    trashed: Boolean(row.project.trashedAt),
    seriesPosition: row.seriesPosition,
  }));
}

async function restoreCompatibilityIssues(
  db: DbOrTx,
  seriesId: string,
  workspaceId: string,
  members: SeriesTrashMember[],
): Promise<Issue[]> {
  for (const member of members) {
    const membership = await db.seriesMembership.findUnique({
      where: { projectId: member.projectId },
      select: { seriesId: true, workspaceId: true, project: { select: { workspaceId: true } } },
    });
    if (!membership || membership.seriesId !== seriesId || membership.workspaceId !== workspaceId) {
      return [
        errorIssue(
          "INVALID_REFERENCE",
          "A membership for this series is missing or no longer belongs to this workspace. Nothing was written.",
        ),
      ];
    }
    if (membership.project.workspaceId !== workspaceId) {
      return [
        errorIssue(
          "SCOPE_VIOLATION",
          "A member book is no longer in this workspace. Nothing was written.",
        ),
      ];
    }
  }
  return [];
}

async function liveMembership(db: DbOrTx, workspaceId: string): Promise<Map<string, string>> {
  const rows = await db.seriesMembership.findMany({
    where: { workspaceId, series: { trashedAt: null } },
    select: { projectId: true, seriesId: true },
  });
  return new Map(rows.map((row) => [row.projectId, row.seriesId]));
}

async function availabilityChanges(
  db: DbOrTx,
  workspaceId: string,
  before: Map<string, string>,
  after: Map<string, string>,
  members: SeriesTrashMember[],
  operation: SeriesTrashOperation,
): Promise<SeriesTrashAvailabilityChange[]> {
  const memberIds = new Set(members.map((member) => member.projectId));
  const projects = await db.project.findMany({
    where: { workspaceId, trashedAt: null },
    select: { id: true, title: true },
  });
  const titles = new Map(projects.map((project) => [project.id, project.title]));
  const records = await db.record.findMany({
    where: { project: { workspaceId }, trashedAt: null, worldScope: "series" },
    select: { id: true, title: true, projectId: true, type: true },
    orderBy: [{ title: "asc" }, { id: "asc" }],
  });

  const changes: SeriesTrashAvailabilityChange[] = [];
  for (const record of records) {
    if (!isWorldType(record.type)) continue;
    for (const viewer of projects) {
      const was = canView(before, viewer.id, record.projectId);
      const now = canView(after, viewer.id, record.projectId);
      const lost = operation === "trash" && was && !now;
      const gained = operation === "restore" && !was && now;
      if ((lost || gained) && (memberIds.has(record.projectId) || memberIds.has(viewer.id))) {
        changes.push({
          recordId: record.id,
          title: record.title,
          homeProjectId: record.projectId,
          homeTitle: titles.get(record.projectId) ?? record.projectId,
          viewingProjectId: viewer.id,
          viewingTitle: viewer.title,
        });
      }
    }
  }
  return changes;
}

function canView(membership: Map<string, string>, viewingProjectId: string, homeProjectId: string): boolean {
  if (viewingProjectId === homeProjectId) return true;
  const viewingSeries = membership.get(viewingProjectId);
  const homeSeries = membership.get(homeProjectId);
  return Boolean(viewingSeries && homeSeries && viewingSeries === homeSeries);
}

function rejected(issues: Issue[]): { status: "rejected"; issues: Issue[] } {
  return { status: "rejected", issues };
}
