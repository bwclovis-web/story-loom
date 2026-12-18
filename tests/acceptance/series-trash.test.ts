import { existsSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256, stableStringify } from "@/domain/json";
import type { Db } from "@/server/db";
import { createWorkspaceBackup, restoreWorkspaceBackup } from "@/server/services/backupService";
import { createProject, createWorkspace, findProject, listSeriesBookProjects } from "@/server/services/projectService";
import { createRecord } from "@/server/services/recordService";
import { resolveAvailableReference } from "@/server/services/seriesBibleService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { applySeriesTrash, previewRestoreSeries, previewTrashSeries } from "@/server/services/seriesTrashService";
import { readSeriesWorkspace } from "@/server/services/seriesWorkspaceService";
import {
  deleteFromTrash,
  listTrash,
  trashProject,
  trashWorkspace,
} from "@/server/services/trashService";
import { createTestDb } from "../helpers";

afterEach(() => {
  vi.unstubAllEnvs();
});

async function recordFingerprint(db: Db) {
  const rows = await db.record.findMany({
    orderBy: { id: "asc" },
    select: { id: true, projectId: true, currentRevision: true, body: true, title: true, worldScope: true },
  });
  return sha256(stableStringify(rows));
}

async function applyReady(
  db: Db,
  preview: Awaited<ReturnType<typeof previewTrashSeries>>,
  extra: { workspaceId: string; seriesId: string },
) {
  expect(preview.status).toBe("ready");
  if (preview.status !== "ready") throw new Error("preview");
  return applySeriesTrash(db, {
    operation: preview.preview.operation,
    workspaceId: extra.workspaceId,
    seriesId: extra.seriesId,
    previewToken: preview.preview.previewToken,
    confirmed: true,
  });
}

describe("series trash WP7b", () => {
  it("trashes and restores a series without changing member books or stored scopes", async () => {
    const source = await createTestDb();
    try {
      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
      const workspace = await createWorkspace(source.db, { id: "wsp_trash_round", name: "Trash Press" });
      const first = await createProject(source.db, { id: "prj_trash_one", workspaceId: workspace.id, title: "First Ledger" });
      const second = await createProject(source.db, { id: "prj_trash_two", workspaceId: workspace.id, title: "Second Ledger" });
      await source.db.project.update({
        where: { id: first.id },
        data: { seriesName: "Leftover Label", bookName: "One" },
      });
      const series = await createSeries(source.db, { id: "ser_trash_round", workspaceId: workspace.id, name: "Trash Cycle" });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });
      await createRecord(source.db, first.id, {
        recordId: "rec_trash_shared",
        type: "worldbuilding",
        title: "Shared Harbor",
        body: "A quay.",
        authorityStatus: "draft",
        worldScope: "series",
      });
      const before = await recordFingerprint(source.db);
      expect(await resolveAvailableReference(source.db, second.id, "rec_trash_shared")).not.toBeNull();

      const trashPreview = await previewTrashSeries(source.db, { workspaceId: workspace.id, seriesId: series.id });
      expect(trashPreview.status).toBe("ready");
      if (trashPreview.status !== "ready") return;
      expect(trashPreview.preview.members.map((member) => member.projectId).sort()).toEqual([first.id, second.id].sort());
      expect(trashPreview.preview.availabilityChanges.some((change) => change.recordId === "rec_trash_shared")).toBe(true);
      expect(trashPreview.preview.storedWorldScopesUnchanged).toBe(true);

      const unconfirmed = await applySeriesTrash(source.db, {
        operation: "trash",
        workspaceId: workspace.id,
        seriesId: series.id,
        previewToken: trashPreview.preview.previewToken,
        confirmed: false,
      });
      expect(unconfirmed.status).toBe("rejected");
      expect((await source.db.series.findUniqueOrThrow({ where: { id: series.id } })).trashedAt).toBeNull();

      const trashed = await applyReady(source.db, trashPreview, { workspaceId: workspace.id, seriesId: series.id });
      expect(trashed.status).toBe("applied");
      const afterTrash = await source.db.series.findUniqueOrThrow({ where: { id: series.id } });
      expect(afterTrash.trashedAt).not.toBeNull();
      expect(afterTrash.name).toBe("Trash Cycle");
      expect(await source.db.seriesMembership.count({ where: { seriesId: series.id } })).toBe(2);
      expect((await source.db.seriesMembership.findUniqueOrThrow({ where: { projectId: first.id } })).seriesPosition).toBe(1);
      expect((await source.db.project.findUniqueOrThrow({ where: { id: first.id } })).seriesName).toBe("Leftover Label");
      expect((await source.db.record.findUniqueOrThrow({ where: { id: "rec_trash_shared" } })).worldScope).toBe("series");
      expect(await recordFingerprint(source.db)).toBe(before);
      expect(await findProject(source.db, first.id)).not.toBeNull();
      expect(await findProject(source.db, second.id)).not.toBeNull();
      expect(await listSeriesBookProjects(source.db, first.id)).toEqual([]);
      expect(await resolveAvailableReference(source.db, second.id, "rec_trash_shared")).toBeNull();
      await expect(readSeriesWorkspace(source.db, workspace.id, series.id)).rejects.toThrow();
      expect((await listTrash(source.db)).series.map((row) => row.id)).toEqual([series.id]);

      const restorePreview = await previewRestoreSeries(source.db, { seriesId: series.id });
      expect(restorePreview.status).toBe("ready");
      if (restorePreview.status !== "ready") return;
      expect(restorePreview.preview.availabilityChanges.some((change) => change.recordId === "rec_trash_shared")).toBe(true);
      const restored = await applyReady(source.db, restorePreview, { workspaceId: workspace.id, seriesId: series.id });
      expect(restored.status).toBe("applied");
      expect((await source.db.series.findUniqueOrThrow({ where: { id: series.id } })).trashedAt).toBeNull();
      expect(await source.db.seriesMembership.count({ where: { seriesId: series.id } })).toBe(2);
      expect(await resolveAvailableReference(source.db, second.id, "rec_trash_shared")).not.toBeNull();
      expect((await listSeriesBookProjects(source.db, first.id)).map((row) => row.id).sort()).toEqual(
        [first.id, second.id].sort(),
      );
      expect(await recordFingerprint(source.db)).toBe(before);
    } finally {
      await source.cleanup();
    }
  });

  it("refuses nonempty deletion, including trashed members, and protects project and workspace delete", async () => {
    const source = await createTestDb();
    const backupsDir = path.join(path.dirname(source.file), "backups");
    try {
      const workspace = await createWorkspace(source.db, { id: "wsp_trash_block", name: "Block Press" });
      const live = await createProject(source.db, { id: "prj_trash_live", workspaceId: workspace.id, title: "Live Book" });
      const hidden = await createProject(source.db, { id: "prj_trash_hidden", workspaceId: workspace.id, title: "Hidden Book" });
      const series = await createSeries(source.db, { id: "ser_trash_block", workspaceId: workspace.id, name: "Block Cycle" });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: live.id, seriesPosition: 1 });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: hidden.id, seriesPosition: 2 });
      await trashProject(source.db, { projectId: hidden.id, actor: "author" });

      const trashPreview = await previewTrashSeries(source.db, { workspaceId: workspace.id, seriesId: series.id });
      await applyReady(source.db, trashPreview, { workspaceId: workspace.id, seriesId: series.id });

      const blockedSeries = await deleteFromTrash(
        source.db,
        { kind: "series", seriesId: series.id },
        { databaseFile: source.file, backupsDir, actor: "author" },
      );
      expect(blockedSeries.ok).toBe(false);
      if (blockedSeries.ok) return;
      expect(blockedSeries.issues[0]?.message).toContain("Hidden Book");
      expect(blockedSeries.issues[0]?.message).toContain("in the Trash");
      expect(existsSync(backupsDir)).toBe(false);
      expect(await source.db.series.count({ where: { id: series.id } })).toBe(1);
      expect(await source.db.project.count({ where: { id: live.id } })).toBe(1);

      const blockedProject = await deleteFromTrash(
        source.db,
        { kind: "project", projectId: hidden.id },
        { databaseFile: source.file, backupsDir, actor: "author" },
      );
      expect(blockedProject.ok).toBe(false);
      if (blockedProject.ok) return;
      expect(blockedProject.issues[0]?.message).toContain("Block Cycle");
      expect(await source.db.seriesMembership.findUnique({ where: { projectId: hidden.id } })).not.toBeNull();
      expect(await source.db.project.count({ where: { id: hidden.id } })).toBe(1);

      await trashWorkspace(source.db, { workspaceId: workspace.id, actor: "author" });
      const blockedWorkspace = await deleteFromTrash(
        source.db,
        { kind: "workspace", workspaceId: workspace.id },
        { databaseFile: source.file, backupsDir, actor: "author" },
      );
      expect(blockedWorkspace.ok).toBe(false);
      if (blockedWorkspace.ok) return;
      expect(blockedWorkspace.issues[0]?.message).toContain("Block Cycle");
      expect(await source.db.workspace.count({ where: { id: workspace.id } })).toBe(1);
      expect(await source.db.seriesMembership.count({ where: { seriesId: series.id } })).toBe(2);
    } finally {
      await source.cleanup();
    }
  });

  it("permanently deletes only an empty trashed series after a full backup", async () => {
    const source = await createTestDb();
    const restored = await createTestDb();
    const backupsDir = path.join(path.dirname(source.file), "backups");
    try {
      const workspace = await createWorkspace(source.db, { id: "wsp_trash_empty", name: "Empty Press" });
      const series = await createSeries(source.db, { id: "ser_trash_empty", workspaceId: workspace.id, name: "Empty Cycle" });
      await createSeries(source.db, { id: "ser_trash_keep", workspaceId: workspace.id, name: "Kept Cycle" });
      const trashPreview = await previewTrashSeries(source.db, { workspaceId: workspace.id, seriesId: series.id });
      await applyReady(source.db, trashPreview, { workspaceId: workspace.id, seriesId: series.id });

      const deleted = await deleteFromTrash(
        source.db,
        { kind: "series", seriesId: series.id },
        { databaseFile: source.file, backupsDir, actor: "author" },
      );
      expect(deleted.ok).toBe(true);
      if (!deleted.ok) return;
      expect(deleted.deleted).toEqual({ workspaces: 0, projects: 0, series: 1, records: 0 });
      expect(await source.db.series.count({ where: { id: series.id } })).toBe(0);
      expect(existsSync(deleted.backupDir)).toBe(true);

      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      if (backup.formatVersion !== 2) return;
      expect(backup.series.find((row) => row.id === series.id)).toBeUndefined();
      expect(backup.series.find((row) => row.id === "ser_trash_keep")?.name).toBe("Kept Cycle");
      const restoredResult = await restoreWorkspaceBackup(restored.db, backup, { idStrategy: "preserve" });
      expect(restoredResult.ok).toBe(true);
    } finally {
      await source.cleanup();
      await restored.cleanup();
    }
  });

  it("rejects stale previews, name collisions, other workspaces, and rolls back a failed trash", async () => {
    const source = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { id: "wsp_trash_safe", name: "Safe Press" });
      const other = await createWorkspace(source.db, { id: "wsp_trash_other", name: "Other Press" });
      const series = await createSeries(source.db, { id: "ser_trash_safe", workspaceId: workspace.id, name: "Safe Cycle" });
      const book = await createProject(source.db, { id: "prj_trash_safe", workspaceId: workspace.id, title: "Safe Book" });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: book.id, seriesPosition: 1 });

      const preview = await previewTrashSeries(source.db, { workspaceId: workspace.id, seriesId: series.id });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") return;
      await createSeriesMembership(source.db, {
        seriesId: (
          await createSeries(source.db, { id: "ser_trash_extra", workspaceId: workspace.id, name: "Extra Cycle" })
        ).id,
        projectId: (
          await createProject(source.db, { id: "prj_trash_extra", workspaceId: workspace.id, title: "Extra Book" })
        ).id,
        seriesPosition: null,
      });
      await source.db.seriesMembership.update({
        where: { projectId: book.id },
        data: { seriesPosition: 3 },
      });
      const stale = await applySeriesTrash(source.db, {
        operation: "trash",
        workspaceId: workspace.id,
        seriesId: series.id,
        previewToken: preview.preview.previewToken,
        confirmed: true,
      });
      expect(stale.status).toBe("rejected");
      if (stale.status === "rejected") expect(stale.issues.map((issue) => issue.code)).toContain("STALE_PREVIEW");
      expect((await source.db.series.findUniqueOrThrow({ where: { id: series.id } })).trashedAt).toBeNull();

      await expect(previewTrashSeries(source.db, { workspaceId: other.id, seriesId: series.id })).rejects.toThrow();

      const fresh = await previewTrashSeries(source.db, { workspaceId: workspace.id, seriesId: series.id });
      await applyReady(source.db, fresh, { workspaceId: workspace.id, seriesId: series.id });
      await createSeries(source.db, { id: "ser_trash_collision", workspaceId: workspace.id, name: "Safe Cycle" });
      const collision = await previewRestoreSeries(source.db, { seriesId: series.id });
      expect(collision.status).toBe("rejected");
      if (collision.status === "rejected") expect(collision.issues.map((issue) => issue.code)).toContain("DUPLICATE_TARGET");

      await source.db.series.update({ where: { id: "ser_trash_collision" }, data: { name: "Other Name" } });
      await trashWorkspace(source.db, { workspaceId: workspace.id, actor: "author" });
      const workspaceTrash = await previewRestoreSeries(source.db, { seriesId: series.id });
      expect(workspaceTrash.status).toBe("rejected");
      if (workspaceTrash.status === "rejected") expect(workspaceTrash.issues.map((issue) => issue.code)).toContain("IN_TRASH");
    } finally {
      await source.cleanup();
    }
  });

  it("rolls back a failed trash write and keeps version 2 trash state", async () => {
    const source = await createTestDb();
    const restored = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { id: "wsp_trash_roll", name: "Rollback Press" });
      const book = await createProject(source.db, { id: "prj_trash_roll", workspaceId: workspace.id, title: "Rollback Book" });
      const series = await createSeries(source.db, { id: "ser_trash_roll", workspaceId: workspace.id, name: "Rollback Cycle" });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: book.id, seriesPosition: 1 });
      await createRecord(source.db, book.id, {
        recordId: "rec_trash_roll",
        type: "worldbuilding",
        title: "Kept Note",
        body: "Stay.",
        authorityStatus: "draft",
        worldScope: "series",
      });

      await source.db.$executeRawUnsafe(`
        CREATE TRIGGER wp7b_fail_series_trash
        BEFORE UPDATE ON "Series"
        BEGIN
          SELECT RAISE(ABORT, 'forced series trash failure');
        END;
      `);
      const preview = await previewTrashSeries(source.db, { workspaceId: workspace.id, seriesId: series.id });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") return;
      await expect(
        applySeriesTrash(source.db, {
          operation: "trash",
          workspaceId: workspace.id,
          seriesId: series.id,
          previewToken: preview.preview.previewToken,
          confirmed: true,
        }),
      ).rejects.toThrow();
      expect((await source.db.series.findUniqueOrThrow({ where: { id: series.id } })).trashedAt).toBeNull();
      expect(await source.db.seriesMembership.count({ where: { seriesId: series.id } })).toBe(1);
      await source.db.$executeRawUnsafe(`DROP TRIGGER wp7b_fail_series_trash`);

      const again = await previewTrashSeries(source.db, { workspaceId: workspace.id, seriesId: series.id });
      await applyReady(source.db, again, { workspaceId: workspace.id, seriesId: series.id });
      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      if (backup.formatVersion !== 2) return;
      expect(backup.series.find((row) => row.id === series.id)?.trashedAt).toBeTruthy();
      expect(backup.seriesMemberships.find((row) => row.projectId === book.id)?.seriesId).toBe(series.id);
      const restoredResult = await restoreWorkspaceBackup(restored.db, backup, { idStrategy: "preserve" });
      expect(restoredResult.ok).toBe(true);
      expect((await restored.db.series.findUniqueOrThrow({ where: { id: series.id } })).trashedAt).not.toBeNull();
      expect((await restored.db.project.findUniqueOrThrow({ where: { id: book.id } })).trashedAt).toBeNull();
      expect((await restored.db.record.findUniqueOrThrow({ where: { id: "rec_trash_roll" } })).worldScope).toBe("series");
      expect(await restored.db.seriesMembership.count({ where: { seriesId: series.id } })).toBe(1);
    } finally {
      await source.cleanup();
      await restored.cleanup();
    }
  });
});
