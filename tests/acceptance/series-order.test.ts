import { describe, expect, it } from "vitest";
import { createWorkspaceBackup, restoreWorkspaceBackup } from "@/server/services/backupService";
import { inventoryDatabase } from "@/server/inventory";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import { createRecord } from "@/server/services/recordService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { applySeriesOrder, readSeriesOrder } from "@/server/services/seriesOrderService";
import { createTestDb, createTestDbThrough } from "../helpers";

const LEGACY_CUTOFF = "20261125180000_manuscript_story_anchors";

async function seedSeries() {
  const t = await createTestDb();
  const workspace = await createWorkspace(t.db, { id: "wsp_order", name: "Order Press" });
  const other = await createWorkspace(t.db, { id: "wsp_other", name: "Other Press" });
  const series = await createSeries(t.db, { id: "ser_order", workspaceId: workspace.id, name: "Lantern Cycle" });
  const foreign = await createSeries(t.db, { id: "ser_other", workspaceId: other.id, name: "Lantern Cycle" });
  const first = await createProject(t.db, { id: "prj_order_a", workspaceId: workspace.id, title: "Alpha Book" });
  const second = await createProject(t.db, { id: "prj_order_b", workspaceId: workspace.id, title: "Beta Book" });
  const third = await createProject(t.db, { id: "prj_order_c", workspaceId: workspace.id, title: "Gamma Book" });
  const outsider = await createProject(t.db, { id: "prj_order_x", workspaceId: other.id, title: "Foreign Book" });
  await t.db.project.update({ where: { id: first.id }, data: { bookName: "Book 1", seriesName: "Lantern Cycle" } });
  await t.db.project.update({ where: { id: second.id }, data: { bookName: "Book 2", seriesName: "Lantern Cycle" } });
  await t.db.project.update({ where: { id: third.id }, data: { bookName: "Book 3", seriesName: "Lantern Cycle" } });
  return { t, workspace, other, series, foreign, first, second, third, outsider };
}

describe("series order", () => {
  it("places, swaps, and preserves manuscript metadata", async () => {
    const { t, workspace, series, first, second, third } = await seedSeries();
    try {
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id, seriesPosition: 2 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: third.id, seriesPosition: null });
      const chapter = await createRecord(t.db, first.id, {
        type: "manuscript_chapter",
        title: "Opening",
        body: "Invented chapter text for series order.",
        authorityStatus: "draft",
      });
      const chapterId = chapter.outcomes[0]?.recordId;
      expect(chapterId).toBeTruthy();
      const before = {
        revisions: await t.db.revision.count(),
        chapterPosition: (await t.db.record.findUniqueOrThrow({ where: { id: chapterId } })).position,
        first: await t.db.project.findUniqueOrThrow({ where: { id: first.id } }),
      };

      const listed = await readSeriesOrder(t.db, workspace.id, series.id);
      expect(listed.status).toBe("ready");
      if (listed.status !== "ready") return;
      expect(listed.view.members.map((row) => [row.projectId, row.seriesPosition])).toEqual([
        [second.id, 1],
        [first.id, 2],
        [third.id, null],
      ]);

      const moved = await applySeriesOrder(t.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        operation: "move_earlier",
        expectedSeriesPosition: 2,
      });
      expect(moved.status).toBe("applied");
      const placed = await applySeriesOrder(t.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: third.id,
        operation: "place_at_end",
        expectedSeriesPosition: null,
      });
      expect(placed).toMatchObject({ status: "applied", seriesPosition: 3 });

      const after = await t.db.seriesMembership.findMany({
        where: { seriesId: series.id },
        orderBy: { projectId: "asc" },
      });
      expect(after.map((row) => [row.projectId, row.seriesPosition])).toEqual([
        [first.id, 1],
        [second.id, 2],
        [third.id, 3],
      ]);
      const firstAfter = await t.db.project.findUniqueOrThrow({ where: { id: first.id } });
      expect(firstAfter.bookName).toBe(before.first.bookName);
      expect(firstAfter.title).toBe(before.first.title);
      expect(firstAfter.seriesName).toBe(before.first.seriesName);
      expect(firstAfter.assignmentRevision).toBe(before.first.assignmentRevision);
      expect(await t.db.revision.count()).toBe(before.revisions);
      expect((await t.db.record.findUniqueOrThrow({ where: { id: chapterId } })).position).toBe(before.chapterPosition);
      expect((await listSeriesBookProjects(t.db, first.id)).map((row) => row.id)).toEqual([first.id, second.id, third.id]);
    } finally {
      await t.cleanup();
    }
  });

  it("keeps unpositioned books visible and places only the chosen null row", async () => {
    const { t, workspace, series, first, second } = await seedSeries();
    try {
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id, seriesPosition: null });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: null });
      const listed = await readSeriesOrder(t.db, workspace.id, series.id);
      expect(listed.status).toBe("ready");
      if (listed.status !== "ready") return;
      expect(listed.view.members.every((row) => row.kind === "unpositioned")).toBe(true);

      const placed = await applySeriesOrder(t.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: second.id,
        operation: "place_at_end",
        expectedSeriesPosition: null,
      });
      expect(placed).toMatchObject({ status: "applied", seriesPosition: 1 });
      expect((await t.db.seriesMembership.findUniqueOrThrow({ where: { projectId: first.id } })).seriesPosition).toBeNull();
    } finally {
      await t.cleanup();
    }
  });

  it("preserves invalid legacy positions until explicit correction", async () => {
    const { t, workspace, series, first, second, third } = await seedSeries();
    try {
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: 0 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: third.id, seriesPosition: -2 });
      const listed = await readSeriesOrder(t.db, workspace.id, series.id);
      expect(listed.status).toBe("ready");
      if (listed.status !== "ready") return;
      expect(listed.view.members.map((row) => [row.projectId, row.kind, row.seriesPosition])).toEqual([
        [first.id, "valid", 1],
        [second.id, "invalid", 0],
        [third.id, "invalid", -2],
      ]);
      expect((await t.db.seriesMembership.findUniqueOrThrow({ where: { projectId: second.id } })).seriesPosition).toBe(0);

      const refused = await applySeriesOrder(t.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: second.id,
        operation: "place_at_end",
        expectedSeriesPosition: 0,
      });
      expect(refused.status).toBe("rejected");
      expect((await t.db.seriesMembership.findUniqueOrThrow({ where: { projectId: second.id } })).seriesPosition).toBe(0);

      const corrected = await applySeriesOrder(t.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: second.id,
        operation: "correct_legacy",
        expectedSeriesPosition: 0,
      });
      expect(corrected).toMatchObject({ status: "applied", seriesPosition: 2 });
      expect((await t.db.seriesMembership.findUniqueOrThrow({ where: { projectId: first.id } })).seriesPosition).toBe(1);
      expect((await t.db.seriesMembership.findUniqueOrThrow({ where: { projectId: third.id } })).seriesPosition).toBe(-2);
    } finally {
      await t.cleanup();
    }
  });

  it("rejects a stale update and a duplicate assigned position", async () => {
    const { t, workspace, series, first, second } = await seedSeries();
    try {
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });
      const stale = await applySeriesOrder(t.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        operation: "move_later",
        expectedSeriesPosition: 2,
      });
      expect(stale.status).toBe("rejected");
      expect((await t.db.seriesMembership.findUniqueOrThrow({ where: { projectId: first.id } })).seriesPosition).toBe(1);
      expect((await t.db.seriesMembership.findUniqueOrThrow({ where: { projectId: second.id } })).seriesPosition).toBe(2);

      await expect(
        t.db.seriesMembership.update({ where: { projectId: second.id }, data: { seriesPosition: 1 } }),
      ).rejects.toMatchObject({ code: "P2002" });
    } finally {
      await t.cleanup();
    }
  });

  it("rolls back a swap when a later statement fails", async () => {
    const { t, workspace, series, first, second } = await seedSeries();
    try {
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });
      await t.db.$executeRawUnsafe(`
        CREATE TRIGGER fail_series_swap
        AFTER UPDATE OF seriesPosition ON SeriesMembership
        WHEN NEW.projectId = 'prj_order_b' AND NEW.seriesPosition = 1
        BEGIN
          SELECT RAISE(ABORT, 'forced series swap failure');
        END;
      `);
      await expect(
        applySeriesOrder(t.db, {
          workspaceId: workspace.id,
          seriesId: series.id,
          projectId: first.id,
          operation: "move_later",
          expectedSeriesPosition: 1,
        }),
      ).rejects.toThrow();
      expect((await t.db.seriesMembership.findUniqueOrThrow({ where: { projectId: first.id } })).seriesPosition).toBe(1);
      expect((await t.db.seriesMembership.findUniqueOrThrow({ where: { projectId: second.id } })).seriesPosition).toBe(2);
    } finally {
      await t.cleanup();
    }
  });

  it("refuses another workspace, a trashed book, and a trashed series", async () => {
    const { t, workspace, other, series, first, second, outsider } = await seedSeries();
    try {
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: null });
      await expect(readSeriesOrder(t.db, other.id, series.id)).rejects.toThrow(/not found/);
      const foreignWrite = await applySeriesOrder(t.db, {
        workspaceId: other.id,
        seriesId: series.id,
        projectId: first.id,
        operation: "move_later",
        expectedSeriesPosition: 1,
      });
      expect(foreignWrite.status).toBe("rejected");

      await t.db.project.update({ where: { id: second.id }, data: { trashedAt: new Date() } });
      const listed = await readSeriesOrder(t.db, workspace.id, series.id);
      expect(listed.status).toBe("ready");
      if (listed.status !== "ready") return;
      expect(listed.view.members.map((row) => row.projectId)).toEqual([first.id]);
      expect(listed.view.omittedMemberships).toBe(1);
      const trashedWrite = await applySeriesOrder(t.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: second.id,
        operation: "place_at_end",
        expectedSeriesPosition: null,
      });
      expect(trashedWrite.status).toBe("rejected");
      expect((await t.db.seriesMembership.findUniqueOrThrow({ where: { projectId: second.id } })).seriesPosition).toBeNull();

      await t.db.series.update({ where: { id: series.id }, data: { trashedAt: new Date() } });
      await expect(readSeriesOrder(t.db, workspace.id, series.id)).rejects.toThrow(/not found/);
      expect(outsider.id).toBe("prj_order_x");
    } finally {
      await t.cleanup();
    }
  });

  it("round-trips version 2 positions, including historical invalid values", async () => {
    const source = await createTestDb();
    const target = await createTestDb();
    const legacy = await createTestDbThrough(LEGACY_CUTOFF);
    try {
      const workspace = await createWorkspace(source.db, { id: "wsp_backup_order", name: "Backup Order" });
      const series = await createSeries(source.db, { id: "ser_backup_order", workspaceId: workspace.id, name: "Harbor" });
      const valid = await createProject(source.db, { id: "prj_backup_valid", workspaceId: workspace.id, title: "Valid" });
      const unset = await createProject(source.db, { id: "prj_backup_null", workspaceId: workspace.id, title: "Unset" });
      const zero = await createProject(source.db, { id: "prj_backup_zero", workspaceId: workspace.id, title: "Zero" });
      const negative = await createProject(source.db, { id: "prj_backup_neg", workspaceId: workspace.id, title: "Neg" });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: valid.id, seriesPosition: 2 });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: unset.id, seriesPosition: null });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: zero.id, seriesPosition: 0 });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: negative.id, seriesPosition: -4 });

      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      const positions = await target.db.seriesMembership.findMany({ orderBy: { projectId: "asc" } });
      expect(positions.map((row) => [row.projectId, row.seriesPosition])).toEqual([
        [negative.id, -4],
        [unset.id, null],
        [valid.id, 2],
        [zero.id, 0],
      ]);

      const legacyWorkspace = await createWorkspace(legacy.db, { name: "Legacy Press" });
      await createProject(legacy.db, { workspaceId: legacyWorkspace.id, title: "Standalone" });
      const v1 = await createWorkspaceBackup(legacy.db, legacyWorkspace.id);
      expect(v1.formatVersion).toBe(1);
      const migrated = await createTestDb();
      try {
        const v1Restore = await restoreWorkspaceBackup(migrated.db, v1, { idStrategy: "preserve" });
        expect(v1Restore.ok).toBe(true);
        expect(await migrated.db.seriesMembership.count()).toBe(0);
      } finally {
        await migrated.cleanup();
      }
    } finally {
      await source.cleanup();
      await target.cleanup();
      await legacy.cleanup();
    }
  });

  it("serializes concurrent place-at-end writes and rejects a stale second write of the same book", async () => {
    const { t, workspace, series, first, second } = await seedSeries();
    try {
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id, seriesPosition: null });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: null });
      const [one, two] = await Promise.all([
        applySeriesOrder(t.db, {
          workspaceId: workspace.id,
          seriesId: series.id,
          projectId: first.id,
          operation: "place_at_end",
          expectedSeriesPosition: null,
        }),
        applySeriesOrder(t.db, {
          workspaceId: workspace.id,
          seriesId: series.id,
          projectId: second.id,
          operation: "place_at_end",
          expectedSeriesPosition: null,
        }),
      ]);
      expect([one.status, two.status].sort()).toEqual(["applied", "applied"]);
      const positions = await t.db.seriesMembership.findMany({
        where: { seriesId: series.id },
        orderBy: { seriesPosition: "asc" },
      });
      expect(positions.map((row) => row.seriesPosition)).toEqual([1, 2]);

      const stale = await applySeriesOrder(t.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        operation: "place_at_end",
        expectedSeriesPosition: null,
      });
      expect(stale.status).toBe("rejected");
    } finally {
      await t.cleanup();
    }
  });

  it("does not change inventory hashes of manuscript rows when only positions move", async () => {
    const { t, workspace, series, first, second } = await seedSeries();
    try {
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });
      await createRecord(t.db, first.id, {
        type: "manuscript_chapter",
        title: "Keep",
        body: "Invented preservation text.",
        authorityStatus: "draft",
      });
      const manuscriptRows = (inventory: ReturnType<typeof inventoryDatabase>) =>
        inventory.workspaces.flatMap((workspaceRow) =>
          workspaceRow.projects.map((project) => ({
            id: project.id,
            titleSha256: project.titleSha256,
            bookOrder: project.bookOrder,
            records: project.records,
          })),
        );
      const before = inventoryDatabase(t.file);
      const moved = await applySeriesOrder(t.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        operation: "move_later",
        expectedSeriesPosition: 1,
      });
      expect(moved.status).toBe("applied");
      const after = inventoryDatabase(t.file);
      expect(manuscriptRows(after)).toEqual(manuscriptRows(before));
      expect(await t.db.auditEntry.count({ where: { action: "series.membership.move" } })).toBe(2);
    } finally {
      await t.cleanup();
    }
  });
});
