import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { backupChecksum, createWorkspaceBackup, restoreWorkspaceBackup, validateWorkspaceBackup } from "@/server/services/backupService";
import { compareInventories, inventoryDatabase } from "@/server/inventory";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { createTestDb, createTestDbThrough, type TestDb } from "../helpers";
import { L } from "../fixtures/legacy/ids";
import type { Db } from "@/server/db";

const LEGACY_CUTOFF = "20261125180000_manuscript_story_anchors";
const LEGACY_BACKUP = path.resolve(__dirname, "..", "fixtures", "legacy", L.files.fullBackup);

async function counts(db: Db) {
  const tables = await db.$queryRawUnsafe<Array<{ name: string }>>(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('Series', 'SeriesMembership')`,
  );
  const present = new Set(tables.map((row) => row.name));
  return {
    workspaces: await db.workspace.count(),
    projects: await db.project.count(),
    records: await db.record.count(),
    series: present.has("Series") ? await db.series.count() : 0,
    memberships: present.has("SeriesMembership") ? await db.seriesMembership.count() : 0,
    seriesTables: [...present].sort(),
  };
}

async function sqliteHealth(db: Db) {
  const integrity = await db.$queryRawUnsafe<Array<{ integrity_check: string }>>("PRAGMA integrity_check");
  const foreignKeys = await db.$queryRawUnsafe<unknown[]>("PRAGMA foreign_key_check");
  return { integrity: integrity.map((row) => row.integrity_check), foreignKeys: foreignKeys.length };
}

function resign<T extends { checksum: string }>(backup: T): T {
  const { checksum: _ignored, ...body } = backup;
  return { ...body, checksum: backupChecksum(body) } as T;
}

describe("portable series recovery", () => {
  it("writes version 1 from an unmigrated database and restores it without creating membership", async () => {
    const source = await createTestDbThrough(LEGACY_CUTOFF);
    const legacyTarget = await createTestDbThrough(LEGACY_CUTOFF);
    const migratedTarget = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { name: "Unmigrated Press" });
      const project = await createProject(source.db, {
        workspaceId: workspace.id,
        title: "Standalone Ledger",
      });
      await source.db.project.update({ where: { id: project.id }, data: { seriesName: "Harbor Books" } });

      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(1);
      expect(backup).not.toHaveProperty("series");
      expect(backup).not.toHaveProperty("seriesMemberships");
      expect(backup.projects[0]?.seriesName).toBe("Harbor Books");

      const intoLegacy = await restoreWorkspaceBackup(legacyTarget.db, backup, { idStrategy: "preserve" });
      expect(intoLegacy.ok).toBe(true);
      expect(await counts(legacyTarget.db)).toMatchObject({ seriesTables: [], series: 0, memberships: 0 });
      expect((await legacyTarget.db.project.findUniqueOrThrow({ where: { id: project.id } })).seriesName).toBe("Harbor Books");

      const intoMigrated = await restoreWorkspaceBackup(migratedTarget.db, backup, { idStrategy: "preserve" });
      expect(intoMigrated.ok).toBe(true);
      expect(await migratedTarget.db.series.count()).toBe(0);
      expect(await migratedTarget.db.seriesMembership.count()).toBe(0);
      expect((await migratedTarget.db.project.findUniqueOrThrow({ where: { id: project.id } })).seriesName).toBe("Harbor Books");
    } finally {
      await source.cleanup();
      await legacyTarget.cleanup();
      await migratedTarget.cleanup();
    }
  });

  it("restores the frozen version 1 fixture into a migrated database without inventing membership", async () => {
    const target = await createTestDb();
    try {
      const restored = await restoreWorkspaceBackup(target.db, readFileSync(LEGACY_BACKUP, "utf8"), { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      expect(await target.db.series.count()).toBe(0);
      expect(await target.db.seriesMembership.count()).toBe(0);
      expect(await target.db.project.findUnique({ where: { id: L.project } })).not.toBeNull();
    } finally {
      await target.cleanup();
    }
  });

  it("writes version 1 for a migrated workspace that has no series rows", async () => {
    const source = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { name: "Quiet Press" });
      await createProject(source.db, { workspaceId: workspace.id, title: "One Book" });
      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(1);
      expect(backup).not.toHaveProperty("series");
      expect(await source.db.series.count()).toBe(0);
    } finally {
      await source.cleanup();
    }
  });

  it("round-trips version 2 series state and leaves seriesName as a label", async () => {
    const source = await createTestDb();
    const target = await createTestDb();
    const remapped = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { id: "wsp_series_backup", name: "Harbor Press" });
      const quiet = await createWorkspace(source.db, { id: "wsp_series_quiet", name: "Quiet Press" });
      await createProject(source.db, { workspaceId: quiet.id, title: "Unrelated" });

      const empty = await createSeries(source.db, { id: "ser_empty_shelf", workspaceId: workspace.id, name: "Empty Shelf" });
      const main = await createSeries(source.db, { id: "ser_harbor", workspaceId: workspace.id, name: "Harbor" });
      const seriesCreated = new Date("2024-03-01T15:04:05.000Z");
      const seriesTrashed = new Date("2024-04-01T00:00:00.000Z");
      const membershipCreated = new Date("2024-03-02T15:04:05.000Z");
      const projectTrashed = new Date("2024-04-02T00:00:00.000Z");
      await source.db.series.update({
        where: { id: empty.id },
        data: { createdAt: seriesCreated, trashedAt: seriesTrashed },
      });
      await source.db.series.update({
        where: { id: main.id },
        data: { name: "  Harbor Books  ", createdAt: seriesCreated },
      });

      const nullA = await createProject(source.db, { id: "prj_series_null_a", workspaceId: workspace.id, title: "Null A" });
      const nullB = await createProject(source.db, { id: "prj_series_null_b", workspaceId: workspace.id, title: "Null B" });
      const zero = await createProject(source.db, { id: "prj_series_zero", workspaceId: workspace.id, title: "Zero" });
      const two = await createProject(source.db, { id: "prj_series_two", workspaceId: workspace.id, title: "Two" });
      const standalone = await createProject(source.db, { id: "prj_series_standalone", workspaceId: workspace.id, title: "Standalone" });
      const labelOnly = await createProject(source.db, { id: "prj_series_label", workspaceId: workspace.id, title: "Label only" });
      await createSeriesMembership(source.db, { seriesId: main.id, projectId: nullA.id, seriesPosition: null });
      await createSeriesMembership(source.db, { seriesId: main.id, projectId: nullB.id, seriesPosition: null });
      await createSeriesMembership(source.db, { seriesId: main.id, projectId: zero.id, seriesPosition: 0 });
      await createSeriesMembership(source.db, { seriesId: main.id, projectId: two.id, seriesPosition: 2 });
      await source.db.seriesMembership.updateMany({ data: { createdAt: membershipCreated } });
      await source.db.project.update({ where: { id: nullB.id }, data: { trashedAt: projectTrashed } });
      await source.db.project.update({ where: { id: zero.id }, data: { seriesName: "Harbor Books" } });
      await source.db.project.update({ where: { id: two.id }, data: { seriesName: "Different Label" } });
      await source.db.project.update({ where: { id: labelOnly.id }, data: { seriesName: "Harbor Books" } });
      await source.db.weaveBuildRun.create({
        data: {
          id: "wbr_series_backup_excluded",
          workspaceId: workspace.id,
          projectId: zero.id,
          viewKind: "original",
          status: "proposed",
        },
      });

      const siblings = await listSeriesBookProjects(source.db, zero.id);
      expect(siblings.map((book) => book.id).sort()).toEqual([nullA.id, two.id, zero.id].sort());
      expect(siblings.map((book) => book.id)).not.toContain(labelOnly.id);

      const quietBackup = await createWorkspaceBackup(source.db, quiet.id);
      expect(quietBackup.formatVersion).toBe(1);
      expect(quietBackup).not.toHaveProperty("series");

      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      if (backup.formatVersion !== 2) return;
      expect(backup.series.map((series) => series.id).sort()).toEqual([empty.id, main.id].sort());
      expect(backup.seriesMemberships).toHaveLength(4);
      expect(backup.counts.series).toBe(2);
      expect(backup.counts.seriesMemberships).toBe(4);
      expect(JSON.stringify(backup)).not.toContain("wbr_series_backup_excluded");
      expect(backup).not.toHaveProperty("weaveBuildRuns");

      const before = inventoryDatabase(source.file);
      const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      const health = await sqliteHealth(target.db);
      expect(health.integrity).toEqual(["ok"]);
      expect(health.foreignKeys).toBe(0);

      const restoredEmpty = await target.db.series.findUniqueOrThrow({ where: { id: empty.id } });
      expect(restoredEmpty.workspaceId).toBe(workspace.id);
      expect(restoredEmpty.trashedAt?.toISOString()).toBe(seriesTrashed.toISOString());
      expect(restoredEmpty.createdAt.toISOString()).toBe(seriesCreated.toISOString());
      expect(await target.db.seriesMembership.count({ where: { seriesId: empty.id } })).toBe(0);
      const restoredMain = await target.db.series.findUniqueOrThrow({ where: { id: main.id } });
      expect(restoredMain.name).toBe("  Harbor Books  ");
      expect(restoredMain.trashedAt).toBeNull();
      const positions = await target.db.seriesMembership.findMany({ orderBy: { projectId: "asc" } });
      expect(positions.map((row) => [row.projectId, row.seriesPosition, row.createdAt.toISOString()])).toEqual([
        [nullA.id, null, membershipCreated.toISOString()],
        [nullB.id, null, membershipCreated.toISOString()],
        [two.id, 2, membershipCreated.toISOString()],
        [zero.id, 0, membershipCreated.toISOString()],
      ]);
      expect((await target.db.project.findUniqueOrThrow({ where: { id: nullB.id } })).trashedAt?.toISOString()).toBe(
        projectTrashed.toISOString(),
      );
      expect((await target.db.project.findUniqueOrThrow({ where: { id: standalone.id } })).seriesName).toBeNull();
      expect(await target.db.seriesMembership.findUnique({ where: { projectId: standalone.id } })).toBeNull();
      expect((await target.db.project.findUniqueOrThrow({ where: { id: two.id } })).seriesName).toBe("Different Label");
      expect((await target.db.project.findUniqueOrThrow({ where: { id: labelOnly.id } })).seriesName).toBe("Harbor Books");
      expect(await target.db.seriesMembership.findUnique({ where: { projectId: labelOnly.id } })).toBeNull();
      expect(await target.db.weaveBuildRun.count()).toBe(0);

      const sourceSeriesOnly = {
        ...before,
        workspaces: before.workspaces.filter((row) => row.id === workspace.id),
      };
      const diffs = compareInventories(sourceSeriesOnly, inventoryDatabase(target.file));
      expect(diffs).toEqual([]);

      const copied = await restoreWorkspaceBackup(remapped.db, backup, { idStrategy: "remap", workspaceName: "Harbor copy" });
      expect(copied.ok).toBe(true);
      if (!copied.ok) return;
      const copiedSeries = await remapped.db.series.findMany({ orderBy: { name: "asc" } });
      expect(copiedSeries.map((series) => series.id)).not.toContain(main.id);
      expect(copiedSeries.every((series) => series.id.startsWith("ser_"))).toBe(true);
      const copiedTwo = await remapped.db.project.findFirstOrThrow({ where: { title: "Two" } });
      expect(copiedTwo.seriesName).toBe("Different Label");
      const copiedMembership = await remapped.db.seriesMembership.findUniqueOrThrow({ where: { projectId: copiedTwo.id } });
      expect(copiedMembership.seriesPosition).toBe(2);
      expect(copiedMembership.seriesId).not.toBe(main.id);
    } finally {
      await source.cleanup();
      await target.cleanup();
      await remapped.cleanup();
    }
  });

  it("rejects version 2 restoration into an unmigrated database before writing", async () => {
    const source = await createTestDb();
    const legacy = await createTestDbThrough(LEGACY_CUTOFF);
    const occupied = await createTestDbThrough(LEGACY_CUTOFF);
    try {
      const workspace = await createWorkspace(source.db, { name: "Needs tables" });
      await createSeries(source.db, { workspaceId: workspace.id, name: "Only series" });
      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);

      const before = await counts(legacy.db);
      const refused = await restoreWorkspaceBackup(legacy.db, backup, { idStrategy: "preserve" });
      expect(refused.ok).toBe(false);
      if (refused.ok) return;
      expect(refused.issues.map((issue) => issue.code)).toContain("SERIES_SCHEMA_REQUIRED");
      expect(refused.issues.map((issue) => issue.message).join(" ")).toMatch(/neither/);
      expect(await counts(legacy.db)).toEqual(before);

      const existing = await createWorkspace(occupied.db, { name: "Already here" });
      const occupiedBefore = await counts(occupied.db);
      const occupiedRefusal = await restoreWorkspaceBackup(occupied.db, backup, { idStrategy: "remap" });
      expect(occupiedRefusal.ok).toBe(false);
      expect(await counts(occupied.db)).toEqual(occupiedBefore);
      expect(await occupied.db.workspace.findUnique({ where: { id: existing.id } })).not.toBeNull();
    } finally {
      await source.cleanup();
      await legacy.cleanup();
      await occupied.cleanup();
    }
  });

  it("rejects a partial series schema instead of writing version 1", async () => {
    const onlySeries = await createTestDbThrough(LEGACY_CUTOFF);
    const onlyMembership = await createTestDbThrough(LEGACY_CUTOFF);
    const missingColumn = await createTestDbThrough(LEGACY_CUTOFF);
    const target = await createTestDb();
    try {
      const seriesWorkspace = await createWorkspace(onlySeries.db, { name: "Half schema" });
      await onlySeries.db.$executeRawUnsafe(
        `CREATE TABLE "Series" ("id" TEXT NOT NULL PRIMARY KEY, "workspaceId" TEXT NOT NULL, "name" TEXT NOT NULL, "createdAt" DATETIME NOT NULL, "trashedAt" DATETIME)`,
      );
      await onlySeries.db.$executeRawUnsafe(
        `INSERT INTO "Series" ("id", "workspaceId", "name", "createdAt") VALUES ('ser_partial', '${seriesWorkspace.id}', 'Hidden', '2024-01-01T00:00:00.000Z')`,
      );
      await expect(createWorkspaceBackup(onlySeries.db, seriesWorkspace.id)).rejects.toThrow(/Series=present, SeriesMembership=absent/);
      expect(await onlySeries.db.$queryRawUnsafe<Array<{ id: string }>>(`SELECT id FROM "Series"`)).toEqual([{ id: "ser_partial" }]);

      const membershipWorkspace = await createWorkspace(onlyMembership.db, { name: "Membership only" });
      await onlyMembership.db.$executeRawUnsafe(
        `CREATE TABLE "SeriesMembership" ("projectId" TEXT NOT NULL PRIMARY KEY, "seriesId" TEXT NOT NULL, "workspaceId" TEXT NOT NULL, "seriesPosition" INTEGER, "createdAt" DATETIME NOT NULL)`,
      );
      await expect(createWorkspaceBackup(onlyMembership.db, membershipWorkspace.id)).rejects.toThrow(/Series=absent, SeriesMembership=present/);

      const columnWorkspace = await createWorkspace(missingColumn.db, { name: "Missing column" });
      await missingColumn.db.$executeRawUnsafe(
        `CREATE TABLE "Series" ("id" TEXT NOT NULL PRIMARY KEY, "workspaceId" TEXT NOT NULL, "name" TEXT NOT NULL, "createdAt" DATETIME NOT NULL)`,
      );
      await missingColumn.db.$executeRawUnsafe(
        `CREATE TABLE "SeriesMembership" ("projectId" TEXT NOT NULL PRIMARY KEY, "seriesId" TEXT NOT NULL, "workspaceId" TEXT NOT NULL, "seriesPosition" INTEGER, "createdAt" DATETIME NOT NULL)`,
      );
      await expect(createWorkspaceBackup(missingColumn.db, columnWorkspace.id)).rejects.toThrow(/missing Series\.trashedAt/);

      const ready = await createTestDb();
      try {
        const workspace = await createWorkspace(ready.db, { name: "Source" });
        await createSeries(ready.db, { workspaceId: workspace.id, name: "Kept" });
        const backup = await createWorkspaceBackup(ready.db, workspace.id);
        const partialTarget = await createTestDbThrough(LEGACY_CUTOFF);
        try {
          await partialTarget.db.$executeRawUnsafe(
            `CREATE TABLE "Series" ("id" TEXT NOT NULL PRIMARY KEY, "workspaceId" TEXT NOT NULL, "name" TEXT NOT NULL, "createdAt" DATETIME NOT NULL, "trashedAt" DATETIME)`,
          );
          const before = await partialTarget.db.workspace.count();
          const refused = await restoreWorkspaceBackup(partialTarget.db, backup, { idStrategy: "preserve" });
          expect(refused.ok).toBe(false);
          if (!refused.ok) expect(refused.issues.map((issue) => issue.code)).toContain("SERIES_SCHEMA_REQUIRED");
          expect(await partialTarget.db.workspace.count()).toBe(before);
        } finally {
          await partialTarget.cleanup();
        }
      } finally {
        await ready.cleanup();
      }
      expect(await target.db.workspace.count()).toBe(0);
    } finally {
      await onlySeries.cleanup();
      await onlyMembership.cleanup();
      await missingColumn.cleanup();
      await target.cleanup();
    }
  });

  it("rejects malformed memberships, future versions, and a failed write without partial rows", async () => {
    const source = await createTestDb();
    const target = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { id: "wsp_series_invalid", name: "Checked Press" });
      const other = await createWorkspace(source.db, { id: "wsp_series_other", name: "Other Press" });
      const series = await createSeries(source.db, { id: "ser_checked", workspaceId: workspace.id, name: "Checked" });
      const first = await createProject(source.db, { id: "prj_checked_first", workspaceId: workspace.id, title: "First" });
      const second = await createProject(source.db, { id: "prj_checked_second", workspaceId: workspace.id, title: "Second" });
      await createProject(source.db, { workspaceId: other.id, title: "Elsewhere" });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: second.id, seriesPosition: 4 });
      const backup = await createWorkspaceBackup(source.db, workspace.id);
      if (backup.formatVersion !== 2) throw new Error("expected version 2");

      const duplicateMembership = resign({
        ...backup,
        seriesMemberships: [
          ...backup.seriesMemberships,
          { ...backup.seriesMemberships[0]!, seriesPosition: 9 },
        ],
        counts: { ...backup.counts, seriesMemberships: backup.seriesMemberships.length + 1 },
      });
      const crossWorkspace = resign({
        ...backup,
        seriesMemberships: backup.seriesMemberships.map((membership, index) =>
          index === 0 ? { ...membership, workspaceId: other.id } : membership,
        ),
      });
      const duplicatePosition = resign({
        ...backup,
        seriesMemberships: backup.seriesMemberships.map((membership) => ({ ...membership, seriesPosition: 1 })),
      });
      const dangling = resign({
        ...backup,
        seriesMemberships: backup.seriesMemberships.map((membership, index) =>
          index === 0 ? { ...membership, seriesId: "ser_missing" } : membership,
        ),
      });

      for (const malformed of [duplicateMembership, crossWorkspace, duplicatePosition, dangling]) {
        const before = await counts(target.db);
        const refused = await restoreWorkspaceBackup(target.db, malformed, { idStrategy: "preserve" });
        expect(refused.ok).toBe(false);
        if (!refused.ok) expect(refused.issues.map((issue) => issue.code)).toContain("BACKUP_INTEGRITY");
        expect(await counts(target.db)).toEqual(before);
      }

      const future = await validateWorkspaceBackup(target.db, { ...backup, formatVersion: 4 }, { idStrategy: "preserve" });
      expect(future.issues.map((issue) => issue.code)).toEqual(["UNSUPPORTED_FORMAT_VERSION"]);
      const stamped = await validateWorkspaceBackup(
        target.db,
        { ...backup, formatVersion: 1, series: undefined, seriesMemberships: undefined },
        { idStrategy: "preserve" },
      );
      expect(stamped.ok).toBe(false);

      const v1 = await createWorkspaceBackup(source.db, other.id);
      expect(v1.formatVersion).toBe(1);
      const labeled = await restoreWorkspaceBackup(target.db, { ...v1, formatVersion: 2 }, { idStrategy: "preserve" });
      expect(labeled.ok).toBe(false);
      if (!labeled.ok) expect(labeled.issues.map((issue) => issue.code)).toContain("SCHEMA_INVALID");

      await expect(
        restoreWorkspaceBackup(target.db, backup, {
          idStrategy: "remap",
          beforeCommit: async () => {
            throw new Error("stop before commit");
          },
        }),
      ).rejects.toThrow(/stop before commit/);
      expect(await target.db.workspace.count()).toBe(0);
      expect(await target.db.series.count()).toBe(0);
      expect(await target.db.seriesMembership.count()).toBe(0);
    } finally {
      await source.cleanup();
      await target.cleanup();
    }
  });
});
