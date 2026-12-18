import { newId } from "@/domain/ids";
import type { Db } from "../db";

/**
 * Internal writer for Series and SeriesMembership.
 *
 * listSeriesBookProjects remains the sibling resolver. This module does not
 * read or write seriesName, bookName, worldScope, records,
 * or revisions. Routes, assistant tools, the MCP adapter, import, change packages,
 * and assignmentService must not call it. The public WP7a writer is
 * seriesLifecycleService. Mapping confirmation remains the legacy mapping writer.
 *
 * Integrity:
 * - The service copies workspaceId from the series and refuses a project from
 *   another workspace before insert.
 * - The database repeats that rule with composite foreign keys on
 *   (id, workspaceId), and refuses a second membership for the same project.
 * - A non-null seriesPosition already used in that series is refused here and
 *   again by the unique index. Null positions are not positions.
 * - Deletes are not offered. The foreign keys are ON DELETE RESTRICT.
 */

export class SeriesIdentityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SeriesIdentityError";
  }
}

export async function createSeries(
  db: Db,
  input: { workspaceId: string; name: string; id?: string },
) {
  const name = input.name.trim();
  if (!name) throw new SeriesIdentityError("Series name is required");
  return db.$transaction(async (tx) => {
    const workspace = await tx.workspace.findUnique({ where: { id: input.workspaceId } });
    if (!workspace) throw new SeriesIdentityError("Workspace not found");
    return tx.series.create({
      data: {
        id: input.id ?? newId("ser"),
        workspaceId: workspace.id,
        name,
      },
    });
  });
}

export async function createSeriesMembership(
  db: Db,
  input: { seriesId: string; projectId: string; seriesPosition?: number | null },
) {
  const seriesPosition = input.seriesPosition ?? null;
  if (seriesPosition !== null && !Number.isInteger(seriesPosition)) {
    throw new SeriesIdentityError("Series position must be a whole number or empty");
  }
  return db.$transaction(async (tx) => {
    const series = await tx.series.findUnique({ where: { id: input.seriesId } });
    if (!series) throw new SeriesIdentityError("Series not found");
    const project = await tx.project.findUnique({ where: { id: input.projectId } });
    if (!project) throw new SeriesIdentityError("Project not found");
    if (project.workspaceId !== series.workspaceId) {
      throw new SeriesIdentityError("A project cannot join a series in another workspace");
    }
    const existing = await tx.seriesMembership.findUnique({ where: { projectId: project.id } });
    if (existing) throw new SeriesIdentityError("A project can belong to only one series");
    if (seriesPosition !== null) {
      const duplicate = await tx.seriesMembership.findFirst({
        where: { seriesId: series.id, seriesPosition },
      });
      if (duplicate) throw new SeriesIdentityError("That series position is already used");
    }
    return tx.seriesMembership.create({
      data: {
        projectId: project.id,
        seriesId: series.id,
        workspaceId: series.workspaceId,
        seriesPosition,
      },
    });
  });
}
