import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256, stableStringify } from "@/domain/json";
import type { Db } from "@/server/db";
import { createWorkspaceBackup, restoreWorkspaceBackup } from "@/server/services/backupService";
import { addRecordCard, createBoard } from "@/server/services/boardService";
import { addRecordImages } from "@/server/services/imageService";
import { linkReference } from "@/server/services/linkService";
import { addPlaceRelation } from "@/server/services/placeRelationService";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import { addReadingPin } from "@/server/services/readingPinService";
import { createRecord } from "@/server/services/recordService";
import { resolveAvailableReference } from "@/server/services/seriesBibleService";
import { applyDetachFromSeries, SERIES_DETACH_AUDIT } from "@/server/services/seriesDetachApplyService";
import { previewDetachFromSeries } from "@/server/services/seriesDetachPreviewService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { trashProject } from "@/server/services/trashService";
import { addWorldMapPin, createWorldMap } from "@/server/services/worldMapService";
import * as auditService from "@/server/services/auditService";
import { createTestDb } from "../helpers";
import { makePng } from "../imageFixtures";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function contentFingerprint(db: Db) {
  const [projects, records, revisions, pins, cards, relations, memberships] = await Promise.all([
    db.project.findMany({
      orderBy: { id: "asc" },
      select: { id: true, title: true, seriesName: true, bookName: true, trashedAt: true },
    }),
    db.record.findMany({
      orderBy: { id: "asc" },
      select: { id: true, projectId: true, currentRevision: true, body: true, title: true, worldScope: true },
    }),
    db.revision.findMany({ orderBy: { id: "asc" }, select: { id: true, recordId: true, body: true } }),
    db.worldMapPin.findMany({ orderBy: { id: "asc" } }),
    db.boardCard.findMany({ orderBy: { id: "asc" } }),
    db.placeRelation.findMany({ orderBy: { id: "asc" } }),
    db.seriesMembership.findMany({ orderBy: { projectId: "asc" } }),
  ]);
  return sha256(stableStringify({ projects, records, revisions, pins, cards, relations, memberships }));
}

async function seedSeries(db: Db) {
  vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
  const workspace = await createWorkspace(db, { id: "wsp_detach_apply", name: "Detach Apply Press" });
  const first = await createProject(db, {
    id: "prj_detach_apply_one",
    workspaceId: workspace.id,
    title: "First Ledger",
  });
  const second = await createProject(db, {
    id: "prj_detach_apply_two",
    workspaceId: workspace.id,
    title: "Second Ledger",
  });
  await db.project.update({ where: { id: first.id }, data: { seriesName: "Legacy Label" } });
  await db.project.update({ where: { id: second.id }, data: { seriesName: "Legacy Label" } });
  const series = await createSeries(db, { id: "ser_detach_apply", workspaceId: workspace.id, name: "Detach Apply Cycle" });
  await createSeriesMembership(db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
  await createSeriesMembership(db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });
  await createRecord(db, first.id, {
    recordId: "rec_apply_shared_one",
    type: "worldbuilding",
    title: "Shared Harbor",
    body: "A quay.",
    authorityStatus: "draft",
    worldScope: "series",
  });
  await createRecord(db, second.id, {
    recordId: "rec_apply_shared_two",
    type: "worldbuilding",
    title: "Shared Light",
    body: "A lamp.",
    authorityStatus: "draft",
    worldScope: "series",
  });
  await createRecord(db, first.id, {
    recordId: "rec_apply_local",
    type: "worldbuilding",
    title: "Local Well",
    body: "A well.",
    authorityStatus: "draft",
    worldScope: "book",
  });
  await createRecord(db, first.id, {
    recordId: "rec_apply_chapter",
    type: "manuscript_chapter",
    title: "Chapter 1",
    body: "The quay was quiet.",
    authorityStatus: "draft",
  });
  await linkReference(db, first.id, "rec_apply_chapter", "rec_apply_local");
  await addReadingPin(db, first.id, "", "rec_apply_local");
  return { workspace, first, second, series };
}

async function readyPreview(db: Db, workspaceId: string, seriesId: string, projectId: string) {
  const preview = await previewDetachFromSeries(db, { workspaceId, seriesId, projectId });
  expect(preview.status).toBe("ready");
  if (preview.status !== "ready") throw new Error("preview was not ready");
  return preview.preview;
}

describe("series detach apply WP7d", () => {
  it("refuses apply without confirmation and writes nothing", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, series } = await seedSeries(source.db);
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      const before = await contentFingerprint(source.db);
      const result = await applyDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: false,
      });
      expect(result.status).toBe("rejected");
      expect(await contentFingerprint(source.db)).toBe(before);
    } finally {
      await source.cleanup();
    }
  });

  it("detaches when only availability changes remain and preserves content", async () => {
    const source = await createTestDb();
    const restored = await createTestDb();
    try {
      const { workspace, first, second, series } = await seedSeries(source.db);
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      expect(preview.items.some((item) => item.class === "blocking")).toBe(false);
      expect(preview.items.some((item) => item.class === "author_decision")).toBe(true);
      const chapterBefore = await source.db.record.findUniqueOrThrow({ where: { id: "rec_apply_chapter" } });
      const result = await applyDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
      });
      expect(result.status).toBe("applied");
      expect(await source.db.seriesMembership.findUnique({ where: { projectId: first.id } })).toBeNull();
      const remaining = await source.db.seriesMembership.findUniqueOrThrow({ where: { projectId: second.id } });
      expect(remaining.seriesPosition).toBe(2);
      expect(remaining.seriesId).toBe(series.id);
      const leaving = await source.db.project.findUniqueOrThrow({ where: { id: first.id } });
      expect(leaving.seriesName).toBe("Legacy Label");
      expect(leaving.title).toBe("First Ledger");
      const shared = await source.db.record.findUniqueOrThrow({ where: { id: "rec_apply_shared_one" } });
      expect(shared.worldScope).toBe("series");
      expect(shared.projectId).toBe(first.id);
      const chapterAfter = await source.db.record.findUniqueOrThrow({ where: { id: "rec_apply_chapter" } });
      expect(chapterAfter.body).toBe(chapterBefore.body);
      expect(chapterAfter.currentRevision).toBe(chapterBefore.currentRevision);
      expect(await resolveAvailableReference(source.db, second.id, "rec_apply_shared_one")).toBeNull();
      expect(await resolveAvailableReference(source.db, first.id, "rec_apply_shared_one")).not.toBeNull();
      expect(await listSeriesBookProjects(source.db, first.id)).toEqual([]);
      expect((await listSeriesBookProjects(source.db, second.id)).map((book) => book.id)).toEqual([second.id]);
      const audit = await source.db.auditEntry.findFirst({
        where: { projectId: first.id, action: SERIES_DETACH_AUDIT },
      });
      expect(audit).not.toBeNull();

      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      const restore = await restoreWorkspaceBackup(restored.db, backup, { idStrategy: "preserve" });
      expect(restore.ok).toBe(true);
      expect(await restored.db.seriesMembership.findUnique({ where: { projectId: first.id } })).toBeNull();
      expect((await restored.db.seriesMembership.findUniqueOrThrow({ where: { projectId: second.id } })).seriesPosition).toBe(
        2,
      );
      expect((await restored.db.record.findUniqueOrThrow({ where: { id: "rec_apply_chapter" } })).body).toBe(
        "The quay was quiet.",
      );

      const again = await applyDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
      });
      expect(again.status).toBe("rejected");
    } finally {
      await source.cleanup();
      await restored.cleanup();
    }
  });

  it("refuses a blocking pin and leaves the pin in place", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series } = await seedSeries(source.db);
      await createRecord(source.db, second.id, {
        recordId: "rec_apply_map_host",
        type: "worldbuilding",
        title: "Map host",
        body: "",
        authorityStatus: "draft",
      });
      const [image] = await addRecordImages(
        source.db,
        second.id,
        "rec_apply_map_host",
        [{ filename: "map.png", bytes: makePng(16, 16) }],
        { confirmProtected: false },
      );
      const map = await createWorldMap(source.db, second.id, { title: "Inbound", imageId: image.id });
      const pin = await addWorldMapPin(source.db, second.id, map.id, {
        recordId: "rec_apply_shared_one",
        xNorm: 0.4,
        yNorm: 0.4,
      });
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      expect(preview.items.some((item) => item.class === "blocking" && item.dependentId === pin.id)).toBe(true);
      const before = await contentFingerprint(source.db);
      const result = await applyDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
      });
      expect(result.status).toBe("rejected");
      if (result.status === "rejected") expect(result.issues[0]?.code).toBe("DELETE_BLOCKED");
      expect(await contentFingerprint(source.db)).toBe(before);
      expect(await source.db.worldMapPin.findUnique({ where: { id: pin.id } })).not.toBeNull();
    } finally {
      await source.cleanup();
    }
  });

  it("refuses a stale token after a blocking dependent is added", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series } = await seedSeries(source.db);
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      await createRecord(source.db, second.id, {
        recordId: "rec_apply_late_host",
        type: "worldbuilding",
        title: "Late host",
        body: "",
        authorityStatus: "draft",
      });
      const board = await createBoard(source.db, second.id, { title: "Late board", templateKey: "blank" });
      await addRecordCard(source.db, second.id, board.id, { recordId: "rec_apply_shared_one", x: 10, y: 10 });
      const before = await contentFingerprint(source.db);
      const result = await applyDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
      });
      expect(result.status).toBe("rejected");
      if (result.status === "rejected") expect(result.issues[0]?.code).toBe("STALE_PREVIEW");
      expect(await source.db.seriesMembership.findUnique({ where: { projectId: first.id } })).not.toBeNull();
      expect(await contentFingerprint(source.db)).toBe(before);
    } finally {
      await source.cleanup();
    }
  });

  it("refuses a stale token when availability consequences change", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, series } = await seedSeries(source.db);
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      await source.db.record.update({
        where: { id: "rec_apply_shared_one" },
        data: { worldScope: "book" },
      });
      const result = await applyDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
      });
      expect(result.status).toBe("rejected");
      if (result.status === "rejected") expect(result.issues[0]?.code).toBe("STALE_PREVIEW");
      expect(await source.db.seriesMembership.findUnique({ where: { projectId: first.id } })).not.toBeNull();
    } finally {
      await source.cleanup();
    }
  });

  it("refuses a foreign workspace, a trashed book, and a standalone book, and still detaches when the retired switch is off", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, series } = await seedSeries(source.db);
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      const other = await createWorkspace(source.db, { id: "wsp_detach_other", name: "Other Press" });
      const foreign = await applyDetachFromSeries(source.db, {
        workspaceId: other.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
      });
      expect(foreign.status).toBe("rejected");

      await trashProject(source.db, { projectId: first.id, actor: "author" });
      const trashed = await applyDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
      });
      expect(trashed.status).toBe("rejected");

      const standalone = await createProject(source.db, {
        id: "prj_detach_standalone",
        workspaceId: workspace.id,
        title: "Standalone",
      });
      const alone = await applyDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: standalone.id,
        previewToken: preview.previewToken,
        confirmed: true,
      });
      expect(alone.status).toBe("rejected");

      const liveWorkspace = await createWorkspace(source.db, { id: "wsp_detach_apply_live", name: "Live Detach Press" });
      const liveFirst = await createProject(source.db, {
        id: "prj_detach_apply_live_one",
        workspaceId: liveWorkspace.id,
        title: "Live First Ledger",
      });
      const liveSecond = await createProject(source.db, {
        id: "prj_detach_apply_live_two",
        workspaceId: liveWorkspace.id,
        title: "Live Second Ledger",
      });
      const liveSeries = await createSeries(source.db, {
        id: "ser_detach_apply_live",
        workspaceId: liveWorkspace.id,
        name: "Live Detach Cycle",
      });
      await createSeriesMembership(source.db, { seriesId: liveSeries.id, projectId: liveFirst.id, seriesPosition: 1 });
      await createSeriesMembership(source.db, { seriesId: liveSeries.id, projectId: liveSecond.id, seriesPosition: 2 });
      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "off");
      const livePreview = await readyPreview(source.db, liveWorkspace.id, liveSeries.id, liveFirst.id);
      const readerOff = await applyDetachFromSeries(source.db, {
        workspaceId: liveWorkspace.id,
        seriesId: liveSeries.id,
        projectId: liveFirst.id,
        previewToken: livePreview.previewToken,
        confirmed: true,
      });
      expect(readerOff.status).toBe("applied");
      expect(await source.db.seriesMembership.findUnique({ where: { projectId: liveFirst.id } })).toBeNull();
    } finally {
      await source.cleanup();
    }
  });

  it("rolls membership back when the audit write fails", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, series } = await seedSeries(source.db);
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      vi.spyOn(auditService, "writeAudit").mockRejectedValue(new Error("audit failed"));
      await expect(
        applyDetachFromSeries(source.db, {
          workspaceId: workspace.id,
          seriesId: series.id,
          projectId: first.id,
          previewToken: preview.previewToken,
          confirmed: true,
        }),
      ).rejects.toThrow(/audit failed/);
      expect(await source.db.seriesMembership.findUnique({ where: { projectId: first.id } })).not.toBeNull();
    } finally {
      await source.cleanup();
    }
  });

  it("refuses a series-scoped relation and keeps version 1 readable", async () => {
    const source = await createTestDb();
    const legacy = await createTestDb();
    try {
      const { workspace, first, series } = await seedSeries(source.db);
      await addPlaceRelation(source.db, first.id, {
        fromRecordId: "rec_apply_shared_one",
        toRecordId: "rec_apply_shared_two",
        kind: "part_of",
        scope: "series",
      });
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      const result = await applyDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
      });
      expect(result.status).toBe("rejected");
      expect(await source.db.seriesMembership.findUnique({ where: { projectId: first.id } })).not.toBeNull();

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
      await legacy.cleanup();
    }
  });
});
