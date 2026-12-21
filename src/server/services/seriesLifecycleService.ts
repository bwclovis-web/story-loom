import { errorIssue, type Issue } from "@/domain/issues";
import { newId } from "@/domain/ids";
import {
  SERIES_LIFECYCLE_PREVIEW_KIND,
  requiredSeriesName,
  seriesLifecycleToken,
  type SeriesLifecycleAvailabilityChange,
  type SeriesLifecycleOperation,
  type SeriesLifecyclePreview,
} from "@/domain/seriesLifecycle";
import { isWorldType } from "@/ui/world";
import type { Db, DbOrTx, Tx } from "../db";
import { writeAudit } from "./auditService";
import { createWorkspaceBackup } from "./backupService";
import { MutationRejectedError, NotFoundError } from "./errors";
import { seriesSchemaStatus } from "./seriesMappingApplyService";
import { LIVE_PROJECT } from "./trashFilters";

/**
 * Public WP7a Series lifecycle writer.
 *
 * Creates an empty Series, renames a live Series, joins a standalone book,
 * or converts a standalone book into a new Series. New memberships start
 * unpositioned. The writer does not change seriesName, bookName, worldScope,
 * relation scope, template scope, records, revisions, or series positions.
 * Mapping confirmation remains the legacy mapping writer. seriesOrderService
 * remains the position writer. Routes call this module, not the internal
 * identity writer.
 */

export const SERIES_CREATE_AUDIT = "series.create";
export const SERIES_RENAME_AUDIT = "series.rename";
export const SERIES_JOIN_AUDIT = "series.membership.join";
export const SERIES_CONVERT_AUDIT = "series.membership.convert";
export const SERIES_BOOK_CREATE_AUDIT = "series.membership.create_book";

export type SeriesLifecyclePreviewResult =
  | { status: "ready"; preview: SeriesLifecyclePreview }
  | { status: "schema"; message: string }
  | { status: "rejected"; issues: Issue[] };

export type SeriesLifecycleApplyResult =
  | {
      status: "applied";
      operation: SeriesLifecycleOperation;
      seriesId: string;
      seriesName: string;
      projectId: string | null;
    }
  | { status: "rejected"; issues: Issue[] };

export interface SeriesLifecycleApplyInput {
  operation: SeriesLifecycleOperation;
  workspaceId: string;
  seriesId?: string | null;
  projectId?: string | null;
  name?: string | null;
  previewToken: string;
  confirmed: boolean;
  actor?: string;
}

interface MembershipMap {
  get(projectId: string): string | undefined;
}

export async function previewCreateSeries(
  db: Db,
  input: { workspaceId: string; name: string },
): Promise<SeriesLifecyclePreviewResult> {
  return previewOperation(db, { operation: "create", workspaceId: input.workspaceId, name: input.name });
}

export async function previewRenameSeries(
  db: Db,
  input: { workspaceId: string; seriesId: string; name: string },
): Promise<SeriesLifecyclePreviewResult> {
  return previewOperation(db, {
    operation: "rename",
    workspaceId: input.workspaceId,
    seriesId: input.seriesId,
    name: input.name,
  });
}

export async function previewJoinSeries(
  db: Db,
  input: { workspaceId: string; seriesId: string; projectId: string },
): Promise<SeriesLifecyclePreviewResult> {
  return previewOperation(db, {
    operation: "join",
    workspaceId: input.workspaceId,
    seriesId: input.seriesId,
    projectId: input.projectId,
  });
}

export async function previewConvertSeries(
  db: Db,
  input: { workspaceId: string; projectId: string; name: string },
): Promise<SeriesLifecyclePreviewResult> {
  return previewOperation(db, {
    operation: "convert",
    workspaceId: input.workspaceId,
    projectId: input.projectId,
    name: input.name,
  });
}

export async function applySeriesLifecycle(db: Db, input: SeriesLifecycleApplyInput): Promise<SeriesLifecycleApplyResult> {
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
          previewed.status === "rejected"
            ? previewed.issues
            : [errorIssue("SERIES_SCHEMA_REQUIRED", previewed.message)],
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

export async function listStandaloneBooks(
  db: Db,
  workspaceId: string,
): Promise<Array<{ id: string; title: string }>> {
  const schema = await seriesSchemaStatus(db);
  if (schema.status !== "ready") return [];
  const workspace = await db.workspace.findFirst({ where: { id: workspaceId, trashedAt: null } });
  if (!workspace) throw new NotFoundError(`Workspace ${workspaceId} not found`);
  const projects = await db.project.findMany({
    where: { workspaceId, ...LIVE_PROJECT },
    orderBy: [{ title: "asc" }, { id: "asc" }],
    select: { id: true, title: true, seriesMembership: { select: { projectId: true } } },
  });
  return projects.filter((project) => !project.seriesMembership).map((project) => ({ id: project.id, title: project.title }));
}

async function previewOperation(
  db: Db,
  input: {
    operation: SeriesLifecycleOperation;
    workspaceId: string;
    seriesId?: string | null;
    projectId?: string | null;
    name?: string | null;
  },
): Promise<SeriesLifecyclePreviewResult> {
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
  input: {
    operation: SeriesLifecycleOperation;
    workspaceId: string;
    seriesId?: string | null;
    projectId?: string | null;
    name?: string | null;
  },
): Promise<SeriesLifecyclePreviewResult> {
  const workspace = await db.workspace.findUnique({ where: { id: input.workspaceId } });
  if (!workspace) throw new NotFoundError(`Workspace ${input.workspaceId} not found`);
  if (workspace.trashedAt) {
    return rejected([errorIssue("IN_TRASH", "This workspace is in the Trash. Nothing was written.")]);
  }

  const proposedName = input.operation === "join" ? null : requiredSeriesName(input.name ?? "");
  if (input.operation !== "join" && !proposedName) {
    return rejected([errorIssue("INVALID_CHANGE", "A series name is required.")]);
  }

  let seriesId: string | null = input.seriesId ?? null;
  let seriesName: string | null = null;
  let projectId: string | null = input.projectId ?? null;
  let projectTitle: string | null = null;
  let storedSeriesName: string | null = null;
  let storedBookName: string | null = null;
  let assignmentRevision: number | null = null;
  let members: Array<{ projectId: string; seriesPosition: number | null }> = [];

  if (input.operation === "create" || input.operation === "rename" || input.operation === "convert") {
    const duplicate = await db.series.findFirst({
      where: {
        workspaceId: workspace.id,
        name: proposedName!,
        ...(input.operation === "rename" && seriesId ? { id: { not: seriesId } } : {}),
      },
    });
    if (duplicate) {
      return rejected([
        errorIssue("DUPLICATE_TARGET", "Another series in this workspace already uses that exact name. Nothing was written."),
      ]);
    }
  }

  if (input.operation === "rename" || input.operation === "join") {
    if (!seriesId) return rejected([errorIssue("INVALID_CHANGE", "A series id is required.")]);
    const series = await db.series.findUnique({ where: { id: seriesId } });
    if (!series || series.workspaceId !== workspace.id) {
      throw new NotFoundError(`Series ${seriesId} not found`);
    }
    if (series.trashedAt) {
      return rejected([errorIssue("IN_TRASH", "This series is in the Trash. Nothing was written.")]);
    }
    seriesName = series.name;
    if (input.operation === "rename" && series.name === proposedName) {
      return rejected([errorIssue("NO_EFFECTIVE_CHANGE", "That is already the series name. Nothing was written.")]);
    }
    const memberships = await db.seriesMembership.findMany({
      where: { seriesId: series.id },
      select: { projectId: true, seriesPosition: true },
      orderBy: { projectId: "asc" },
    });
    members = memberships.map((row) => ({ projectId: row.projectId, seriesPosition: row.seriesPosition }));
  }

  if (input.operation === "join" || input.operation === "convert") {
    if (!projectId) return rejected([errorIssue("INVALID_CHANGE", "A project id is required.")]);
    const project = await db.project.findUnique({
      where: { id: projectId },
      include: { seriesMembership: true },
    });
    if (!project || project.workspaceId !== workspace.id) {
      return rejected([
        errorIssue("SCOPE_VIOLATION", "That book is not in this workspace. Nothing was written."),
      ]);
    }
    if (project.trashedAt) {
      return rejected([errorIssue("IN_TRASH", "That book is in the Trash. Nothing was written.")]);
    }
    if (project.seriesMembership) {
      return rejected([
        errorIssue("DUPLICATE_TARGET", "That book already belongs to a series. Nothing was written."),
      ]);
    }
    projectTitle = project.title;
    storedSeriesName = project.seriesName;
    storedBookName = project.bookName;
    assignmentRevision = project.assignmentRevision;
  }

  const membership = await currentMembership(db, workspace.id);
  const proposedMembership = new Map(membership);
  if ((input.operation === "join" || input.operation === "convert") && projectId) {
    proposedMembership.set(projectId, seriesId ?? "proposed-series");
  }

  const beforeFailures = await consistencyFailures(db, workspace.id, membership);
  const afterFailures = await consistencyFailures(db, workspace.id, proposedMembership);
  const createdFailures = afterFailures.filter((failure) => !beforeFailures.includes(failure));
  if (createdFailures.length > 0) {
    return rejected([
      errorIssue(
        "INVALID_REFERENCE",
        "This change would leave a portable backup unrestorable. Nothing was written.",
      ),
    ]);
  }

  const newlyAvailable =
    input.operation === "join" || input.operation === "convert"
      ? await availabilityChanges(db, workspace.id, membership, proposedMembership, projectId!)
      : [];

  const unsigned: Omit<SeriesLifecyclePreview, "previewToken"> = {
    kind: SERIES_LIFECYCLE_PREVIEW_KIND,
    operation: input.operation,
    workspaceId: workspace.id,
    workspaceName: workspace.name,
    seriesId,
    seriesName,
    proposedName,
    projectId,
    projectTitle,
    seriesPosition: null,
    storedSeriesName,
    storedBookName,
    assignmentRevision,
    members,
    storedWorldScopesUnchanged: true,
    newlyAvailable,
  };

  return {
    status: "ready",
    preview: { ...unsigned, previewToken: seriesLifecycleToken(unsigned) },
  };
}

async function applyPreview(tx: Tx, preview: SeriesLifecyclePreview, actor: string): Promise<SeriesLifecycleApplyResult> {
  const beforeFailures = await consistencyFailures(tx, preview.workspaceId, await currentMembership(tx, preview.workspaceId));
  let seriesId = preview.seriesId;
  let seriesName = preview.proposedName ?? preview.seriesName ?? "";

  if (preview.operation === "create" || preview.operation === "convert") {
    const created = await tx.series.create({
      data: {
        id: newId("ser"),
        workspaceId: preview.workspaceId,
        name: preview.proposedName!,
      },
    });
    seriesId = created.id;
    seriesName = created.name;
  }

  if (preview.operation === "rename") {
    const updated = await tx.series.update({
      where: { id: preview.seriesId! },
      data: { name: preview.proposedName! },
    });
    seriesId = updated.id;
    seriesName = updated.name;
  }

  if (preview.operation === "join" || preview.operation === "convert") {
    await tx.seriesMembership.create({
      data: {
        projectId: preview.projectId!,
        seriesId: seriesId!,
        workspaceId: preview.workspaceId,
        seriesPosition: null,
      },
    });
  }

  const afterMembership = await currentMembership(tx, preview.workspaceId);
  const afterFailures = await consistencyFailures(tx, preview.workspaceId, afterMembership);
  if (afterFailures.some((failure) => !beforeFailures.includes(failure))) {
    throw new MutationRejectedError([
      errorIssue("INVALID_REFERENCE", "This change would leave a portable backup unrestorable. Nothing was written."),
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

  await writeLifecycleAudit(tx, preview, seriesId!, seriesName, actor);

  return {
    status: "applied",
    operation: preview.operation,
    seriesId: seriesId!,
    seriesName,
    projectId: preview.projectId,
  };
}

async function writeLifecycleAudit(
  tx: Tx,
  preview: SeriesLifecyclePreview,
  seriesId: string,
  seriesName: string,
  actor: string,
) {
  const liveProjects = await tx.project.findMany({
    where: { workspaceId: preview.workspaceId, trashedAt: null },
    select: { id: true },
    orderBy: { id: "asc" },
  });
  const details = {
    workspaceId: preview.workspaceId,
    seriesId,
    seriesName,
    projectId: preview.projectId,
    seriesPosition: null,
    previewToken: preview.previewToken,
    storedSeriesName: preview.storedSeriesName,
  };

  if (preview.operation === "join" || preview.operation === "convert") {
    await writeAudit(tx, {
      projectId: preview.projectId!,
      action: preview.operation === "join" ? SERIES_JOIN_AUDIT : SERIES_CONVERT_AUDIT,
      actor,
      summary: preview.operation === "join" ? "Joined a series" : "Converted a standalone book to a series",
      details,
    });
    return;
  }

  const action = preview.operation === "create" ? SERIES_CREATE_AUDIT : SERIES_RENAME_AUDIT;
  const summary =
    preview.operation === "create" ? `Created series "${seriesName}"` : `Renamed series to "${seriesName}"`;
  for (const project of liveProjects) {
    await writeAudit(tx, {
      projectId: project.id,
      action,
      actor,
      summary,
      details,
    });
  }
}

async function currentMembership(db: DbOrTx, workspaceId: string): Promise<Map<string, string>> {
  const rows = await db.seriesMembership.findMany({
    where: { workspaceId },
    select: { projectId: true, seriesId: true },
  });
  return new Map(rows.map((row) => [row.projectId, row.seriesId]));
}

async function availabilityChanges(
  db: DbOrTx,
  workspaceId: string,
  before: MembershipMap,
  after: MembershipMap,
  joiningProjectId: string,
): Promise<SeriesLifecycleAvailabilityChange[]> {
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

  const changes: SeriesLifecycleAvailabilityChange[] = [];
  for (const record of records) {
    if (!isWorldType(record.type)) continue;
    for (const viewer of projects) {
      const was = canView(before, viewer.id, record.projectId);
      const now = canView(after, viewer.id, record.projectId);
      if (!was && now) {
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
  return changes.filter(
    (change) => change.homeProjectId === joiningProjectId || change.viewingProjectId === joiningProjectId,
  );
}

function canView(membership: MembershipMap, viewingProjectId: string, homeProjectId: string): boolean {
  if (viewingProjectId === homeProjectId) return true;
  const viewingSeries = membership.get(viewingProjectId);
  const homeSeries = membership.get(homeProjectId);
  return Boolean(viewingSeries && homeSeries && viewingSeries === homeSeries);
}

async function consistencyFailures(db: DbOrTx, workspaceId: string, membership: MembershipMap): Promise<string[]> {
  const records = await db.record.findMany({
    where: { project: { workspaceId } },
    select: { id: true, projectId: true, worldScope: true },
  });
  const recordHome = new Map(records.map((record) => [record.id, record.projectId]));
  const recordScope = new Map(records.map((record) => [record.id, record.worldScope]));
  const failures: string[] = [];

  const compatible = (owningProjectId: string, recordId: string | null | undefined) => {
    if (!recordId) return false;
    const home = recordHome.get(recordId);
    if (!home) return false;
    if (home === owningProjectId) return true;
    if (recordScope.get(recordId) !== "series") return false;
    const series = membership.get(owningProjectId);
    const homeSeries = membership.get(home);
    return Boolean(series && homeSeries && series === homeSeries);
  };

  const cards = await db.boardCard.findMany({
    where: { project: { workspaceId } },
    select: { id: true, projectId: true, recordId: true, imageId: true },
  });
  const images = await db.recordImage.findMany({
    where: { project: { workspaceId } },
    select: { id: true, recordId: true },
  });
  const imageRecord = new Map(images.map((image) => [image.id, image.recordId]));
  for (const card of cards) {
    if (card.recordId && !compatible(card.projectId, card.recordId)) failures.push(`card:${card.id}:${card.recordId}`);
    if (card.imageId) {
      const host = imageRecord.get(card.imageId);
      if (host && !compatible(card.projectId, host) && recordHome.get(host) !== card.projectId) {
        failures.push(`card-image:${card.id}:${host}`);
      }
    }
  }

  const pins = await db.worldMapPin.findMany({
    where: { project: { workspaceId } },
    select: { id: true, projectId: true, recordId: true },
  });
  for (const pin of pins) {
    if (pin.recordId && !compatible(pin.projectId, pin.recordId)) failures.push(`pin:${pin.id}:${pin.recordId}`);
  }

  const maps = await db.worldMap.findMany({
    where: { project: { workspaceId } },
    select: { id: true, projectId: true, imageId: true },
  });
  for (const map of maps) {
    const host = imageRecord.get(map.imageId);
    if (host && recordHome.get(host) !== map.projectId && !compatible(map.projectId, host)) {
      failures.push(`map:${map.id}:${host}`);
    }
  }

  const placeRelations = await db.placeRelation.findMany({
    where: { project: { workspaceId }, scope: "series" },
    select: { id: true, projectId: true, fromRecordId: true, toRecordId: true },
  });
  for (const relation of placeRelations) {
    for (const end of [relation.fromRecordId, relation.toRecordId]) {
      if (!compatible(relation.projectId, end)) failures.push(`place:${relation.id}:${end}`);
    }
  }

  const recordRelations = await db.recordRelation.findMany({
    where: { project: { workspaceId }, scope: "series" },
    select: { id: true, projectId: true, fromRecordId: true, toRecordId: true },
  });
  for (const relation of recordRelations) {
    for (const end of [relation.fromRecordId, relation.toRecordId]) {
      if (!compatible(relation.projectId, end)) failures.push(`record:${relation.id}:${end}`);
    }
  }

  return failures.sort();
}

function rejected(issues: Issue[]): { status: "rejected"; issues: Issue[] } {
  return { status: "rejected", issues };
}

/**
 * Confirmed membership for a newly created series book.
 * Routes must use this lifecycle writer. Position stays unset.
 * Does not change seriesName, bookName, scopes, records, or existing members.
 */
export async function writeConfirmedSeriesBookMembershipInTx(
  tx: Tx,
  input: {
    workspaceId: string;
    seriesId: string;
    projectId: string;
    requestId: string;
    previewToken: string;
    start: string;
    actor?: string;
  },
): Promise<void> {
  const beforeMembership = await currentMembership(tx, input.workspaceId);
  const beforeFailures = await consistencyFailures(tx, input.workspaceId, beforeMembership);
  await tx.seriesMembership.create({
    data: {
      projectId: input.projectId,
      seriesId: input.seriesId,
      workspaceId: input.workspaceId,
      seriesPosition: null,
    },
  });
  const afterMembership = await currentMembership(tx, input.workspaceId);
  const afterFailures = await consistencyFailures(tx, input.workspaceId, afterMembership);
  if (afterFailures.some((failure) => !beforeFailures.includes(failure))) {
    throw new MutationRejectedError([
      errorIssue("INVALID_REFERENCE", "This change would leave a portable backup unrestorable. Nothing was written."),
    ]);
  }
  await writeAudit(tx, {
    projectId: input.projectId,
    action: SERIES_BOOK_CREATE_AUDIT,
    actor: input.actor ?? "author",
    summary: "Created a book in a series",
    details: {
      workspaceId: input.workspaceId,
      seriesId: input.seriesId,
      projectId: input.projectId,
      seriesPosition: null,
      previewToken: input.previewToken,
      requestId: input.requestId,
      start: input.start,
    },
  });
}

export async function portableMembershipWouldBreak(
  db: DbOrTx,
  workspaceId: string,
  proposedProjectId: string,
  proposedSeriesId: string,
): Promise<boolean> {
  const membership = await currentMembership(db, workspaceId);
  const beforeFailures = await consistencyFailures(db, workspaceId, membership);
  const proposed = new Map(membership);
  proposed.set(proposedProjectId, proposedSeriesId);
  const afterFailures = await consistencyFailures(db, workspaceId, proposed);
  return afterFailures.some((failure) => !beforeFailures.includes(failure));
}

export async function newlyAvailableForProposedSeriesBook(
  db: DbOrTx,
  input: { workspaceId: string; seriesId: string; proposedTitle: string },
): Promise<SeriesLifecycleAvailabilityChange[]> {
  const membership = await currentMembership(db, input.workspaceId);
  const projects = await db.project.findMany({
    where: { workspaceId: input.workspaceId, trashedAt: null },
    select: { id: true, title: true },
  });
  const titles = new Map(projects.map((project) => [project.id, project.title]));
  const records = await db.record.findMany({
    where: { project: { workspaceId: input.workspaceId }, trashedAt: null, worldScope: "series" },
    select: { id: true, title: true, projectId: true, type: true },
    orderBy: [{ title: "asc" }, { id: "asc" }],
  });
  const proposedId = "proposed-series-book";
  const changes: SeriesLifecycleAvailabilityChange[] = [];
  for (const record of records) {
    if (!isWorldType(record.type)) continue;
    if (membership.get(record.projectId) !== input.seriesId) continue;
    changes.push({
      recordId: record.id,
      title: record.title,
      homeProjectId: record.projectId,
      homeTitle: titles.get(record.projectId) ?? record.projectId,
      viewingProjectId: proposedId,
      viewingTitle: input.proposedTitle,
    });
  }
  return changes;
}

export async function refuseIfWorkspaceBackupUnrestorable(tx: Tx, workspaceId: string): Promise<void> {
  try {
    await createWorkspaceBackup(tx, workspaceId);
  } catch (error) {
    throw new MutationRejectedError([
      errorIssue(
        "BACKUP_INTEGRITY",
        error instanceof Error ? error.message : "The workspace backup could not be created. Nothing was written.",
      ),
    ]);
  }
}
