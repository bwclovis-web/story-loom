import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256, stableStringify } from "@/domain/json";
import type { Db } from "@/server/db";
import { createWorkspaceBackup, restoreWorkspaceBackup } from "@/server/services/backupService";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import { createRecord } from "@/server/services/recordService";
import { resolveAvailableReference } from "@/server/services/seriesBibleService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import {
  applySeriesLifecycle,
  previewConvertSeries,
  previewCreateSeries,
  previewJoinSeries,
  previewRenameSeries,
} from "@/server/services/seriesLifecycleService";
import { applyConfirmedSeriesMapping } from "@/server/services/seriesMappingApplyService";
import { readLegacySeriesMappingPreview } from "@/server/services/seriesMappingPreviewService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { trashProject } from "@/server/services/trashService";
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
  preview: Awaited<ReturnType<typeof previewCreateSeries>>,
  extra: { seriesId?: string; projectId?: string; name?: string },
) {
  expect(preview.status).toBe("ready");
  if (preview.status !== "ready") throw new Error("preview");
  return applySeriesLifecycle(db, {
    operation: preview.preview.operation,
    workspaceId: preview.preview.workspaceId,
    seriesId: extra.seriesId ?? preview.preview.seriesId,
    projectId: extra.projectId ?? preview.preview.projectId,
    name: extra.name ?? preview.preview.proposedName,
    previewToken: preview.preview.previewToken,
    confirmed: true,
  });
}

describe("series lifecycle WP7a", () => {
  it("creates an empty series, renames it, and keeps identities", async () => {
    const source = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { id: "wsp_life_create", name: "Lifecycle Press" });
      const book = await createProject(source.db, {
        id: "prj_life_create",
        workspaceId: workspace.id,
        title: "Standalone Ledger",
      });
      await source.db.project.update({
        where: { id: book.id },
        data: { seriesName: "Leftover Label", bookName: "One" },
      });
      const before = await recordFingerprint(source.db);

      const createdPreview = await previewCreateSeries(source.db, { workspaceId: workspace.id, name: "Empty Cycle" });
      const created = await applyReady(source.db, createdPreview, { name: "Empty Cycle" });
      expect(created.status).toBe("applied");
      if (created.status !== "applied") return;
      const series = await source.db.series.findUniqueOrThrow({ where: { id: created.seriesId } });
      expect(series.name).toBe("Empty Cycle");
      expect(await source.db.seriesMembership.count({ where: { seriesId: series.id } })).toBe(0);
      expect((await source.db.project.findUniqueOrThrow({ where: { id: book.id } })).seriesName).toBe("Leftover Label");

      const renamedPreview = await previewRenameSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        name: "Renamed Cycle",
      });
      const renamed = await applyReady(source.db, renamedPreview, { seriesId: series.id, name: "Renamed Cycle" });
      expect(renamed.status).toBe("applied");
      const after = await source.db.series.findUniqueOrThrow({ where: { id: series.id } });
      expect(after.id).toBe(series.id);
      expect(after.name).toBe("Renamed Cycle");
      expect(await recordFingerprint(source.db)).toBe(before);
      expect((await source.db.project.findUniqueOrThrow({ where: { id: book.id } })).id).toBe(book.id);
    } finally {
      await source.cleanup();
    }
  });

  it("joins and converts standalone books without changing labels, scopes, or positions", async () => {
    const source = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { id: "wsp_life_join", name: "Join Press" });
      const member = await createProject(source.db, { id: "prj_life_member", workspaceId: workspace.id, title: "Member Book" });
      const standalone = await createProject(source.db, {
        id: "prj_life_alone",
        workspaceId: workspace.id,
        title: "Alone Book",
      });
      const convertBook = await createProject(source.db, {
        id: "prj_life_convert",
        workspaceId: workspace.id,
        title: "Convert Book",
      });
      await source.db.project.update({
        where: { id: standalone.id },
        data: { seriesName: "Leftover Alone", bookName: "Two" },
      });
      const series = await createSeries(source.db, { id: "ser_life_join", workspaceId: workspace.id, name: "Join Cycle" });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: member.id, seriesPosition: 1 });
      await createRecord(source.db, member.id, {
        recordId: "rec_life_shared",
        type: "worldbuilding",
        title: "Shared Harbor",
        body: "A quay.",
        authorityStatus: "draft",
        worldScope: "series",
      });
      await createRecord(source.db, standalone.id, {
        recordId: "rec_life_local",
        type: "worldbuilding",
        title: "Local Note",
        body: "A note.",
        authorityStatus: "draft",
        worldScope: "book",
      });

      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
      expect(await resolveAvailableReference(source.db, standalone.id, "rec_life_shared")).toBeNull();
      const joinPreview = await previewJoinSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: standalone.id,
      });
      expect(joinPreview.status).toBe("ready");
      if (joinPreview.status !== "ready") return;
      expect(joinPreview.preview.storedWorldScopesUnchanged).toBe(true);
      expect(joinPreview.preview.newlyAvailable.some((change) => change.recordId === "rec_life_shared")).toBe(true);
      expect(joinPreview.preview.newlyAvailable.some((change) => change.recordId === "rec_life_local")).toBe(false);

      const unconfirmed = await applySeriesLifecycle(source.db, {
        operation: "join",
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: standalone.id,
        previewToken: joinPreview.preview.previewToken,
        confirmed: false,
      });
      expect(unconfirmed.status).toBe("rejected");
      expect(await source.db.seriesMembership.findUnique({ where: { projectId: standalone.id } })).toBeNull();

      const joined = await applyReady(source.db, joinPreview, { seriesId: series.id, projectId: standalone.id });
      expect(joined.status).toBe("applied");
      const membership = await source.db.seriesMembership.findUniqueOrThrow({ where: { projectId: standalone.id } });
      expect(membership.seriesId).toBe(series.id);
      expect(membership.seriesPosition).toBeNull();
      expect((await source.db.seriesMembership.findUniqueOrThrow({ where: { projectId: member.id } })).seriesPosition).toBe(1);
      const standaloneAfter = await source.db.project.findUniqueOrThrow({ where: { id: standalone.id } });
      expect(standaloneAfter.seriesName).toBe("Leftover Alone");
      expect(standaloneAfter.bookName).toBe("Two");
      expect((await source.db.record.findUniqueOrThrow({ where: { id: "rec_life_shared" } })).worldScope).toBe("series");
      expect((await source.db.record.findUniqueOrThrow({ where: { id: "rec_life_local" } })).worldScope).toBe("book");
      expect(await resolveAvailableReference(source.db, standalone.id, "rec_life_shared")).not.toBeNull();
      expect((await listSeriesBookProjects(source.db, standalone.id)).map((row) => row.id).sort()).toEqual(
        [member.id, standalone.id].sort(),
      );

      const convertPreview = await previewConvertSeries(source.db, {
        workspaceId: workspace.id,
        projectId: convertBook.id,
        name: "Convert Cycle",
      });
      const converted = await applyReady(source.db, convertPreview, { projectId: convertBook.id, name: "Convert Cycle" });
      expect(converted.status).toBe("applied");
      if (converted.status !== "applied") return;
      expect(converted.projectId).toBe(convertBook.id);
      const convertMembership = await source.db.seriesMembership.findUniqueOrThrow({
        where: { projectId: convertBook.id },
      });
      expect(convertMembership.seriesPosition).toBeNull();
      expect((await source.db.project.findUniqueOrThrow({ where: { id: convertBook.id } })).id).toBe(convertBook.id);
    } finally {
      await source.cleanup();
    }
  });

  it("rejects stale previews, duplicate membership, other workspaces, and trash", async () => {
    const source = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { id: "wsp_life_safe", name: "Safe Press" });
      const other = await createWorkspace(source.db, { id: "wsp_life_other", name: "Other Press" });
      const series = await createSeries(source.db, { id: "ser_life_safe", workspaceId: workspace.id, name: "Safe Cycle" });
      const book = await createProject(source.db, { id: "prj_life_safe", workspaceId: workspace.id, title: "Safe Book" });
      const foreign = await createProject(source.db, { id: "prj_life_foreign", workspaceId: other.id, title: "Foreign Book" });
      const trashed = await createProject(source.db, { id: "prj_life_trash", workspaceId: workspace.id, title: "Trash Book" });

      const preview = await previewJoinSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: book.id,
      });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") return;
      await source.db.project.update({ where: { id: book.id }, data: { assignmentRevision: 2 } });
      const stale = await applySeriesLifecycle(source.db, {
        operation: "join",
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: book.id,
        previewToken: preview.preview.previewToken,
        confirmed: true,
      });
      expect(stale.status).toBe("rejected");
      if (stale.status === "rejected") expect(stale.issues.map((issue) => issue.code)).toContain("STALE_PREVIEW");
      expect(await source.db.seriesMembership.count()).toBe(0);

      const fresh = await previewJoinSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: book.id,
      });
      await applyReady(source.db, fresh, { seriesId: series.id, projectId: book.id });
      const duplicate = await previewJoinSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: book.id,
      });
      expect(duplicate.status).toBe("rejected");
      if (duplicate.status === "rejected") expect(duplicate.issues.map((issue) => issue.code)).toContain("DUPLICATE_TARGET");

      const isolated = await previewJoinSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: foreign.id,
      });
      expect(isolated.status).toBe("rejected");
      if (isolated.status === "rejected") expect(isolated.issues.map((issue) => issue.code)).toContain("SCOPE_VIOLATION");

      await trashProject(source.db, { projectId: trashed.id, actor: "author" });
      const trashJoin = await previewJoinSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: trashed.id,
      });
      expect(trashJoin.status).toBe("rejected");
      if (trashJoin.status === "rejected") expect(trashJoin.issues.map((issue) => issue.code)).toContain("IN_TRASH");
    } finally {
      await source.cleanup();
    }
  });

  it("rolls back a failed convert and keeps mapping from overwriting confirmed membership", async () => {
    const source = await createTestDb();
    const restored = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { id: "wsp_life_map", name: "Map Press" });
      const book = await createProject(source.db, { id: "prj_life_map", workspaceId: workspace.id, title: "Mapped Book" });
      const leftover = await createProject(source.db, {
        id: "prj_life_left",
        workspaceId: workspace.id,
        title: "Leftover Book",
      });
      await source.db.project.update({ where: { id: book.id }, data: { seriesName: "Harbor Books" } });
      await source.db.project.update({ where: { id: leftover.id }, data: { seriesName: "Harbor Books" } });

      await source.db.$executeRawUnsafe(`
        CREATE TRIGGER wp7a_fail_membership
        BEFORE INSERT ON "SeriesMembership"
        BEGIN
          SELECT RAISE(ABORT, 'forced membership failure');
        END;
      `);
      const convertPreview = await previewConvertSeries(source.db, {
        workspaceId: workspace.id,
        projectId: book.id,
        name: "Rollback Cycle",
      });
      expect(convertPreview.status).toBe("ready");
      if (convertPreview.status !== "ready") return;
      await expect(
        applySeriesLifecycle(source.db, {
          operation: "convert",
          workspaceId: workspace.id,
          projectId: book.id,
          name: "Rollback Cycle",
          previewToken: convertPreview.preview.previewToken,
          confirmed: true,
        }),
      ).rejects.toThrow();
      expect(await source.db.series.count({ where: { workspaceId: workspace.id } })).toBe(0);
      expect(await source.db.seriesMembership.count()).toBe(0);
      await source.db.$executeRawUnsafe(`DROP TRIGGER wp7a_fail_membership`);

      const convertAgain = await previewConvertSeries(source.db, {
        workspaceId: workspace.id,
        projectId: book.id,
        name: "Confirmed Cycle",
      });
      const converted = await applyReady(source.db, convertAgain, { projectId: book.id, name: "Confirmed Cycle" });
      expect(converted.status).toBe("applied");
      if (converted.status !== "applied") return;

      const mapping = await readLegacySeriesMappingPreview(source.db, workspace.id);
      const mapped = await applyConfirmedSeriesMapping(source.db, {
        workspaceId: workspace.id,
        previewToken: mapping.previewToken,
      });
      expect(mapped.status).toBe("rejected");
      if (mapped.status === "rejected") expect(mapped.issues.map((issue) => issue.code)).toContain("DUPLICATE_TARGET");
      const membership = await source.db.seriesMembership.findUniqueOrThrow({ where: { projectId: book.id } });
      expect(membership.seriesId).toBe(converted.seriesId);
      expect((await source.db.project.findUniqueOrThrow({ where: { id: book.id } })).seriesName).toBe("Harbor Books");

      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      const restoredResult = await restoreWorkspaceBackup(restored.db, backup, { idStrategy: "preserve" });
      expect(restoredResult.ok).toBe(true);
      const restoredSeries = await restored.db.series.findUniqueOrThrow({ where: { id: converted.seriesId } });
      expect(restoredSeries.name).toBe("Confirmed Cycle");
      const restoredMembership = await restored.db.seriesMembership.findUniqueOrThrow({ where: { projectId: book.id } });
      expect(restoredMembership.seriesId).toBe(converted.seriesId);
      expect(restoredMembership.seriesPosition).toBeNull();
      expect((await restored.db.project.findUniqueOrThrow({ where: { id: book.id } })).seriesName).toBe("Harbor Books");
      expect(await restored.db.seriesMembership.findUnique({ where: { projectId: leftover.id } })).toBeNull();
    } finally {
      await source.cleanup();
      await restored.cleanup();
    }
  });
});
