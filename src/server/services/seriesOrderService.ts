import { errorIssue, type Issue } from "@/domain/issues";
import {
  classifySeriesPosition,
  compareSeriesOrderFallback,
  isValidSeriesPosition,
  nextEndPosition,
  type SeriesOrderOperation,
  type SeriesPositionKind,
} from "@/domain/seriesOrder";
import type { Db, Tx } from "../db";
import { writeAudit } from "./auditService";
import { MutationRejectedError, NotFoundError } from "./errors";
import { seriesSchemaStatus } from "./seriesMappingApplyService";
import { LIVE_PROJECT } from "./trashFilters";

/**
 * Author-controlled series position writer.
 *
 * Updates SeriesMembership.seriesPosition only. Mapping confirmation remains
 * the only membership-creating write. This module does not change seriesName,
 * bookName, assignmentRevision, records, revisions, or chapter order.
 *
 * Move earlier and Move later park one row at null inside the same transaction,
 * then write the exchanged values. SQLite cannot swap two unique positions in
 * one UPDATE. A failure rolls the transaction back. The writer never parks a
 * row at 0 or a negative value.
 */

export const SERIES_ORDER_AUDIT = "series.membership.move";

export interface SeriesOrderMember {
  projectId: string;
  title: string;
  bookName: string | null;
  seriesPosition: number | null;
  kind: SeriesPositionKind;
  canMoveEarlier: boolean;
  canMoveLater: boolean;
}

export interface SeriesOrderView {
  workspaceId: string;
  workspaceName: string;
  seriesId: string;
  seriesName: string;
  members: SeriesOrderMember[];
  omittedMemberships: number;
}

export type SeriesOrderReadResult =
  | { status: "ready"; view: SeriesOrderView }
  | { status: "schema"; message: string };

export type ApplySeriesOrderResult =
  | {
      status: "applied";
      projectId: string;
      seriesPosition: number;
      neighborProjectId: string | null;
    }
  | { status: "rejected"; issues: Issue[] };

const OPERATIONS: ReadonlySet<string> = new Set(["place_at_end", "move_earlier", "move_later", "correct_legacy"]);

function rejected(issues: Issue[]): ApplySeriesOrderResult {
  return { status: "rejected", issues };
}

function positionsMatch(stored: number | null, expected: number | null): boolean {
  return stored === expected;
}

export async function readSeriesOrder(db: Db, workspaceId: string, seriesId: string): Promise<SeriesOrderReadResult> {
  const schema = await seriesSchemaStatus(db);
  if (schema.status !== "ready") return { status: "schema", message: schema.message };

  const workspace = await db.workspace.findFirst({ where: { id: workspaceId, trashedAt: null } });
  if (!workspace) throw new NotFoundError(`Workspace ${workspaceId} not found`);

  const series = await db.series.findFirst({
    where: { id: seriesId, workspaceId, trashedAt: null },
  });
  if (!series) throw new NotFoundError(`Series ${seriesId} not found`);

  const memberships = await db.seriesMembership.findMany({
    where: { seriesId: series.id, workspaceId },
    include: { project: { select: { id: true, title: true, bookName: true, trashedAt: true, workspaceId: true } } },
  });

  const live = memberships.filter(
    (row) => row.project && row.project.trashedAt == null && row.project.workspaceId === workspaceId,
  );
  const omittedMemberships = memberships.length - live.length;

  const validPositions = live
    .map((row) => row.seriesPosition)
    .filter(isValidSeriesPosition)
    .sort((a, b) => a - b);
  const firstValid = validPositions[0];
  const lastValid = validPositions[validPositions.length - 1];

  const members: SeriesOrderMember[] = live.map((row) => {
    const kind = classifySeriesPosition(row.seriesPosition);
    return {
      projectId: row.projectId,
      title: row.project.title,
      bookName: row.project.bookName,
      seriesPosition: row.seriesPosition,
      kind,
      canMoveEarlier: kind === "valid" && row.seriesPosition !== firstValid,
      canMoveLater: kind === "valid" && row.seriesPosition !== lastValid,
    };
  });

  members.sort((a, b) => {
    const rank = (kind: SeriesPositionKind) => (kind === "valid" ? 0 : kind === "unpositioned" ? 1 : 2);
    const group = rank(a.kind) - rank(b.kind);
    if (group !== 0) return group;
    if (a.kind === "valid" && b.kind === "valid") return (a.seriesPosition ?? 0) - (b.seriesPosition ?? 0);
    return compareSeriesOrderFallback(a, b);
  });

  return {
    status: "ready",
    view: {
      workspaceId: workspace.id,
      workspaceName: workspace.name,
      seriesId: series.id,
      seriesName: series.name,
      members,
      omittedMemberships,
    },
  };
}

export async function applySeriesOrder(
  db: Db,
  input: {
    workspaceId: string;
    seriesId: string;
    projectId: string;
    operation: string;
    expectedSeriesPosition: number | null;
    actor?: string;
  },
): Promise<ApplySeriesOrderResult> {
  if (!input.workspaceId || !input.seriesId || !input.projectId) {
    return rejected([errorIssue("INVALID_CHANGE", "Workspace, series, and project ids are required. Nothing was written.")]);
  }
  if (!OPERATIONS.has(input.operation)) {
    return rejected([errorIssue("INVALID_CHANGE", "That series order action is not available. Nothing was written.")]);
  }
  if (input.expectedSeriesPosition !== null && !Number.isInteger(input.expectedSeriesPosition)) {
    return rejected([errorIssue("INVALID_CHANGE", "The expected series position is not a whole number. Nothing was written.")]);
  }

  const schema = await seriesSchemaStatus(db);
  if (schema.status !== "ready") {
    return rejected([errorIssue("SERIES_SCHEMA_REQUIRED", schema.message)]);
  }

  try {
    return await db.$transaction((tx) => applyInTx(tx, { ...input, operation: input.operation as SeriesOrderOperation }));
  } catch (error) {
    if (error instanceof MutationRejectedError) return rejected(error.issues);
    if (isUniqueConflict(error)) {
      return rejected([
        errorIssue("DUPLICATE_TARGET", "That series position is already used. Nothing was written. Reload and try again."),
      ]);
    }
    throw error;
  }
}

async function applyInTx(
  tx: Tx,
  input: {
    workspaceId: string;
    seriesId: string;
    projectId: string;
    operation: SeriesOrderOperation;
    expectedSeriesPosition: number | null;
    actor?: string;
  },
): Promise<ApplySeriesOrderResult> {
  const workspace = await tx.workspace.findFirst({ where: { id: input.workspaceId, trashedAt: null } });
  if (!workspace) {
    throw new MutationRejectedError([
      errorIssue("SCOPE_VIOLATION", "That workspace is not available. Nothing was written."),
    ]);
  }

  const series = await tx.series.findFirst({
    where: { id: input.seriesId, workspaceId: input.workspaceId, trashedAt: null },
  });
  if (!series) {
    throw new MutationRejectedError([
      errorIssue("SCOPE_VIOLATION", "That series is not in this workspace. Nothing was written."),
    ]);
  }

  const project = await tx.project.findFirst({
    where: { id: input.projectId, workspaceId: input.workspaceId, ...LIVE_PROJECT },
  });
  if (!project) {
    throw new MutationRejectedError([
      errorIssue("IN_TRASH", "That book is not available in this workspace. Nothing was written."),
    ]);
  }

  const membership = await tx.seriesMembership.findUnique({ where: { projectId: project.id } });
  if (!membership || membership.seriesId !== series.id || membership.workspaceId !== input.workspaceId) {
    throw new MutationRejectedError([
      errorIssue("SCOPE_VIOLATION", "That book is not a member of this series. Nothing was written."),
    ]);
  }
  if (!positionsMatch(membership.seriesPosition, input.expectedSeriesPosition)) {
    throw new MutationRejectedError([
      errorIssue("STALE_PREVIEW", "This series order is out of date. Nothing was written. Reload and try again."),
    ]);
  }

  const liveMemberships = await tx.seriesMembership.findMany({
    where: {
      seriesId: series.id,
      workspaceId: input.workspaceId,
      project: { trashedAt: null, workspaceId: input.workspaceId },
    },
  });

  if (input.operation === "place_at_end" || input.operation === "correct_legacy") {
    return placeOrCorrect(tx, input, membership.seriesPosition, liveMemberships);
  }
  return swapNeighbor(tx, input, membership.seriesPosition, liveMemberships);
}

async function placeOrCorrect(
  tx: Tx,
  input: {
    workspaceId: string;
    seriesId: string;
    projectId: string;
    operation: SeriesOrderOperation;
    actor?: string;
  },
  stored: number | null,
  liveMemberships: Array<{ projectId: string; seriesPosition: number | null }>,
): Promise<ApplySeriesOrderResult> {
  const kind = classifySeriesPosition(stored);
  if (input.operation === "place_at_end" && kind !== "unpositioned") {
    throw new MutationRejectedError([
      errorIssue("INVALID_CHANGE", "Place at end is available only when series position is not set. Nothing was written."),
    ]);
  }
  if (input.operation === "correct_legacy" && kind !== "invalid") {
    throw new MutationRejectedError([
      errorIssue("INVALID_CHANGE", "Only an invalid legacy series position can be corrected. Nothing was written."),
    ]);
  }

  const next = nextEndPosition(liveMemberships.map((row) => row.seriesPosition));
  if (!isValidSeriesPosition(next)) {
    throw new MutationRejectedError([
      errorIssue("INVALID_CHANGE", "A new series position must be a whole number of 1 or greater. Nothing was written."),
    ]);
  }
  const duplicate = liveMemberships.find((row) => row.seriesPosition === next);
  if (duplicate) {
    throw new MutationRejectedError([
      errorIssue("DUPLICATE_TARGET", "That series position is already used. Nothing was written."),
    ]);
  }

  await tx.seriesMembership.update({
    where: { projectId: input.projectId },
    data: { seriesPosition: next },
  });
  await writeAudit(tx, {
    projectId: input.projectId,
    action: SERIES_ORDER_AUDIT,
    actor: input.actor ?? "author",
    summary: input.operation === "correct_legacy" ? "Corrected series position" : "Placed series position at end",
    details: {
      seriesId: input.seriesId,
      workspaceId: input.workspaceId,
      projectId: input.projectId,
      operation: input.operation,
      from: stored,
      to: next,
    },
  });
  return { status: "applied", projectId: input.projectId, seriesPosition: next, neighborProjectId: null };
}

async function swapNeighbor(
  tx: Tx,
  input: {
    workspaceId: string;
    seriesId: string;
    projectId: string;
    operation: SeriesOrderOperation;
    actor?: string;
  },
  stored: number | null,
  liveMemberships: Array<{ projectId: string; seriesPosition: number | null }>,
): Promise<ApplySeriesOrderResult> {
  if (!isValidSeriesPosition(stored)) {
    throw new MutationRejectedError([
      errorIssue("INVALID_CHANGE", "Move earlier and Move later are available only for a valid series position. Nothing was written."),
    ]);
  }

  const valid = liveMemberships
    .filter((row) => isValidSeriesPosition(row.seriesPosition))
    .sort((a, b) => (a.seriesPosition ?? 0) - (b.seriesPosition ?? 0));
  const index = valid.findIndex((row) => row.projectId === input.projectId);
  const neighborIndex = input.operation === "move_earlier" ? index - 1 : index + 1;
  const neighbor = index >= 0 ? valid[neighborIndex] : undefined;
  if (!neighbor || !isValidSeriesPosition(neighbor.seriesPosition)) {
    throw new MutationRejectedError([
      errorIssue("INVALID_CHANGE", "That book is already at the end of the series order. Nothing was written."),
    ]);
  }

  const movingPosition = stored;
  const neighborPosition = neighbor.seriesPosition;

  await tx.seriesMembership.update({
    where: { projectId: input.projectId },
    data: { seriesPosition: null },
  });
  await tx.seriesMembership.update({
    where: { projectId: neighbor.projectId },
    data: { seriesPosition: movingPosition },
  });
  await tx.seriesMembership.update({
    where: { projectId: input.projectId },
    data: { seriesPosition: neighborPosition },
  });

  const actor = input.actor ?? "author";
  await writeAudit(tx, {
    projectId: input.projectId,
    action: SERIES_ORDER_AUDIT,
    actor,
    summary: "Moved series position",
    details: {
      seriesId: input.seriesId,
      workspaceId: input.workspaceId,
      projectId: input.projectId,
      operation: input.operation,
      from: movingPosition,
      to: neighborPosition,
      neighborProjectId: neighbor.projectId,
    },
  });
  await writeAudit(tx, {
    projectId: neighbor.projectId,
    action: SERIES_ORDER_AUDIT,
    actor,
    summary: "Moved series position",
    details: {
      seriesId: input.seriesId,
      workspaceId: input.workspaceId,
      projectId: neighbor.projectId,
      operation: input.operation,
      from: neighborPosition,
      to: movingPosition,
      neighborProjectId: input.projectId,
    },
  });

  return {
    status: "applied",
    projectId: input.projectId,
    seriesPosition: neighborPosition,
    neighborProjectId: neighbor.projectId,
  };
}

function isUniqueConflict(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "code" in error && (error as { code?: string }).code === "P2002");
}
