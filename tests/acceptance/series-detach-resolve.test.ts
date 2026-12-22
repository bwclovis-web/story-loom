import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256, stableStringify } from "@/domain/json";
import type { Db } from "@/server/db";
import { createWorkspaceBackup, restoreWorkspaceBackup } from "@/server/services/backupService";
import { addImageCard, addRecordCard, createBoard } from "@/server/services/boardService";
import { addRecordImages } from "@/server/services/imageService";
import { addPlaceRelation } from "@/server/services/placeRelationService";
import { createProject, createWorkspace } from "@/server/services/projectService";
import { addRecordRelation } from "@/server/services/recordRelationService";
import { createRecord, moveRecordToTrash, restoreRecordsFromTrash } from "@/server/services/recordService";
import { applyDetachFromSeries } from "@/server/services/seriesDetachApplyService";
import { previewDetachFromSeries } from "@/server/services/seriesDetachPreviewService";
import {
  applyReviewedDependentRemoval,
  SERIES_DETACH_MAP_IMAGE_LIMITATION,
  SERIES_DETACH_RESOLVE_AUDIT,
} from "@/server/services/seriesDetachResolveService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { applySeriesTrash, previewTrashSeries } from "@/server/services/seriesTrashService";
import { trashProject } from "@/server/services/trashService";
import { addWorldMapPin, createWorldMap } from "@/server/services/worldMapService";
import * as auditService from "@/server/services/auditService";
import * as backupService from "@/server/services/backupService";
import { createTestDb } from "../helpers";
import { makePng } from "../imageFixtures";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function fingerprint(db: Db) {
  const [projects, records, revisions, pins, cards, maps, images, relations, recordRelations, memberships] =
    await Promise.all([
      db.project.findMany({
        orderBy: { id: "asc" },
        select: { id: true, title: true, seriesName: true, bookName: true, trashedAt: true },
      }),
      db.record.findMany({
        orderBy: { id: "asc" },
        select: {
          id: true,
          projectId: true,
          currentRevision: true,
          body: true,
          title: true,
          worldScope: true,
          trashedAt: true,
          protected: true,
          authorityStatus: true,
        },
      }),
      db.revision.findMany({ orderBy: { id: "asc" }, select: { id: true, recordId: true, body: true } }),
      db.worldMapPin.findMany({ orderBy: { id: "asc" } }),
      db.boardCard.findMany({ orderBy: { id: "asc" } }),
      db.worldMap.findMany({ orderBy: { id: "asc" } }),
      db.recordImage.findMany({ orderBy: { id: "asc" }, select: { id: true, recordId: true, projectId: true } }),
      db.placeRelation.findMany({ orderBy: { id: "asc" } }),
      db.recordRelation.findMany({ orderBy: { id: "asc" } }),
      db.seriesMembership.findMany({ orderBy: { projectId: "asc" } }),
    ]);
  return sha256(
    stableStringify({
      projects,
      records,
      revisions,
      pins,
      cards,
      maps,
      images,
      relations,
      recordRelations,
      memberships,
    }),
  );
}

async function seedSeries(db: Db, options?: { manuscript?: boolean; prefix?: string }) {
  vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
  const prefix = options?.prefix ?? "resolve";
  const workspace = await createWorkspace(db, { id: `wsp_${prefix}`, name: "Resolve Press" });
  const first = await createProject(db, {
    id: `prj_${prefix}_one`,
    workspaceId: workspace.id,
    title: "First Ledger",
  });
  const second = await createProject(db, {
    id: `prj_${prefix}_two`,
    workspaceId: workspace.id,
    title: "Second Ledger",
  });
  const series = await createSeries(db, { id: `ser_${prefix}`, workspaceId: workspace.id, name: "Resolve Cycle" });
  await createSeriesMembership(db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
  await createSeriesMembership(db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });
  await createRecord(db, first.id, {
    recordId: `rec_${prefix}_shared_one`,
    type: "worldbuilding",
    title: "Shared Harbor",
    body: "A quay.",
    authorityStatus: "draft",
    worldScope: "series",
  });
  await createRecord(db, second.id, {
    recordId: `rec_${prefix}_shared_two`,
    type: "worldbuilding",
    title: "Shared Light",
    body: "A lamp.",
    authorityStatus: "draft",
    worldScope: "series",
  });
  if (options?.manuscript !== false) {
    await createRecord(db, first.id, {
      recordId: `rec_${prefix}_chapter`,
      type: "manuscript_chapter",
      title: "Chapter 1",
      body: "The quay was quiet.",
      authorityStatus: "draft",
    });
  }
  return { workspace, first, second, series, prefix };
}

async function readyPreview(db: Db, workspaceId: string, seriesId: string, projectId: string) {
  const preview = await previewDetachFromSeries(db, { workspaceId, seriesId, projectId });
  expect(preview.status).toBe("ready");
  if (preview.status !== "ready") throw new Error("preview was not ready");
  return preview.preview;
}

async function addInboundPin(db: Db, secondId: string, sharedRecordId: string, title = "Inbound") {
  await createRecord(db, secondId, {
    recordId: `rec_${secondId}_map_host`,
    type: "worldbuilding",
    title: "Map host",
    body: "",
    authorityStatus: "draft",
  });
  const [image] = await addRecordImages(
    db,
    secondId,
    `rec_${secondId}_map_host`,
    [{ filename: "map.png", bytes: makePng(16, 16) }],
    { confirmProtected: false },
  );
  const map = await createWorldMap(db, secondId, { title, imageId: image.id });
  const pin = await addWorldMapPin(db, secondId, map.id, {
    recordId: sharedRecordId,
    xNorm: 0.4,
    yNorm: 0.4,
  });
  return { map, pin, image };
}

describe("series detach reviewed dependent removal", () => {
  it("opens the preview without writing and refuses removal without confirmation", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series, prefix } = await seedSeries(source.db);
      const { pin } = await addInboundPin(source.db, second.id, `rec_${prefix}_shared_one`);
      const beforePreview = await fingerprint(source.db);
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      expect(preview.writesNothing).toBe(true);
      expect(await fingerprint(source.db)).toBe(beforePreview);
      const blocking = preview.items.find((item) => item.class === "blocking" && item.dependentId === pin.id);
      expect(blocking).toBeTruthy();
      const refused = await applyReviewedDependentRemoval(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: false,
        selectedItemIds: [blocking!.id],
      });
      expect(refused.status).toBe("rejected");
      expect(await fingerprint(source.db)).toBe(beforePreview);
    } finally {
      await source.cleanup();
    }
  });

  it("removes mixed selected dependents, keeps membership, and leaves cited records", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series, prefix } = await seedSeries(source.db);
      const { map, pin, image } = await addInboundPin(source.db, second.id, `rec_${prefix}_shared_one`);
      const board = await createBoard(source.db, second.id, { title: "Harbor board", templateKey: "blank" });
      const card = await addRecordCard(source.db, second.id, board.id, {
        recordId: `rec_${prefix}_shared_one`,
        x: 12,
        y: 16,
      });
      const relation = await addPlaceRelation(source.db, first.id, {
        fromRecordId: `rec_${prefix}_shared_one`,
        toRecordId: `rec_${prefix}_shared_two`,
        kind: "part_of",
        scope: "series",
      });
      await createRecord(source.db, first.id, {
        recordId: `rec_${prefix}_hero`,
        type: "character_dossier",
        title: "Harbor Master",
        body: "",
        authorityStatus: "draft",
        worldScope: "series",
      });
      await createRecord(source.db, second.id, {
        recordId: `rec_${prefix}_ally`,
        type: "character_dossier",
        title: "Lamp Keeper",
        body: "",
        authorityStatus: "draft",
        worldScope: "series",
      });
      const recordRelation = await addRecordRelation(source.db, first.id, {
        fromRecordId: `rec_${prefix}_hero`,
        toRecordId: `rec_${prefix}_ally`,
        kind: "allied_with",
        scope: "series",
      });
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      const selected = preview.items.filter(
        (item) =>
          item.class === "blocking" &&
          [pin.id, card.id, relation.id, recordRelation.id].includes(item.dependentId ?? ""),
      );
      expect(selected).toHaveLength(4);
      expect(selected.every((item) => item.containerTitle)).toBe(true);
      const sharedBefore = await source.db.record.findUniqueOrThrow({ where: { id: `rec_${prefix}_shared_one` } });
      const result = await applyReviewedDependentRemoval(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
        selectedItemIds: selected.map((item) => item.id),
      });
      expect(result.status).toBe("applied");
      expect(await source.db.worldMapPin.findUnique({ where: { id: pin.id } })).toBeNull();
      expect(await source.db.boardCard.findUnique({ where: { id: card.id } })).toBeNull();
      expect(await source.db.placeRelation.findUnique({ where: { id: relation.id } })).toBeNull();
      expect(await source.db.recordRelation.findUnique({ where: { id: recordRelation.id } })).toBeNull();
      expect(await source.db.worldMap.findUnique({ where: { id: map.id } })).not.toBeNull();
      expect(await source.db.board.findUnique({ where: { id: board.id } })).not.toBeNull();
      expect(await source.db.recordImage.findUnique({ where: { id: image.id } })).not.toBeNull();
      const sharedAfter = await source.db.record.findUniqueOrThrow({ where: { id: `rec_${prefix}_shared_one` } });
      expect(sharedAfter.projectId).toBe(sharedBefore.projectId);
      expect(sharedAfter.worldScope).toBe("series");
      expect(sharedAfter.currentRevision).toBe(sharedBefore.currentRevision);
      expect(sharedAfter.body).toBe(sharedBefore.body);
      expect(await source.db.seriesMembership.findUnique({ where: { projectId: first.id } })).not.toBeNull();
      const rebuilt = await readyPreview(source.db, workspace.id, series.id, first.id);
      expect(rebuilt.items.some((item) => item.class === "blocking")).toBe(false);
      const detach = await applyDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: rebuilt.previewToken,
        confirmed: true,
      });
      expect(detach.status).toBe("applied");
      const audit = await source.db.auditEntry.findFirst({
        where: { projectId: first.id, action: SERIES_DETACH_RESOLVE_AUDIT },
      });
      expect(audit).not.toBeNull();
    } finally {
      await source.cleanup();
    }
  });

  it("removes a blocking image card without deleting the board or image", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series, prefix } = await seedSeries(source.db);
      const [image] = await addRecordImages(
        source.db,
        first.id,
        `rec_${prefix}_shared_one`,
        [{ filename: "shared.png", bytes: makePng(16, 16) }],
        { confirmProtected: false },
      );
      const board = await createBoard(source.db, second.id, { title: "Image board", templateKey: "blank" });
      const card = await addImageCard(source.db, second.id, board.id, { imageId: image.id, x: 8, y: 8 });
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      const items = preview.items.filter((row) => row.class === "blocking" && row.dependentId === card.id);
      expect(items.some((row) => row.kind === "board_card_image" || row.kind === "board_card")).toBe(true);
      expect(items.length).toBeGreaterThan(1);
      const partial = await applyReviewedDependentRemoval(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
        selectedItemIds: [items[0]!.id],
      });
      expect(partial.status).toBe("rejected");
      expect(await source.db.boardCard.findUnique({ where: { id: card.id } })).not.toBeNull();
      const result = await applyReviewedDependentRemoval(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
        selectedItemIds: items.map((row) => row.id),
      });
      expect(result.status).toBe("applied");
      expect(await source.db.boardCard.findUnique({ where: { id: card.id } })).toBeNull();
      expect(await source.db.board.findUnique({ where: { id: board.id } })).not.toBeNull();
      expect(await source.db.recordImage.findUnique({ where: { id: image.id } })).not.toBeNull();
      expect(await source.db.record.findUnique({ where: { id: `rec_${prefix}_shared_one` } })).not.toBeNull();
    } finally {
      await source.cleanup();
    }
  });

  it("refuses map-image removal and keeps the map, pins, and image", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series, prefix } = await seedSeries(source.db);
      const [image] = await addRecordImages(
        source.db,
        first.id,
        `rec_${prefix}_shared_one`,
        [{ filename: "shared.png", bytes: makePng(16, 16) }],
        { confirmProtected: false },
      );
      const map = await createWorldMap(source.db, second.id, { title: "Shared image map", imageId: image.id });
      const pin = await addWorldMapPin(source.db, second.id, map.id, {
        recordId: `rec_${prefix}_shared_two`,
        xNorm: 0.2,
        yNorm: 0.2,
      });
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      const item = preview.items.find((row) => row.class === "blocking" && row.kind === "world_map_image");
      expect(item?.dependentId).toBe(map.id);
      const before = await fingerprint(source.db);
      const result = await applyReviewedDependentRemoval(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
        selectedItemIds: [item!.id],
      });
      expect(result.status).toBe("rejected");
      if (result.status === "rejected") expect(result.issues[0]?.message).toBe(SERIES_DETACH_MAP_IMAGE_LIMITATION);
      expect(await fingerprint(source.db)).toBe(before);
      expect(await source.db.worldMap.findUnique({ where: { id: map.id } })).not.toBeNull();
      expect(await source.db.worldMapPin.findUnique({ where: { id: pin.id } })).not.toBeNull();
      expect(await source.db.recordImage.findUnique({ where: { id: image.id } })).not.toBeNull();
    } finally {
      await source.cleanup();
    }
  });

  it("refuses invalid, duplicated, or manipulated identifiers and writes nothing", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series, prefix } = await seedSeries(source.db);
      const { pin } = await addInboundPin(source.db, second.id, `rec_${prefix}_shared_one`);
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      const item = preview.items.find((row) => row.class === "blocking" && row.dependentId === pin.id)!;
      const valid = preview.items.find((row) => row.class === "remaining_valid")!;
      const before = await fingerprint(source.db);
      const cases = [
        ["missing-item"],
        [item.id, item.id],
        [valid.id],
        [`blocking:world_map_pin:${pin.id}:forged:${second.id}`],
        [""],
      ];
      for (const selectedItemIds of cases) {
        const result = await applyReviewedDependentRemoval(source.db, {
          workspaceId: workspace.id,
          seriesId: series.id,
          projectId: first.id,
          previewToken: preview.previewToken,
          confirmed: true,
          selectedItemIds,
        });
        expect(result.status).toBe("rejected");
      }
      expect(await fingerprint(source.db)).toBe(before);
    } finally {
      await source.cleanup();
    }
  });

  it("refuses a stale token and a remaining-valid same-book row", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series, prefix } = await seedSeries(source.db);
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      await addInboundPin(source.db, second.id, `rec_${prefix}_shared_one`);
      const stale = await applyReviewedDependentRemoval(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
        selectedItemIds: ["blocking:world_map_pin:none:none:none"],
      });
      expect(stale.status).toBe("rejected");
      if (stale.status === "rejected") expect(stale.issues[0]?.code).toBe("STALE_PREVIEW");
    } finally {
      await source.cleanup();
    }
  });

  it("rolls every selected removal back when audit or backup fails", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series, prefix } = await seedSeries(source.db);
      const { pin } = await addInboundPin(source.db, second.id, `rec_${prefix}_shared_one`);
      const board = await createBoard(source.db, second.id, { title: "Rollback board", templateKey: "blank" });
      const card = await addRecordCard(source.db, second.id, board.id, {
        recordId: `rec_${prefix}_shared_one`,
        x: 4,
        y: 4,
      });
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      const selected = preview.items
        .filter((item) => item.class === "blocking" && [pin.id, card.id].includes(item.dependentId ?? ""))
        .map((item) => item.id);
      const before = await fingerprint(source.db);
      vi.spyOn(auditService, "writeAudit").mockRejectedValue(new Error("audit failed"));
      await expect(
        applyReviewedDependentRemoval(source.db, {
          workspaceId: workspace.id,
          seriesId: series.id,
          projectId: first.id,
          previewToken: preview.previewToken,
          confirmed: true,
          selectedItemIds: selected,
        }),
      ).rejects.toThrow(/audit failed/);
      expect(await fingerprint(source.db)).toBe(before);

      vi.restoreAllMocks();
      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
      vi.spyOn(backupService, "createWorkspaceBackup").mockRejectedValue(new Error("backup failed"));
      const backupFailed = await applyReviewedDependentRemoval(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
        selectedItemIds: selected,
      });
      expect(backupFailed.status).toBe("rejected");
      if (backupFailed.status === "rejected") expect(backupFailed.issues[0]?.code).toBe("BACKUP_INTEGRITY");
      expect(await fingerprint(source.db)).toBe(before);
    } finally {
      await source.cleanup();
    }
  });

  it("removes a trashed dependent and restores the cited record without restoring the pin", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series, prefix } = await seedSeries(source.db);
      const { pin } = await addInboundPin(source.db, second.id, `rec_${prefix}_shared_one`);
      const trashed = await moveRecordToTrash(source.db, first.id, `rec_${prefix}_shared_one`, false);
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      const item = preview.items.find((row) => row.class === "blocking" && row.dependentId === pin.id);
      expect(item?.trashed).toBe(true);
      const result = await applyReviewedDependentRemoval(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
        selectedItemIds: [item!.id],
      });
      expect(result.status).toBe("applied");
      expect(await source.db.worldMapPin.findUnique({ where: { id: pin.id } })).toBeNull();
      expect((await source.db.record.findUniqueOrThrow({ where: { id: `rec_${prefix}_shared_one` } })).trashedAt).not.toBeNull();
      await restoreRecordsFromTrash(source.db, first.id, trashed.batchId);
      const restored = await source.db.record.findUniqueOrThrow({ where: { id: `rec_${prefix}_shared_one` } });
      expect(restored.trashedAt).toBeNull();
      expect(restored.id).toBe(`rec_${prefix}_shared_one`);
      expect(await source.db.worldMapPin.findUnique({ where: { id: pin.id } })).toBeNull();
    } finally {
      await source.cleanup();
    }
  });

  it("refuses foreign, trashed, and non-member removal, and still removes when the retired switch is off", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series, prefix } = await seedSeries(source.db);
      const { pin } = await addInboundPin(source.db, second.id, `rec_${prefix}_shared_one`);
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      const item = preview.items.find((row) => row.class === "blocking" && row.dependentId === pin.id)!;
      const before = await fingerprint(source.db);
      const foreign = await applyReviewedDependentRemoval(source.db, {
        workspaceId: "wsp_other",
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
        selectedItemIds: [item.id],
      });
      expect(foreign.status).toBe("rejected");

      const trashPreview = await previewTrashSeries(source.db, { workspaceId: workspace.id, seriesId: series.id });
      expect(trashPreview.status).toBe("ready");
      if (trashPreview.status === "ready") {
        await applySeriesTrash(source.db, {
          operation: "trash",
          workspaceId: workspace.id,
          seriesId: series.id,
          previewToken: trashPreview.preview.previewToken,
          confirmed: true,
        });
      }
      const trashedSeries = await applyReviewedDependentRemoval(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
        selectedItemIds: [item.id],
      });
      expect(trashedSeries.status).toBe("rejected");
      expect(await source.db.worldMapPin.findUnique({ where: { id: pin.id } })).not.toBeNull();

      const other = await seedSeries(source.db, { prefix: "resolve_b" });
      await trashProject(source.db, { projectId: other.first.id, actor: "author" });
      const trashedBook = await applyReviewedDependentRemoval(source.db, {
        workspaceId: other.workspace.id,
        seriesId: other.series.id,
        projectId: other.first.id,
        previewToken: preview.previewToken,
        confirmed: true,
        selectedItemIds: [item.id],
      });
      expect(trashedBook.status).toBe("rejected");

      const live = await seedSeries(source.db, { prefix: "resolve_c" });
      const livePin = await addInboundPin(source.db, live.second.id, `rec_${live.prefix}_shared_one`);
      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "off");
      const livePreview = await readyPreview(source.db, live.workspace.id, live.series.id, live.first.id);
      const liveItem = livePreview.items.find((row) => row.class === "blocking" && row.dependentId === livePin.pin.id)!;
      const readerOff = await applyReviewedDependentRemoval(source.db, {
        workspaceId: live.workspace.id,
        seriesId: live.series.id,
        projectId: live.first.id,
        previewToken: livePreview.previewToken,
        confirmed: true,
        selectedItemIds: [liveItem.id],
      });
      expect(readerOff.status).toBe("applied");
      expect(await source.db.worldMapPin.findUnique({ where: { id: livePin.pin.id } })).toBeNull();
      expect(await fingerprint(source.db)).not.toBe(before);
      expect(await source.db.worldMapPin.findUnique({ where: { id: pin.id } })).not.toBeNull();
    } finally {
      await source.cleanup();
    }
  });

  it("works for manuscript-independent projects and restores a version 2 backup after removal and detach", async () => {
    const source = await createTestDb();
    const restored = await createTestDb();
    try {
      const { workspace, first, second, series, prefix } = await seedSeries(source.db, {
        manuscript: false,
        prefix: "resolve_world",
      });
      expect(await source.db.record.count({ where: { type: { in: ["manuscript_chapter", "manuscript_scene"] } } })).toBe(0);
      const { pin } = await addInboundPin(source.db, second.id, `rec_${prefix}_shared_one`);
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      const item = preview.items.find((row) => row.class === "blocking" && row.dependentId === pin.id)!;
      const removed = await applyReviewedDependentRemoval(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
        selectedItemIds: [item.id],
      });
      expect(removed.status).toBe("applied");
      const afterRemoval = await createWorkspaceBackup(source.db, workspace.id);
      expect(afterRemoval.formatVersion).toBe(2);
      const rebuilt = await readyPreview(source.db, workspace.id, series.id, first.id);
      const detach = await applyDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: rebuilt.previewToken,
        confirmed: true,
      });
      expect(detach.status).toBe("applied");
      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      const restore = await restoreWorkspaceBackup(restored.db, backup, { idStrategy: "preserve" });
      expect(restore.ok).toBe(true);
      expect(await restored.db.seriesMembership.findUnique({ where: { projectId: first.id } })).toBeNull();
      expect(await restored.db.worldMapPin.findUnique({ where: { id: pin.id } })).toBeNull();
      expect(await restored.db.record.findUnique({ where: { id: `rec_${prefix}_shared_one` } })).not.toBeNull();
    } finally {
      await source.cleanup();
      await restored.cleanup();
    }
  });

  it("does not offer same-book remaining-valid rows for this removal", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, series, prefix } = await seedSeries(source.db);
      await createRecord(source.db, first.id, {
        recordId: `rec_${prefix}_local_host`,
        type: "worldbuilding",
        title: "Local host",
        body: "",
        authorityStatus: "draft",
      });
      const [image] = await addRecordImages(
        source.db,
        first.id,
        `rec_${prefix}_local_host`,
        [{ filename: "local.png", bytes: makePng(16, 16) }],
        { confirmProtected: false },
      );
      const map = await createWorldMap(source.db, first.id, { title: "Local map", imageId: image.id });
      await addWorldMapPin(source.db, first.id, map.id, {
        recordId: `rec_${prefix}_shared_one`,
        xNorm: 0.3,
        yNorm: 0.3,
      });
      const preview = await readyPreview(source.db, workspace.id, series.id, first.id);
      const local = preview.items.find((item) => item.kind === "world_map_pin" && item.viewingProjectId === first.id);
      expect(local?.class).toBe("remaining_valid");
      const before = await fingerprint(source.db);
      const result = await applyReviewedDependentRemoval(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.previewToken,
        confirmed: true,
        selectedItemIds: [local!.id],
      });
      expect(result.status).toBe("rejected");
      expect(await fingerprint(source.db)).toBe(before);
    } finally {
      await source.cleanup();
    }
  });
});
