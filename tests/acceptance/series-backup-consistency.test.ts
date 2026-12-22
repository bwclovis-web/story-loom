import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  backupChecksum,
  createWorkspaceBackup,
  restoreWorkspaceBackup,
  validateWorkspaceBackup,
} from "@/server/services/backupService";
import { writeFullBackup } from "@/server/backupFiles";
import { addPlaceRelation } from "@/server/services/placeRelationService";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import { createRecord } from "@/server/services/recordService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { applyConfirmedSeriesMapping } from "@/server/services/seriesMappingApplyService";
import { readLegacySeriesMappingPreview } from "@/server/services/seriesMappingPreviewService";
import { createTestDb } from "../helpers";

function resign<T extends { checksum: string }>(backup: T): T {
  const { checksum: _ignored, ...body } = backup;
  return { ...body, checksum: backupChecksum(body) } as T;
}

async function addSeriesPlace(
  db: Awaited<ReturnType<typeof createTestDb>>["db"],
  firstId: string,
  secondId: string,
  fromId: string,
  toId: string,
) {
  await createRecord(db, firstId, {
    type: "worldbuilding",
    title: "From place",
    body: "Invented from.",
    fields: {},
    authorityStatus: "approved",
    recordId: fromId,
    worldScope: "series",
  });
  await createRecord(db, secondId, {
    type: "worldbuilding",
    title: "To place",
    body: "Invented to.",
    fields: {},
    authorityStatus: "approved",
    recordId: toId,
    worldScope: "series",
  });
  await addPlaceRelation(db, firstId, {
    fromRecordId: fromId,
    toRecordId: toId,
    kind: "part_of",
    scope: "series",
  });
}

async function insertHistoricalSeriesPlace(
  db: Awaited<ReturnType<typeof createTestDb>>["db"],
  firstId: string,
  secondId: string,
  fromId: string,
  toId: string,
) {
  await createRecord(db, firstId, {
    type: "worldbuilding",
    title: "From place",
    body: "Invented from.",
    fields: {},
    authorityStatus: "approved",
    recordId: fromId,
    worldScope: "series",
  });
  await createRecord(db, secondId, {
    type: "worldbuilding",
    title: "To place",
    body: "Invented to.",
    fields: {},
    authorityStatus: "approved",
    recordId: toId,
    worldScope: "series",
  });
  await db.placeRelation.create({
    data: {
      id: `prel_${fromId}`,
      projectId: firstId,
      fromRecordId: fromId,
      toRecordId: toId,
      kind: "part_of",
      scope: "series",
    },
  });
}

describe("version 2 portable backup consistency", () => {
  it("refuses a version 2 file when label-matched projects share a relation without membership", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Label Press" });
      await createSeries(t.db, { workspaceId: workspace.id, name: "Empty shelf" });
      const first = await createProject(t.db, { workspaceId: workspace.id, title: "First" });
      const second = await createProject(t.db, { workspaceId: workspace.id, title: "Second" });
      await t.db.project.update({ where: { id: first.id }, data: { seriesName: "Harbor Books" } });
      await t.db.project.update({ where: { id: second.id }, data: { seriesName: "Harbor Books" } });
      expect(await listSeriesBookProjects(t.db, first.id)).toEqual([]);
      await insertHistoricalSeriesPlace(t.db, first.id, second.id, "rec_consistency_from", "rec_consistency_to");

      await expect(createWorkspaceBackup(t.db, workspace.id)).rejects.toThrow(
        /references record rec_consistency_to in another project without a shared series membership/,
      );
      expect(await t.db.placeRelation.count()).toBe(1);
      expect(await t.db.record.count({ where: { id: { in: ["rec_consistency_from", "rec_consistency_to"] } } })).toBe(2);
      expect(await t.db.seriesMembership.count()).toBe(0);
    } finally {
      await t.cleanup();
    }
  });

  it("refuses a version 2 file after confirmation when a later label-matched project has no membership", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Transition Press" });
      const first = await createProject(t.db, { workspaceId: workspace.id, title: "One" });
      const second = await createProject(t.db, { workspaceId: workspace.id, title: "Two" });
      await t.db.project.update({ where: { id: first.id }, data: { seriesName: "Harbor Books" } });
      await t.db.project.update({ where: { id: second.id }, data: { seriesName: "Harbor Books" } });
      const preview = await readLegacySeriesMappingPreview(t.db, workspace.id);
      const applied = await applyConfirmedSeriesMapping(t.db, {
        workspaceId: workspace.id,
        previewToken: preview.previewToken,
      });
      expect(applied.status).toBe("applied");

      const later = await createProject(t.db, { workspaceId: workspace.id, title: "Later" });
      await t.db.project.update({ where: { id: later.id }, data: { seriesName: "Harbor Books" } });
      expect((await listSeriesBookProjects(t.db, first.id)).map((book) => book.id)).not.toContain(later.id);
      await insertHistoricalSeriesPlace(t.db, first.id, later.id, "rec_transition_from", "rec_transition_later");

      await expect(createWorkspaceBackup(t.db, workspace.id)).rejects.toThrow(
        /references record rec_transition_later in another project without a shared series membership/,
      );
      expect(await t.db.placeRelation.count()).toBe(1);
      expect(await t.db.seriesMembership.count()).toBe(2);
    } finally {
      await t.cleanup();
    }
  });

  it("creates and restores a valid version 2 backup whose members share a series-scoped relation", async () => {
    const source = await createTestDb();
    const target = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { name: "Member Press" });
      const series = await createSeries(source.db, { workspaceId: workspace.id, name: "Harbor" });
      const first = await createProject(source.db, { workspaceId: workspace.id, title: "First" });
      const second = await createProject(source.db, { workspaceId: workspace.id, title: "Second" });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: first.id });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: second.id });
      await source.db.project.update({ where: { id: first.id }, data: { seriesName: "Harbor Books" } });
      await source.db.project.update({ where: { id: second.id }, data: { seriesName: "Harbor Books" } });
      await addSeriesPlace(source.db, first.id, second.id, "rec_member_from", "rec_member_to");

      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      if (backup.formatVersion !== 2) return;
      expect(backup.placeRelations?.some((row) => row.fromRecordId === "rec_member_from" && row.toRecordId === "rec_member_to")).toBe(
        true,
      );

      const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      expect(await target.db.placeRelation.count()).toBe(1);
      expect(await target.db.seriesMembership.count()).toBe(2);
      const relation = await target.db.placeRelation.findFirstOrThrow();
      expect(relation.fromRecordId).toBe("rec_member_from");
      expect(relation.toRecordId).toBe("rec_member_to");
    } finally {
      await source.cleanup();
      await target.cleanup();
    }
  });

  it("keeps version 1 label compatibility when no series rows exist", async () => {
    const source = await createTestDb();
    const target = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { name: "Legacy Press" });
      const first = await createProject(source.db, { workspaceId: workspace.id, title: "First" });
      const second = await createProject(source.db, { workspaceId: workspace.id, title: "Second" });
      await source.db.project.update({ where: { id: first.id }, data: { seriesName: "Harbor Books" } });
      await source.db.project.update({ where: { id: second.id }, data: { seriesName: "Harbor Books" } });
      await insertHistoricalSeriesPlace(source.db, first.id, second.id, "rec_legacy_from", "rec_legacy_to");

      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(1);
      const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      expect(await target.db.placeRelation.count()).toBe(1);
      expect(await target.db.series.count()).toBe(0);
      expect(await target.db.seriesMembership.count()).toBe(0);
    } finally {
      await source.cleanup();
      await target.cleanup();
    }
  });

  it("reports a missing record separately from a membership mismatch and writes nothing on restore", async () => {
    const source = await createTestDb();
    const target = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { name: "Checked Press" });
      const series = await createSeries(source.db, { workspaceId: workspace.id, name: "Harbor" });
      const first = await createProject(source.db, { workspaceId: workspace.id, title: "First" });
      const second = await createProject(source.db, { workspaceId: workspace.id, title: "Second" });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: first.id });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: second.id });
      await source.db.project.update({ where: { id: first.id }, data: { seriesName: "Harbor Books" } });
      await source.db.project.update({ where: { id: second.id }, data: { seriesName: "Harbor Books" } });
      await addSeriesPlace(source.db, first.id, second.id, "rec_checked_from", "rec_checked_to");
      const backup = await createWorkspaceBackup(source.db, workspace.id);
      if (backup.formatVersion !== 2) throw new Error("expected version 2");

      const missing = resign({
        ...backup,
        placeRelations: (backup.placeRelations ?? []).map((row) => ({ ...row, toRecordId: "rec_missing_end" })),
      });
      const missingCheck = await validateWorkspaceBackup(target.db, missing, { idStrategy: "preserve" });
      expect(missingCheck.ok).toBe(false);
      expect(missingCheck.issues.some((issue) => issue.message.includes("references missing record rec_missing_end"))).toBe(
        true,
      );
      expect(missingCheck.issues.some((issue) => issue.message.includes("without a shared series membership"))).toBe(false);

      const unlabeled = resign({
        ...backup,
        seriesMemberships: [],
        counts: { ...backup.counts, seriesMemberships: 0 },
      });
      const membershipCheck = await validateWorkspaceBackup(target.db, unlabeled, { idStrategy: "preserve" });
      expect(membershipCheck.ok).toBe(false);
      expect(
        membershipCheck.issues.some((issue) =>
          issue.message.includes("references record rec_checked_to in another project without a shared series membership"),
        ),
      ).toBe(true);
      expect(membershipCheck.issues.some((issue) => issue.message.includes("references missing record rec_checked_to"))).toBe(
        false,
      );

      const refused = await restoreWorkspaceBackup(target.db, unlabeled, { idStrategy: "preserve" });
      expect(refused.ok).toBe(false);
      expect(await target.db.workspace.count()).toBe(0);
      expect(await target.db.series.count()).toBe(0);
      expect(await target.db.placeRelation.count()).toBe(0);
    } finally {
      await source.cleanup();
      await target.cleanup();
    }
  });

  it("keeps the SQLite snapshot and publishes no portable file when version 2 creation fails", async () => {
    const t = await createTestDb();
    const backupsDir = mkdtempSync(path.join(tmpdir(), "wordly-consistency-backup-"));
    try {
      const workspace = await createWorkspace(t.db, { name: "Snapshot Press" });
      await createSeries(t.db, { workspaceId: workspace.id, name: "Empty shelf" });
      const first = await createProject(t.db, { workspaceId: workspace.id, title: "First" });
      const second = await createProject(t.db, { workspaceId: workspace.id, title: "Second" });
      await t.db.project.update({ where: { id: first.id }, data: { seriesName: "Harbor Books" } });
      await t.db.project.update({ where: { id: second.id }, data: { seriesName: "Harbor Books" } });
      await insertHistoricalSeriesPlace(t.db, first.id, second.id, "rec_snapshot_from", "rec_snapshot_to");

      await expect(writeFullBackup(t.db, t.file, { backupsDir, label: "consistency" })).rejects.toThrow(
        /SQLite snapshot preserved at .+ Portable backup was not published/,
      );
      const folders = readdirSync(backupsDir);
      expect(folders).toHaveLength(1);
      const folder = path.join(backupsDir, folders[0]!);
      expect(existsSync(path.join(folder, path.basename(t.file)))).toBe(true);
      expect(readdirSync(folder).some((name) => name.endsWith(".wordly-backup.json"))).toBe(false);
      expect(await t.db.placeRelation.count()).toBe(1);
    } finally {
      await t.cleanup();
      rmSync(backupsDir, { recursive: true, force: true });
    }
  });
});
