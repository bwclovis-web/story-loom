import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256, stableStringify } from "@/domain/json";
import type { Db } from "@/server/db";
import { createWorkspaceBackup } from "@/server/services/backupService";
import { addRecordCard, createBoard } from "@/server/services/boardService";
import { addRecordImages, resolveAvailableImage } from "@/server/services/imageService";
import { linkReference } from "@/server/services/linkService";
import { addPlaceRelation } from "@/server/services/placeRelationService";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import { addReadingPin } from "@/server/services/readingPinService";
import { createRecord, moveRecordToTrash } from "@/server/services/recordService";
import { resolveAvailableReference } from "@/server/services/seriesBibleService";
import { previewDetachFromSeries } from "@/server/services/seriesDetachPreviewService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { trashProject } from "@/server/services/trashService";
import { addWorldMapPin, createWorldMap } from "@/server/services/worldMapService";
import { createTestDb } from "../helpers";
import { makePng } from "../imageFixtures";

afterEach(() => {
  vi.unstubAllEnvs();
});

async function fingerprint(db: Db) {
  const [memberships, records, pins, cards, relations, audits] = await Promise.all([
    db.seriesMembership.findMany({ orderBy: { projectId: "asc" } }),
    db.record.findMany({
      orderBy: { id: "asc" },
      select: { id: true, projectId: true, currentRevision: true, body: true, title: true, worldScope: true, trashedAt: true },
    }),
    db.worldMapPin.findMany({ orderBy: { id: "asc" } }),
    db.boardCard.findMany({ orderBy: { id: "asc" } }),
    db.placeRelation.findMany({ orderBy: { id: "asc" } }),
    db.auditEntry.findMany({ orderBy: { id: "asc" }, select: { id: true, action: true } }),
  ]);
  return sha256(stableStringify({ memberships, records, pins, cards, relations, audits }));
}

async function seedSeries(db: Db) {
  vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
  const workspace = await createWorkspace(db, { id: "wsp_detach", name: "Detach Press" });
  const first = await createProject(db, { id: "prj_detach_one", workspaceId: workspace.id, title: "First Ledger" });
  const second = await createProject(db, { id: "prj_detach_two", workspaceId: workspace.id, title: "Second Ledger" });
  const series = await createSeries(db, { id: "ser_detach", workspaceId: workspace.id, name: "Detach Cycle" });
  await createSeriesMembership(db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
  await createSeriesMembership(db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });
  await createRecord(db, first.id, {
    recordId: "rec_detach_shared_one",
    type: "worldbuilding",
    title: "Shared Harbor",
    body: "A quay.",
    authorityStatus: "draft",
    worldScope: "series",
  });
  await createRecord(db, second.id, {
    recordId: "rec_detach_shared_two",
    type: "worldbuilding",
    title: "Shared Light",
    body: "A lamp.",
    authorityStatus: "draft",
    worldScope: "series",
  });
  await createRecord(db, first.id, {
    recordId: "rec_detach_local",
    type: "worldbuilding",
    title: "Local Well",
    body: "A well.",
    authorityStatus: "draft",
    worldScope: "book",
  });
  await createRecord(db, first.id, {
    recordId: "rec_detach_chapter",
    type: "manuscript_chapter",
    title: "Chapter 1",
    body: "The quay was quiet.",
    authorityStatus: "draft",
  });
  return { workspace, first, second, series };
}

describe("series detach preview WP7c", () => {
  it("returns a deterministic read-only preview and matches the sibling resolver", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series } = await seedSeries(source.db);
      const before = await fingerprint(source.db);
      const firstPreview = await previewDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
      });
      const secondPreview = await previewDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
      });
      expect(firstPreview.status).toBe("ready");
      expect(secondPreview.status).toBe("ready");
      if (firstPreview.status !== "ready" || secondPreview.status !== "ready") return;
      expect(firstPreview.preview.previewToken).toBe(secondPreview.preview.previewToken);
      expect(firstPreview.preview.writesNothing).toBe(true);
      expect(firstPreview.preview.siblingProjectIds).toEqual(
        (await listSeriesBookProjects(source.db, first.id)).map((book) => book.id).sort(),
      );
      expect(await resolveAvailableReference(source.db, second.id, "rec_detach_shared_one")).not.toBeNull();
      expect(
        firstPreview.preview.items.some(
          (item) =>
            item.class === "author_decision" &&
            item.recordId === "rec_detach_shared_one" &&
            item.viewingProjectId === second.id &&
            item.storedScope === "series" &&
            item.currentAvailable === true &&
            item.hypotheticalAvailable === false,
        ),
      ).toBe(true);
      expect(firstPreview.preview.futureChoices.find((choice) => choice.id === "move_to_book")?.available).toBe(false);
      expect(firstPreview.preview.futureChoices.find((choice) => choice.id === "leave_shared")?.available).toBe(false);
      expect(await fingerprint(source.db)).toBe(before);
    } finally {
      await source.cleanup();
    }
  });

  it("classifies inbound and outbound cross-book dependents as blocking and same-book links as valid", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series } = await seedSeries(source.db);
      await createRecord(source.db, second.id, {
        recordId: "rec_detach_map_host",
        type: "worldbuilding",
        title: "Map host",
        body: "",
        authorityStatus: "draft",
      });
      const [secondImage] = await addRecordImages(
        source.db,
        second.id,
        "rec_detach_map_host",
        [{ filename: "coast.png", bytes: makePng(16, 16) }],
        { confirmProtected: false },
      );
      const inboundMap = await createWorldMap(source.db, second.id, { title: "Coast", imageId: secondImage.id });
      const inboundPin = await addWorldMapPin(source.db, second.id, inboundMap.id, {
        recordId: "rec_detach_shared_one",
        xNorm: 0.2,
        yNorm: 0.3,
      });
      const board = await createBoard(source.db, second.id, { title: "Board", templateKey: "blank" });
      const inboundCard = await addRecordCard(source.db, second.id, board.id, {
        recordId: "rec_detach_shared_one",
        x: 10,
        y: 10,
      });

      await createRecord(source.db, first.id, {
        recordId: "rec_detach_first_host",
        type: "worldbuilding",
        title: "First host",
        body: "",
        authorityStatus: "draft",
      });
      const [firstImage] = await addRecordImages(
        source.db,
        first.id,
        "rec_detach_first_host",
        [{ filename: "harbor.png", bytes: makePng(16, 16) }],
        { confirmProtected: false },
      );
      const outboundMap = await createWorldMap(source.db, first.id, { title: "Harbor", imageId: firstImage.id });
      const outboundPin = await addWorldMapPin(source.db, first.id, outboundMap.id, {
        recordId: "rec_detach_shared_two",
        xNorm: 0.4,
        yNorm: 0.5,
      });
      const samePin = await addWorldMapPin(source.db, first.id, outboundMap.id, {
        recordId: "rec_detach_local",
        xNorm: 0.6,
        yNorm: 0.7,
      });
      await addPlaceRelation(source.db, first.id, {
        fromRecordId: "rec_detach_shared_one",
        toRecordId: "rec_detach_shared_two",
        kind: "part_of",
        scope: "series",
      });
      await linkReference(source.db, first.id, "rec_detach_chapter", "rec_detach_local");
      await addReadingPin(source.db, first.id, "", "rec_detach_local");

      const preview = await previewDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
      });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") return;

      const blockingIds = preview.preview.items.filter((item) => item.class === "blocking").map((item) => item.dependentId);
      expect(blockingIds).toEqual(expect.arrayContaining([inboundPin.id, inboundCard.id, outboundPin.id]));
      expect(preview.preview.items.some((item) => item.class === "blocking" && item.kind === "place_relation")).toBe(true);
      expect(preview.preview.items.some((item) => item.dependentId === samePin.id && item.class === "remaining_valid")).toBe(
        true,
      );
      expect(preview.preview.items.some((item) => item.kind === "record_link" && item.class === "remaining_valid")).toBe(true);
      expect(preview.preview.items.some((item) => item.kind === "reading_pin" && item.class === "blocking")).toBe(false);
      expect(preview.preview.items.filter((item) => item.class === "blocking" && item.kind === "record_link")).toEqual([]);

      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      await source.db.seriesMembership.delete({ where: { projectId: first.id } });
      await expect(createWorkspaceBackup(source.db, workspace.id)).rejects.toThrow(/without a shared series membership/);
    } finally {
      await source.cleanup();
    }
  });

  it("keeps a same-book series restorable after a simulated membership removal", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, series } = await seedSeries(source.db);
      await createRecord(source.db, first.id, {
        recordId: "rec_detach_same_host",
        type: "worldbuilding",
        title: "Same host",
        body: "",
        authorityStatus: "draft",
      });
      const [image] = await addRecordImages(
        source.db,
        first.id,
        "rec_detach_same_host",
        [{ filename: "same.png", bytes: makePng(16, 16) }],
        { confirmProtected: false },
      );
      const map = await createWorldMap(source.db, first.id, { title: "Same", imageId: image.id });
      await addWorldMapPin(source.db, first.id, map.id, { recordId: "rec_detach_shared_one", xNorm: 0.3, yNorm: 0.3 });
      await linkReference(source.db, first.id, "rec_detach_chapter", "rec_detach_shared_one");

      const preview = await previewDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
      });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") return;
      expect(preview.preview.items.filter((item) => item.class === "blocking")).toEqual([]);

      await source.db.seriesMembership.delete({ where: { projectId: first.id } });
      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
    } finally {
      await source.cleanup();
    }
  });


  it("includes a trashed shared record when a remaining pin would break backup consistency", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series } = await seedSeries(source.db);
      await createRecord(source.db, second.id, {
        recordId: "rec_detach_trash_host",
        type: "worldbuilding",
        title: "Trash host",
        body: "",
        authorityStatus: "draft",
      });
      const [image] = await addRecordImages(
        source.db,
        second.id,
        "rec_detach_trash_host",
        [{ filename: "trash.png", bytes: makePng(16, 16) }],
        { confirmProtected: false },
      );
      const map = await createWorldMap(source.db, second.id, { title: "Trash coast", imageId: image.id });
      const pin = await addWorldMapPin(source.db, second.id, map.id, {
        recordId: "rec_detach_shared_one",
        xNorm: 0.2,
        yNorm: 0.2,
      });
      await moveRecordToTrash(source.db, first.id, "rec_detach_shared_one", false);

      const preview = await previewDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
      });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") return;
      const blocking = preview.preview.items.find((item) => item.dependentId === pin.id);
      expect(blocking?.class).toBe("blocking");
      expect(blocking?.trashed).toBe(true);
      expect(await resolveAvailableReference(source.db, second.id, "rec_detach_shared_one")).toBeNull();
    } finally {
      await source.cleanup();
    }
  });

  it("matches hypothetical availability to the resolver after membership ends", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series } = await seedSeries(source.db);
      const preview = await previewDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
      });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") return;
      const row = preview.preview.availability.find(
        (item) => item.recordId === "rec_detach_shared_one" && item.viewingProjectId === second.id,
      );
      expect(row?.currentAvailable).toBe(true);
      expect(row?.hypotheticalAvailable).toBe(false);

      await source.db.seriesMembership.delete({ where: { projectId: first.id } });
      expect(Boolean(await resolveAvailableReference(source.db, second.id, "rec_detach_shared_one"))).toBe(
        row?.hypotheticalAvailable,
      );
      expect(Boolean(await resolveAvailableReference(source.db, first.id, "rec_detach_shared_one"))).toBe(true);
      expect(Boolean(await resolveAvailableReference(source.db, first.id, "rec_detach_shared_two"))).toBe(false);
    } finally {
      await source.cleanup();
    }
  });

  it("refuses a foreign workspace, a trashed series, a trashed book, and a standalone book", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, series } = await seedSeries(source.db);
      const other = await createWorkspace(source.db, { id: "wsp_detach_other", name: "Other Press" });
      await expect(
        previewDetachFromSeries(source.db, { workspaceId: other.id, seriesId: series.id, projectId: first.id }),
      ).rejects.toThrow(/not found/);

      const standalone = await createProject(source.db, {
        id: "prj_detach_alone",
        workspaceId: workspace.id,
        title: "Alone",
      });
      const standalonePreview = await previewDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: standalone.id,
      });
      expect(standalonePreview.status).toBe("rejected");

      await trashProject(source.db, { projectId: first.id, actor: "author" });
      const trashedBook = await previewDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
      });
      expect(trashedBook.status).toBe("rejected");

      await source.db.series.update({ where: { id: series.id }, data: { trashedAt: new Date() } });
      const trashedSeries = await previewDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
      });
      expect(trashedSeries.status).toBe("rejected");
    } finally {
      await source.cleanup();
    }
  });

  it("changes the preview token when a dependent row changes", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series } = await seedSeries(source.db);
      const before = await previewDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
      });
      await createRecord(source.db, second.id, {
        recordId: "rec_detach_token_host",
        type: "worldbuilding",
        title: "Token host",
        body: "",
        authorityStatus: "draft",
      });
      const [image] = await addRecordImages(
        source.db,
        second.id,
        "rec_detach_token_host",
        [{ filename: "token.png", bytes: makePng(16, 16) }],
        { confirmProtected: false },
      );
      const map = await createWorldMap(source.db, second.id, { title: "Token", imageId: image.id });
      await addWorldMapPin(source.db, second.id, map.id, {
        recordId: "rec_detach_shared_one",
        xNorm: 0.1,
        yNorm: 0.1,
      });
      const after = await previewDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
      });
      expect(before.status).toBe("ready");
      expect(after.status).toBe("ready");
      if (before.status !== "ready" || after.status !== "ready") return;
      expect(after.preview.previewToken).not.toBe(before.preview.previewToken);
    } finally {
      await source.cleanup();
    }
  });

  it("covers a sibling map image hosted on a leaving-book shared record", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series } = await seedSeries(source.db);
      const [image] = await addRecordImages(
        source.db,
        first.id,
        "rec_detach_shared_one",
        [{ filename: "shared.png", bytes: makePng(16, 16) }],
        { confirmProtected: false },
      );
      expect(await resolveAvailableImage(source.db, second.id, image.id)).not.toBeNull();
      const map = await createWorldMap(source.db, second.id, { title: "Shared image map", imageId: image.id });
      const preview = await previewDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
      });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") return;
      expect(
        preview.preview.items.some(
          (item) => item.class === "blocking" && item.kind === "world_map_image" && item.dependentId === map.id,
        ),
      ).toBe(true);
    } finally {
      await source.cleanup();
    }
  });
});
