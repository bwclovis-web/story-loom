import { describe, expect, it } from "vitest";
import { sha256, stableStringify } from "@/domain/json";
import { compareInventories, inventoryDatabase } from "@/server/inventory";
import type { Db } from "@/server/db";
import { createWorkspaceBackup, restoreWorkspaceBackup } from "@/server/services/backupService";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import {
  applyConfirmedSeriesMapping,
  readConfirmedSeries,
  SERIES_MEMBERSHIP_AUDIT,
  seriesSchemaStatus,
} from "@/server/services/seriesMappingApplyService";
import { readLegacySeriesMappingPreview } from "@/server/services/seriesMappingPreviewService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { createTestDb, createTestDbThrough, type TestDb } from "../helpers";

const LEGACY_CUTOFF = "20261125180000_manuscript_story_anchors";

async function recordFingerprint(db: Db) {
  const rows = await db.record.findMany({
    orderBy: { id: "asc" },
    select: { id: true, currentRevision: true, body: true, title: true },
  });
  return sha256(stableStringify(rows));
}

async function membershipAudits(db: Db) {
  return db.auditEntry.count({ where: { action: SERIES_MEMBERSHIP_AUDIT } });
}

describe("confirmed series mapping", () => {
  it("refuses to apply or migrate when the series tables are absent or partial", async () => {
    const legacy = await createTestDbThrough(LEGACY_CUTOFF);
    const partial = await createTestDbThrough(LEGACY_CUTOFF);
    try {
      const workspace = await createWorkspace(legacy.db, { name: "Legacy Press" });
      const project = await createProject(legacy.db, { workspaceId: workspace.id, title: "Ledger" });
      await legacy.db.project.update({ where: { id: project.id }, data: { seriesName: "Harbor Books", bookName: "One" } });
      const preview = await readLegacySeriesMappingPreview(legacy.db, workspace.id);
      const before = await recordFingerprint(legacy.db);
      const refused = await applyConfirmedSeriesMapping(legacy.db, {
        workspaceId: workspace.id,
        previewToken: preview.previewToken,
      });
      expect(refused.status).toBe("rejected");
      if (refused.status !== "rejected") return;
      expect(refused.issues.map((issue) => issue.code)).toContain("SERIES_SCHEMA_REQUIRED");
      expect(await seriesSchemaStatus(legacy.db)).toMatchObject({ status: "absent" });
      expect(await recordFingerprint(legacy.db)).toBe(before);
      expect((await legacy.db.project.findUniqueOrThrow({ where: { id: project.id } })).seriesName).toBe("Harbor Books");

      const half = await createWorkspace(partial.db, { name: "Half Press" });
      await partial.db.$executeRawUnsafe(
        `CREATE TABLE "Series" ("id" TEXT NOT NULL PRIMARY KEY, "workspaceId" TEXT NOT NULL, "name" TEXT NOT NULL, "createdAt" DATETIME NOT NULL)`,
      );
      const halfPreview = await readLegacySeriesMappingPreview(partial.db, half.id);
      const halfRefused = await applyConfirmedSeriesMapping(partial.db, {
        workspaceId: half.id,
        previewToken: halfPreview.previewToken,
      });
      expect(halfRefused.status).toBe("rejected");
      if (halfRefused.status !== "rejected") return;
      expect(halfRefused.issues.map((issue) => issue.code)).toContain("SERIES_SCHEMA_REQUIRED");
      const tables = await partial.db.$queryRawUnsafe<Array<{ name: string }>>(
        `SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'SeriesMembership'`,
      );
      expect(tables).toEqual([]);
    } finally {
      await legacy.cleanup();
      await partial.cleanup();
    }
  });

  it("creates membership only for the confirmed live groups and repeats without duplicates", async () => {
    const source = await createTestDb();
    const restored = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { id: "wsp_mapping_apply", name: "Harbor Press" });
      const other = await createWorkspace(source.db, { id: "wsp_mapping_other", name: "Other Press" });
      const first = await createProject(source.db, { id: "prj_mapping_first", workspaceId: workspace.id, title: "First" });
      const second = await createProject(source.db, { id: "prj_mapping_second", workspaceId: workspace.id, title: "Second" });
      const variant = await createProject(source.db, { id: "prj_mapping_variant", workspaceId: workspace.id, title: "Variant" });
      const standalone = await createProject(source.db, { id: "prj_mapping_alone", workspaceId: workspace.id, title: "Alone" });
      const trashed = await createProject(source.db, { id: "prj_mapping_trashed", workspaceId: workspace.id, title: "Shelved" });
      const elsewhere = await createProject(source.db, { id: "prj_mapping_elsewhere", workspaceId: other.id, title: "Elsewhere" });
      await source.db.project.update({ where: { id: first.id }, data: { seriesName: "  Harbor Books  ", bookName: "Gate" } });
      await source.db.project.update({ where: { id: second.id }, data: { seriesName: "  Harbor Books  ", bookName: "Quay" } });
      await source.db.project.update({ where: { id: variant.id }, data: { seriesName: "harbor books", bookName: "Other" } });
      await source.db.project.update({ where: { id: trashed.id }, data: { seriesName: "  Harbor Books  ", trashedAt: new Date("2024-04-02T00:00:00.000Z") } });
      await source.db.project.update({ where: { id: elsewhere.id }, data: { seriesName: "  Harbor Books  " } });

      const preview = await readLegacySeriesMappingPreview(source.db, workspace.id);
      expect(preview.proposedGroups.map((group) => group.seriesName).sort()).toEqual(["  Harbor Books  ", "harbor books"]);
      expect(preview.standalone.map((project) => project.projectId)).toEqual([standalone.id]);
      const prose = await recordFingerprint(source.db);
      const revisions = await source.db.revision.count();

      const applied = await applyConfirmedSeriesMapping(source.db, {
        workspaceId: workspace.id,
        previewToken: preview.previewToken,
      });
      expect(applied.status).toBe("applied");
      if (applied.status !== "applied") return;
      expect(applied.createdSeries).toBe(2);
      expect(applied.createdMemberships).toBe(3);
      expect(await recordFingerprint(source.db)).toBe(prose);
      expect(await source.db.revision.count()).toBe(revisions);
      expect(await membershipAudits(source.db)).toBe(3);

      const stored = await source.db.project.findMany({ orderBy: { id: "asc" } });
      expect(stored.map((project) => [project.id, project.seriesName, project.bookName, project.assignmentRevision])).toEqual([
        [standalone.id, null, null, 0],
        [elsewhere.id, "  Harbor Books  ", null, 0],
        [first.id, "  Harbor Books  ", "Gate", 0],
        [second.id, "  Harbor Books  ", "Quay", 0],
        [trashed.id, "  Harbor Books  ", null, 0],
        [variant.id, "harbor books", "Other", 0],
      ]);
      const memberships = await source.db.seriesMembership.findMany({ orderBy: { projectId: "asc" } });
      expect(memberships.map((row) => [row.projectId, row.seriesPosition])).toEqual([
        [first.id, null],
        [second.id, null],
        [variant.id, null],
      ]);
      expect(memberships.every((row) => row.workspaceId === workspace.id)).toBe(true);
      const series = await source.db.series.findMany({ orderBy: { name: "asc" } });
      expect(series.map((row) => row.name)).toEqual(["  Harbor Books  ", "harbor books"]);

      const siblings = await listSeriesBookProjects(source.db, first.id);
      expect(siblings.map((book) => book.id).sort()).toEqual([first.id, second.id].sort());
      expect(await listSeriesBookProjects(source.db, variant.id)).toEqual([
        expect.objectContaining({ id: variant.id }),
      ]);
      expect(await listSeriesBookProjects(source.db, standalone.id)).toEqual([]);

      const again = await applyConfirmedSeriesMapping(source.db, {
        workspaceId: workspace.id,
        previewToken: preview.previewToken,
      });
      expect(again.status).toBe("already_applied");
      expect(await source.db.series.count()).toBe(2);
      expect(await source.db.seriesMembership.count()).toBe(3);
      expect(await membershipAudits(source.db)).toBe(3);

      const otherPreview = await readLegacySeriesMappingPreview(source.db, other.id);
      const crossed = await applyConfirmedSeriesMapping(source.db, {
        workspaceId: workspace.id,
        previewToken: otherPreview.previewToken,
      });
      expect(crossed.status).toBe("rejected");
      if (crossed.status === "rejected") expect(crossed.issues.map((issue) => issue.code)).toContain("STALE_PREVIEW");
      expect(await source.db.seriesMembership.count({ where: { projectId: elsewhere.id } })).toBe(0);

      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      const outcome = await restoreWorkspaceBackup(restored.db, backup, { idStrategy: "preserve" });
      expect(outcome.ok).toBe(true);
      const health = await restored.db.$queryRawUnsafe<Array<{ integrity_check: string }>>("PRAGMA integrity_check");
      const foreignKeys = await restored.db.$queryRawUnsafe<unknown[]>("PRAGMA foreign_key_check");
      expect(health.map((row) => row.integrity_check)).toEqual(["ok"]);
      expect(foreignKeys).toEqual([]);
      const sourceSeries = {
        ...inventoryDatabase(source.file),
        workspaces: (await Promise.resolve(inventoryDatabase(source.file))).workspaces.filter((row) => row.id === workspace.id),
      };
      const restoredInventory = inventoryDatabase(restored.file);
      expect(compareInventories(sourceSeries, restoredInventory)).toEqual([]);
      expect(await readConfirmedSeries(restored.db, workspace.id)).toEqual(await readConfirmedSeries(source.db, workspace.id));
    } finally {
      await source.cleanup();
      await restored.cleanup();
    }
  });

  it("rejects a stale preview, an invalid token, and a duplicate membership without partial writes", async () => {
    const db = await createTestDb();
    try {
      const workspace = await createWorkspace(db.db, { name: "Checked Press" });
      const first = await createProject(db.db, { id: "prj_checked_first", workspaceId: workspace.id, title: "First" });
      const second = await createProject(db.db, { id: "prj_checked_second", workspaceId: workspace.id, title: "Second" });
      await db.db.project.update({ where: { id: first.id }, data: { seriesName: "Lantern" } });
      await db.db.project.update({ where: { id: second.id }, data: { seriesName: "Lantern" } });
      const preview = await readLegacySeriesMappingPreview(db.db, workspace.id);

      await db.db.project.update({ where: { id: first.id }, data: { assignmentRevision: 1 } });
      const stale = await applyConfirmedSeriesMapping(db.db, {
        workspaceId: workspace.id,
        previewToken: preview.previewToken,
      });
      expect(stale.status).toBe("rejected");
      if (stale.status === "rejected") expect(stale.issues.map((issue) => issue.code)).toContain("STALE_PREVIEW");
      expect(await db.db.series.count()).toBe(0);
      expect(await db.db.seriesMembership.count()).toBe(0);

      await db.db.project.update({ where: { id: first.id }, data: { assignmentRevision: 0 } });
      await db.db.project.update({ where: { id: second.id }, data: { title: "Second revised" } });
      const changedSet = await applyConfirmedSeriesMapping(db.db, {
        workspaceId: workspace.id,
        previewToken: preview.previewToken,
      });
      expect(changedSet.status).toBe("rejected");
      expect(await db.db.series.count()).toBe(0);
      await db.db.project.update({ where: { id: second.id }, data: { title: "Second" } });

      const invalid = await applyConfirmedSeriesMapping(db.db, { workspaceId: workspace.id, previewToken: "not-a-preview" });
      expect(invalid.status).toBe("rejected");
      expect(await db.db.series.count()).toBe(0);

      const current = await readLegacySeriesMappingPreview(db.db, workspace.id);
      const blocking = await createSeries(db.db, { workspaceId: workspace.id, name: "Already" });
      await createSeriesMembership(db.db, { seriesId: blocking.id, projectId: first.id, seriesPosition: null });
      const duplicate = await applyConfirmedSeriesMapping(db.db, {
        workspaceId: workspace.id,
        previewToken: current.previewToken,
      });
      expect(duplicate.status).toBe("rejected");
      if (duplicate.status === "rejected") expect(duplicate.issues.map((issue) => issue.code)).toContain("DUPLICATE_TARGET");
      expect(await db.db.series.count()).toBe(1);
      expect(await db.db.seriesMembership.count()).toBe(1);
      expect((await db.db.seriesMembership.findUniqueOrThrow({ where: { projectId: first.id } })).seriesId).toBe(blocking.id);
    } finally {
      await db.cleanup();
    }
  });
});
