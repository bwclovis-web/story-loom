import { describe, expect, it } from "vitest";
import { createProject, createWorkspace } from "@/server/services/projectService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import {
  readLibrarySeries,
  readProjectSeriesContext,
  readSeriesWorkspace,
} from "@/server/services/seriesWorkspaceService";
import { createTestDb } from "../helpers";

async function seed() {
  const t = await createTestDb();
  const workspace = await createWorkspace(t.db, { id: "wsp_space", name: "Space Press" });
  const other = await createWorkspace(t.db, { id: "wsp_foreign", name: "Foreign Press" });
  const series = await createSeries(t.db, { id: "ser_space", workspaceId: workspace.id, name: "Lantern Cycle" });
  const empty = await createSeries(t.db, { id: "ser_empty", workspaceId: workspace.id, name: "Empty Cycle" });
  const foreign = await createSeries(t.db, { id: "ser_foreign", workspaceId: other.id, name: "Lantern Cycle" });
  const first = await createProject(t.db, { id: "prj_space_a", workspaceId: workspace.id, title: "Alpha Book" });
  const second = await createProject(t.db, { id: "prj_space_b", workspaceId: workspace.id, title: "Beta Book" });
  const standalone = await createProject(t.db, { id: "prj_space_s", workspaceId: workspace.id, title: "Solo Book" });
  const trashed = await createProject(t.db, { id: "prj_space_t", workspaceId: workspace.id, title: "Trashed Book" });
  await t.db.project.update({
    where: { id: first.id },
    data: { bookName: "Book 1", seriesName: "Lantern Cycle" },
  });
  await t.db.project.update({
    where: { id: standalone.id },
    data: { seriesName: "Leftover Name" },
  });
  await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id, seriesPosition: 2 });
  await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: null });
  await createSeriesMembership(t.db, { seriesId: series.id, projectId: trashed.id, seriesPosition: 1 });
  await t.db.project.update({ where: { id: trashed.id }, data: { trashedAt: new Date() } });
  return { t, workspace, other, series, empty, foreign, first, second, standalone, trashed };
}

describe("series workspace reads", () => {
  it("groups confirmed membership, keeps standalone books, and lists an empty series", async () => {
    const { t, workspace, series, empty, first, second, standalone, trashed } = await seed();
    try {
      const listed = await readLibrarySeries(t.db);
      expect(listed.status).toBe("ready");
      if (listed.status !== "ready") return;
      const group = listed.workspaces.find((row) => row.workspaceId === workspace.id);
      expect(group?.series.map((row) => row.id)).toEqual([empty.id, series.id]);
      expect(group?.series.find((row) => row.id === empty.id)?.members).toEqual([]);
      expect(group?.series.find((row) => row.id === series.id)?.members.map((row) => row.id)).toEqual([
        first.id,
        second.id,
      ]);
      expect(group?.standaloneIds).toEqual([standalone.id]);
      expect(group?.series.some((row) => row.members.some((member) => member.id === trashed.id))).toBe(false);

      const member = await readProjectSeriesContext(t.db, {
        ...(await t.db.project.findUniqueOrThrow({ where: { id: first.id }, include: { workspace: true } })),
      });
      expect(member).toMatchObject({
        member: true,
        eyebrow: "Lantern Cycle",
        seriesHref: `/workspaces/${workspace.id}/series/${series.id}`,
        seriesPosition: 2,
      });
      const alone = await readProjectSeriesContext(t.db, {
        ...(await t.db.project.findUniqueOrThrow({ where: { id: standalone.id }, include: { workspace: true } })),
      });
      expect(alone).toMatchObject({
        member: false,
        eyebrow: "Space Press",
        seriesHref: null,
      });
    } finally {
      await t.cleanup();
    }
  });

  it("refuses a foreign or trashed series and does not write positions", async () => {
    const { t, workspace, other, series, foreign, first } = await seed();
    try {
      await expect(readSeriesWorkspace(t.db, other.id, series.id)).rejects.toThrow(/not found/i);
      await expect(readSeriesWorkspace(t.db, workspace.id, foreign.id)).rejects.toThrow(/not found/i);
      await t.db.series.update({ where: { id: series.id }, data: { trashedAt: new Date() } });
      await expect(readSeriesWorkspace(t.db, workspace.id, series.id)).rejects.toThrow(/not found/i);

      const before = await t.db.seriesMembership.findMany({ orderBy: { projectId: "asc" } });
      const listed = await readLibrarySeries(t.db);
      expect(listed.status).toBe("ready");
      const after = await t.db.seriesMembership.findMany({ orderBy: { projectId: "asc" } });
      expect(after.map((row) => [row.projectId, row.seriesPosition])).toEqual(
        before.map((row) => [row.projectId, row.seriesPosition]),
      );
      expect((await t.db.project.findUniqueOrThrow({ where: { id: first.id } })).bookName).toBe("Book 1");
    } finally {
      await t.cleanup();
    }
  });
});
