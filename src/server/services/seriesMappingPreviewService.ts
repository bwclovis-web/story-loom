import { Prisma } from "@/generated/prisma/client";
import {
  buildLegacySeriesMappingPreview,
  type LegacyMappingProjectInput,
  type LegacySeriesMappingPreview,
} from "@/domain/seriesMappingPreview";
import type { Db } from "../db";
import { NotFoundError } from "./errors";

/**
 * Reads one workspace's legacy series labels and returns a mapping preview.
 * SQL touches Workspace and Project only, so a database that has not received
 * the Series identity migration can still be previewed. It selects legacy
 * project columns and has no insert, update, or delete.
 */

export interface LegacySeriesMappingRead extends LegacySeriesMappingPreview {
  workspaceName: string;
  workspaceTrashedAt: string | null;
}

interface WorkspaceRow {
  id: string;
  name: string;
  trashedAt: unknown;
}

interface ProjectRow {
  id: string;
  workspaceId: string;
  title: string;
  seriesName: string | null;
  bookName: string | null;
  assignmentRevision: unknown;
  trashedAt: unknown;
}

export async function readLegacySeriesMappingPreview(db: Db, workspaceId: string): Promise<LegacySeriesMappingRead> {
  if (!workspaceId) throw new NotFoundError("Workspace not found");

  const [workspaces, projects] = await Promise.all([
    db.$queryRaw<WorkspaceRow[]>(
      Prisma.sql`SELECT "id", "name", "trashedAt" FROM "Workspace" WHERE "id" = ${workspaceId}`,
    ),
    db.$queryRaw<ProjectRow[]>(
      Prisma.sql`SELECT "id", "workspaceId", "title", "seriesName", "bookName", "assignmentRevision", "trashedAt" FROM "Project" WHERE "workspaceId" = ${workspaceId}`,
    ),
  ]);

  const workspace = workspaces[0];
  if (!workspace) throw new NotFoundError(`Workspace ${workspaceId} not found`);

  const preview = buildLegacySeriesMappingPreview({
    workspaceId: workspace.id,
    projects: projects.map(toInput),
  });

  return {
    ...preview,
    workspaceName: workspace.name,
    workspaceTrashedAt: isoTimestamp(workspace.trashedAt),
  };
}

function toInput(row: ProjectRow): LegacyMappingProjectInput {
  const assignmentRevision = integerOf(row.assignmentRevision);
  if (assignmentRevision == null) throw new Error("Project assignmentRevision is not an integer");
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    title: row.title,
    seriesName: row.seriesName,
    bookName: row.bookName,
    assignmentRevision,
    trashedAt: isoTimestamp(row.trashedAt),
  };
}

function integerOf(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value)) return value;
  if (typeof value === "bigint" && value <= BigInt(Number.MAX_SAFE_INTEGER) && value >= BigInt(Number.MIN_SAFE_INTEGER)) {
    const n = Number(value);
    return Number.isInteger(n) ? n : null;
  }
  if (typeof value === "string" && /^-?\d+$/.test(value)) {
    const n = Number(value);
    return Number.isSafeInteger(n) ? n : null;
  }
  return null;
}

function isoTimestamp(value: unknown): string | null {
  if (value == null) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString();
  if (typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  if (typeof value === "string" && value.trim()) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toISOString();
  }
  return null;
}
