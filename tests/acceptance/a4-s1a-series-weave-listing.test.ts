import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { applySeriesTrash, previewTrashSeries } from "@/server/services/seriesTrashService";
import { trashProject } from "@/server/services/trashService";
import {
  addWeaveBeat,
  addWeaveSetupPayoff,
  createWeaveGrid,
  listSeriesWeaveBeats,
} from "@/server/services/weaveService";
import { createTestDb } from "../helpers";

afterEach(() => {
  vi.unstubAllEnvs();
});

function enableReader() {
  vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
}

async function addBeat(
  db: Awaited<ReturnType<typeof createTestDb>>["db"],
  projectId: string,
  title: string,
) {
  const grid = await createWeaveGrid(db, projectId, { title: `${title} grid`, viewKind: "original" });
  const beat = await addWeaveBeat(db, projectId, grid.id, { title, x: 1, y: 1 });
  return { grid, beat };
}

describe("A4-S1a membership-aware sibling Weave listing", () => {
  it("lists confirmed member siblings and excludes workspace-only non-member books", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Listing Press" });
      const home = await createProject(t.db, { workspaceId: workspace.id, title: "Home Book" });
      const member = await createProject(t.db, { workspaceId: workspace.id, title: "Member Book" });
      const outsider = await createProject(t.db, { workspaceId: workspace.id, title: "Workspace Only" });
      await t.db.project.update({
        where: { id: home.id },
        data: { seriesName: "Leftover Harbor", bookName: "Home" },
      });
      await t.db.project.update({
        where: { id: member.id },
        data: { seriesName: "Different leftover", bookName: "Member" },
      });
      await t.db.project.update({
        where: { id: outsider.id },
        data: { seriesName: "Leftover Harbor", bookName: "Outsider" },
      });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Confirmed shelf" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: home.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: member.id, seriesPosition: 2 });

      const homeBeat = await addBeat(t.db, home.id, "Home beat");
      const memberBeat = await addBeat(t.db, member.id, "Member beat");
      const outsiderBeat = await addBeat(t.db, outsider.id, "Outsider beat");

      enableReader();
      expect((await listSeriesBookProjects(t.db, home.id)).map((book) => book.id).sort()).toEqual(
        [home.id, member.id].sort(),
      );
      const listed = await listSeriesWeaveBeats(t.db, home.id);
      expect(listed.map((beat) => beat.id).sort()).toEqual([homeBeat.beat.id, memberBeat.beat.id].sort());
      expect(listed.map((beat) => beat.projectId)).not.toContain(outsider.id);
      expect(listed.map((beat) => beat.id)).not.toContain(outsiderBeat.beat.id);
    } finally {
      await t.cleanup();
    }
  });

  it("lists only the standalone book's beats and does not treat leftover seriesName as membership", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Standalone Press" });
      const standalone = await createProject(t.db, { workspaceId: workspace.id, title: "Standalone Book" });
      const labeled = await createProject(t.db, { workspaceId: workspace.id, title: "Labeled Neighbor" });
      await t.db.project.update({
        where: { id: standalone.id },
        data: { seriesName: "Leftover Harbor", bookName: "Alone" },
      });
      await t.db.project.update({
        where: { id: labeled.id },
        data: { seriesName: "Leftover Harbor", bookName: "Neighbor" },
      });
      const standaloneBeat = await addBeat(t.db, standalone.id, "Alone beat");
      await addBeat(t.db, labeled.id, "Neighbor beat");

      enableReader();
      expect(await listSeriesBookProjects(t.db, standalone.id)).toEqual([]);
      const listed = await listSeriesWeaveBeats(t.db, standalone.id);
      expect(listed.map((beat) => beat.id)).toEqual([standaloneBeat.beat.id]);
      expect(listed.every((beat) => beat.projectId === standalone.id)).toBe(true);
      expect(listed.filter((beat) => beat.projectId !== standalone.id)).toEqual([]);

      const canvas = readFileSync(
        path.resolve(__dirname, "../../src/app/projects/[projectId]/plan/weave/WeaveCanvas.tsx"),
        "utf8",
      );
      expect(canvas).toContain("seriesBeats.filter((beat) => beat.projectId !== projectId)");
      expect(canvas).toContain("{siblingSeriesBeats.length ? (");
      expect(canvas).toContain("{showSeriesPanel && siblingSeriesBeats.length ? (");
    } finally {
      await t.cleanup();
    }
  });

  it("excludes trashed series and trashed projects from sibling listing", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Trash Press" });
      const home = await createProject(t.db, { workspaceId: workspace.id, title: "Live Home" });
      const sibling = await createProject(t.db, { workspaceId: workspace.id, title: "Live Sibling" });
      const doomed = await createProject(t.db, { workspaceId: workspace.id, title: "Soon Trashed" });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Live shelf" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: home.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: sibling.id, seriesPosition: 2 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: doomed.id, seriesPosition: 3 });

      const homeBeat = await addBeat(t.db, home.id, "Home beat");
      const siblingBeat = await addBeat(t.db, sibling.id, "Sibling beat");
      const doomedBeat = await addBeat(t.db, doomed.id, "Doomed beat");

      enableReader();
      await trashProject(t.db, { projectId: doomed.id, actor: "author" });
      const afterProjectTrash = await listSeriesWeaveBeats(t.db, home.id);
      expect(afterProjectTrash.map((beat) => beat.id).sort()).toEqual(
        [homeBeat.beat.id, siblingBeat.beat.id].sort(),
      );
      expect(afterProjectTrash.map((beat) => beat.id)).not.toContain(doomedBeat.beat.id);

      const preview = await previewTrashSeries(t.db, { workspaceId: workspace.id, seriesId: series.id });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") throw new Error("preview");
      await applySeriesTrash(t.db, {
        operation: "trash",
        workspaceId: workspace.id,
        seriesId: series.id,
        previewToken: preview.preview.previewToken,
        confirmed: true,
      });
      expect(await listSeriesBookProjects(t.db, home.id)).toEqual([]);
      const afterSeriesTrash = await listSeriesWeaveBeats(t.db, home.id);
      expect(afterSeriesTrash.map((beat) => beat.id)).toEqual([homeBeat.beat.id]);
      expect(afterSeriesTrash.map((beat) => beat.projectId)).not.toContain(sibling.id);
    } finally {
      await t.cleanup();
    }
  });

  it("leaves the workspace setup/payoff writer unchanged", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Writer Press" });
      const first = await createProject(t.db, { workspaceId: workspace.id, title: "First Book" });
      const second = await createProject(t.db, { workspaceId: workspace.id, title: "Second Book" });
      await t.db.project.update({
        where: { id: first.id },
        data: { seriesName: "Shared leftover", bookName: "One" },
      });
      await t.db.project.update({
        where: { id: second.id },
        data: { seriesName: "Shared leftover", bookName: "Two" },
      });
      const setup = await addBeat(t.db, first.id, "Hidden key");
      const payoff = await addBeat(t.db, second.id, "Door opens");

      enableReader();
      expect(await listSeriesBookProjects(t.db, first.id)).toEqual([]);
      expect((await listSeriesWeaveBeats(t.db, first.id)).map((beat) => beat.projectId)).toEqual([first.id]);

      const link = await addWeaveSetupPayoff(t.db, second.id, {
        fromBeatId: setup.beat.id,
        toBeatId: payoff.beat.id,
        note: "Workspace writer still spans books.",
      });
      expect(link.fromProjectId).toBe(first.id);
      expect(link.toProjectId).toBe(second.id);
      expect(await t.db.weaveSetupPayoff.count()).toBe(1);
    } finally {
      await t.cleanup();
    }
  });
});
