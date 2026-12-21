import { afterEach, describe, expect, it, vi } from "vitest";
import { MutationRejectedError } from "@/server/services/errors";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import {
  addWeaveBeat,
  addWeaveSetupPayoff,
  createWeaveGrid,
  listSeriesWeaveBeats,
  removeWeaveSetupPayoff,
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

describe("A4-S1b membership-correct setup/payoff", () => {
  it("uses an isolated temporary database", async () => {
    const t = await createTestDb();
    try {
      const file = t.file.replace(/\\/g, "/").toLowerCase();
      expect(file.endsWith("/prisma/dev.db")).toBe(false);
      expect(file.includes("c:/repos/wordlyeditor/prisma/dev.db")).toBe(false);
    } finally {
      await t.cleanup();
    }
  });

  it("allows a cross-book link when both books share confirmed series membership", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Member Press" });
      const first = await createProject(t.db, { workspaceId: workspace.id, title: "First Book" });
      const second = await createProject(t.db, { workspaceId: workspace.id, title: "Second Book" });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Confirmed shelf" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });
      const setup = await addBeat(t.db, first.id, "Hidden key");
      const payoff = await addBeat(t.db, second.id, "Door opens");

      enableReader();
      expect((await listSeriesBookProjects(t.db, first.id)).map((book) => book.id).sort()).toEqual(
        [first.id, second.id].sort(),
      );
      const link = await addWeaveSetupPayoff(t.db, second.id, {
        fromBeatId: setup.beat.id,
        toBeatId: payoff.beat.id,
        note: "Confirmed members may link.",
      });
      expect(link.fromProjectId).toBe(first.id);
      expect(link.toProjectId).toBe(second.id);
      expect(await t.db.weaveSetupPayoff.count()).toBe(1);
    } finally {
      await t.cleanup();
    }
  });

  it("refuses a cross-book link when membership is missing", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Workspace Press" });
      const first = await createProject(t.db, { workspaceId: workspace.id, title: "First Book" });
      const second = await createProject(t.db, { workspaceId: workspace.id, title: "Second Book" });
      const setup = await addBeat(t.db, first.id, "Hidden key");
      const payoff = await addBeat(t.db, second.id, "Door opens");

      enableReader();
      expect(await listSeriesBookProjects(t.db, first.id)).toEqual([]);
      await expect(
        addWeaveSetupPayoff(t.db, second.id, {
          fromBeatId: setup.beat.id,
          toBeatId: payoff.beat.id,
        }),
      ).rejects.toBeInstanceOf(MutationRejectedError);
      expect(await t.db.weaveSetupPayoff.count()).toBe(0);
    } finally {
      await t.cleanup();
    }
  });

  it("refuses a cross-book link when leftover seriesName is the only shared label", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Label Press" });
      const first = await createProject(t.db, { workspaceId: workspace.id, title: "First Book" });
      const second = await createProject(t.db, { workspaceId: workspace.id, title: "Second Book" });
      await t.db.project.update({
        where: { id: first.id },
        data: { seriesName: "Leftover Harbor", bookName: "One" },
      });
      await t.db.project.update({
        where: { id: second.id },
        data: { seriesName: "Leftover Harbor", bookName: "Two" },
      });
      const setup = await addBeat(t.db, first.id, "Hidden key");
      const payoff = await addBeat(t.db, second.id, "Door opens");

      enableReader();
      expect(await listSeriesBookProjects(t.db, first.id)).toEqual([]);
      expect((await listSeriesWeaveBeats(t.db, first.id)).map((beat) => beat.projectId)).toEqual([first.id]);
      await expect(
        addWeaveSetupPayoff(t.db, second.id, {
          fromBeatId: setup.beat.id,
          toBeatId: payoff.beat.id,
        }),
      ).rejects.toThrow(/confirmed shared series membership/);
      expect(await t.db.weaveSetupPayoff.count()).toBe(0);
    } finally {
      await t.cleanup();
    }
  });

  it("keeps within-book setup/payoff on a standalone project", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Standalone Press" });
      const standalone = await createProject(t.db, { workspaceId: workspace.id, title: "Standalone Book" });
      const neighbor = await createProject(t.db, { workspaceId: workspace.id, title: "Neighbor Book" });
      await t.db.project.update({
        where: { id: standalone.id },
        data: { seriesName: "Leftover Harbor", bookName: "Alone" },
      });
      const setup = await addBeat(t.db, standalone.id, "Plant");
      const payoffGrid = await createWeaveGrid(t.db, standalone.id, { title: "Payoff grid", viewKind: "original" });
      const payoff = await addWeaveBeat(t.db, standalone.id, payoffGrid.id, { title: "Reveal", x: 2, y: 2 });
      const neighborBeat = await addBeat(t.db, neighbor.id, "Other book");

      enableReader();
      const link = await addWeaveSetupPayoff(t.db, standalone.id, {
        fromBeatId: setup.beat.id,
        toBeatId: payoff.id,
        note: "Within this book.",
      });
      expect(link.fromProjectId).toBe(standalone.id);
      expect(link.toProjectId).toBe(standalone.id);
      await expect(
        addWeaveSetupPayoff(t.db, standalone.id, {
          fromBeatId: setup.beat.id,
          toBeatId: neighborBeat.beat.id,
        }),
      ).rejects.toBeInstanceOf(MutationRejectedError);
      expect(await t.db.weaveSetupPayoff.count()).toBe(1);

      await removeWeaveSetupPayoff(t.db, standalone.id, link.id);
      expect(await t.db.weaveSetupPayoff.count()).toBe(0);
    } finally {
      await t.cleanup();
    }
  });

  it("keeps A4-S1a listing membership-correct while setup/payoff writes follow membership", async () => {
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
      const listed = await listSeriesWeaveBeats(t.db, home.id);
      expect(listed.map((beat) => beat.id).sort()).toEqual([homeBeat.beat.id, memberBeat.beat.id].sort());
      expect(listed.map((beat) => beat.id)).not.toContain(outsiderBeat.beat.id);

      const link = await addWeaveSetupPayoff(t.db, home.id, {
        fromBeatId: homeBeat.beat.id,
        toBeatId: memberBeat.beat.id,
      });
      expect(link.fromProjectId).toBe(home.id);
      expect(link.toProjectId).toBe(member.id);
      await expect(
        addWeaveSetupPayoff(t.db, home.id, {
          fromBeatId: homeBeat.beat.id,
          toBeatId: outsiderBeat.beat.id,
        }),
      ).rejects.toBeInstanceOf(MutationRejectedError);
      expect(await t.db.weaveSetupPayoff.count()).toBe(1);
    } finally {
      await t.cleanup();
    }
  });
});
