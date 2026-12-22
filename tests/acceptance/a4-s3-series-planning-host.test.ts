import { afterEach, describe, expect, it, vi } from "vitest";
import { projectWeaveGridHref } from "@/domain/seriesWorkspace";
import { createProject, createWorkspace } from "@/server/services/projectService";
import { readSeriesPlanningInspection } from "@/server/services/seriesPlanningInspectionService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { readSeriesOrder } from "@/server/services/seriesOrderService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { addWeaveBeat, createWeaveGrid, listSeriesWeaveBeats } from "@/server/services/weaveService";
import { createTestDb } from "../helpers";

afterEach(() => {
  vi.unstubAllEnvs();
});

function enableReader() {
  vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
}

describe("A4-S3 series-overview planning host", () => {
  it("returns no rows for an empty series member list", async () => {
    const t = await createTestDb();
    try {
      expect(await readSeriesPlanningInspection(t.db, [])).toEqual([]);
    } finally {
      await t.cleanup();
    }
  });

  it("lists each confirmed member grid and excludes workspace-only books", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Plan Press" });
      const first = await createProject(t.db, { workspaceId: workspace.id, title: "Book One" });
      const second = await createProject(t.db, { workspaceId: workspace.id, title: "Book Two" });
      const outsider = await createProject(t.db, { workspaceId: workspace.id, title: "Workspace Only" });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Shelf" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });

      const gridOne = await createWeaveGrid(t.db, first.id, { title: "Arc plan", viewKind: "original" });
      await addWeaveBeat(t.db, first.id, gridOne.id, { title: "Opening", x: 0, y: 0 });
      const gridTwo = await createWeaveGrid(t.db, second.id, { title: "Reveal map", viewKind: "zero_draft_map" });
      await addWeaveBeat(t.db, second.id, gridTwo.id, { title: "Reveal", x: 1, y: 1 });
      await createWeaveGrid(t.db, outsider.id, { title: "Should not list", viewKind: "original" });

      enableReader();
      const order = await readSeriesOrder(t.db, workspace.id, series.id);
      expect(order.status).toBe("ready");
      if (order.status !== "ready") return;
      const inspected = await readSeriesPlanningInspection(t.db, order.view.members);
      expect(inspected.map((row) => row.projectId)).toEqual([first.id, second.id]);
      expect(inspected[0]?.grids.map((grid) => grid.id)).toEqual([gridOne.id]);
      expect(inspected[0]?.listedBeatCount).toBe(1);
      expect(inspected[1]?.grids.map((grid) => grid.id)).toEqual([gridTwo.id]);
      expect(inspected[1]?.listedBeatCount).toBe(1);

      const beats = await listSeriesWeaveBeats(t.db, first.id);
      expect(beats.map((beat) => beat.projectId).sort()).toEqual([first.id, second.id].sort());
      expect(beats.map((beat) => beat.projectId)).not.toContain(outsider.id);
      expect(projectWeaveGridHref(first.id, gridOne.id)).toContain(gridOne.id);
    } finally {
      await t.cleanup();
    }
  });

  it("lists overview members and grids from confirmed membership when leftover seriesName labels do not match", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Confirmed membership press" });
      const first = await createProject(t.db, { workspaceId: workspace.id, title: "Membership One" });
      const second = await createProject(t.db, { workspaceId: workspace.id, title: "Membership Two" });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Confirmed only" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });
      await t.db.project.update({
        where: { id: first.id },
        data: { seriesName: "Leftover alpha" },
      });
      await t.db.project.update({
        where: { id: second.id },
        data: { seriesName: "Leftover beta" },
      });

      const gridOne = await createWeaveGrid(t.db, first.id, { title: "Alpha arc", viewKind: "original" });
      await addWeaveBeat(t.db, first.id, gridOne.id, { title: "Beat alpha", x: 0, y: 0 });
      const gridTwo = await createWeaveGrid(t.db, second.id, { title: "Beta arc", viewKind: "original" });
      await addWeaveBeat(t.db, second.id, gridTwo.id, { title: "Beat beta", x: 1, y: 1 });

      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "off");
      const order = await readSeriesOrder(t.db, workspace.id, series.id);
      expect(order.status).toBe("ready");
      if (order.status !== "ready") return;
      expect(order.view.members.map((row) => row.projectId)).toEqual([first.id, second.id]);

      const inspected = await readSeriesPlanningInspection(t.db, order.view.members);
      expect(inspected.map((row) => row.projectId)).toEqual([first.id, second.id]);
      expect(inspected[0]?.grids.map((grid) => grid.id)).toEqual([gridOne.id]);
      expect(inspected[0]?.listedBeatCount).toBe(1);
      expect(inspected[1]?.grids.map((grid) => grid.id)).toEqual([gridTwo.id]);
      expect(inspected[1]?.listedBeatCount).toBe(1);

      const siblingBeats = await listSeriesWeaveBeats(t.db, first.id);
      expect(siblingBeats.map((beat) => beat.projectId).sort()).toEqual([first.id, second.id].sort());
    } finally {
      await t.cleanup();
    }
  });

  it("keeps empty grids for a member book without inventing plans", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Empty grid press" });
      const booked = await createProject(t.db, { workspaceId: workspace.id, title: "Planned later" });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Late shelf" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: booked.id, seriesPosition: 1 });

      enableReader();
      const order = await readSeriesOrder(t.db, workspace.id, series.id);
      expect(order.status).toBe("ready");
      if (order.status !== "ready") return;
      const inspected = await readSeriesPlanningInspection(t.db, order.view.members);
      expect(inspected).toHaveLength(1);
      expect(inspected[0]?.grids).toEqual([]);
      expect(inspected[0]?.listedBeatCount).toBe(0);
    } finally {
      await t.cleanup();
    }
  });
});