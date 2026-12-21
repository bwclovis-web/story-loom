import { afterEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/server/db";
import { addImageCard, addRecordCard, createBoard } from "@/server/services/boardService";
import { addRecordImages } from "@/server/services/imageService";
import { linkReference } from "@/server/services/linkService";
import { addPlaceRelation } from "@/server/services/placeRelationService";
import { createProject, createWorkspace } from "@/server/services/projectService";
import { addReadingPin } from "@/server/services/readingPinService";
import { addRecordRelation } from "@/server/services/recordRelationService";
import { createRecord, setProtection, updateRecord } from "@/server/services/recordService";
import { applyReferenceCopy, previewReferenceCopy } from "@/server/services/referenceCopyService";
import {
  applyReferenceRemap,
  listLiveReferenceCopies,
  previewReferenceRemap,
} from "@/server/services/referenceRemapService";
import { addWorldMapPin, createWorldMap } from "@/server/services/worldMapService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { createTestDb } from "../helpers";
import { makePng } from "../imageFixtures";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function copyInto(
  db: Db,
  viewingProjectId: string,
  sourceRecordId: string,
  destinationProjectId: string,
  rename?: string,
) {
  const previewed = await previewReferenceCopy(db, {
    viewingProjectId,
    sourceRecordIds: [sourceRecordId],
    destinationProjectIds: [destinationProjectId],
    renames: rename ? { [`${sourceRecordId}::${destinationProjectId}`]: rename } : undefined,
  });
  expect(previewed.status).toBe("ready");
  if (previewed.status !== "ready") throw new Error("copy preview failed");
  const copied = await applyReferenceCopy(db, {
    viewingProjectId,
    sourceRecordIds: [sourceRecordId],
    destinationProjectIds: [destinationProjectId],
    renames: rename ? { [`${sourceRecordId}::${destinationProjectId}`]: rename } : undefined,
    previewToken: previewed.preview.previewToken,
    confirmed: true,
  });
  expect(copied.status).toBe("applied");
  if (copied.status !== "applied") throw new Error("copy failed");
  return copied.copies[0]!.recordId;
}

async function seedCopy(db: Db) {
  const workspace = await createWorkspace(db, { id: "wsp_remap", name: "Remap Press" });
  const source = await createProject(db, { id: "prj_remap_source", workspaceId: workspace.id, title: "Source Book" });
  const destination = await createProject(db, {
    id: "prj_remap_dest",
    workspaceId: workspace.id,
    title: "Destination Book",
  });
  await createRecord(db, source.id, {
    recordId: "rec_remap_source",
    type: "worldbuilding",
    title: "Harbor Bell",
    body: "A bronze bell over the quay.",
    authorityStatus: "approved",
    worldScope: "book",
  });
  await createRecord(db, source.id, {
    recordId: "rec_remap_chapter",
    type: "manuscript_chapter",
    title: "Chapter 1",
    body: "The bell rang.",
    authorityStatus: "draft",
  });
  await linkReference(db, source.id, "rec_remap_chapter", "rec_remap_source");
  await addReadingPin(db, source.id, "", "rec_remap_source");
  const copyId = await copyInto(db, source.id, "rec_remap_source", destination.id);
  return { workspace, source, destination, copyId };
}

async function seedSameBook(db: Db, options?: { image?: boolean }) {
  const workspace = await createWorkspace(db, { id: "wsp_remap_same", name: "Same Press" });
  const book = await createProject(db, {
    id: "prj_remap_same",
    workspaceId: workspace.id,
    title: "Same Book",
  });
  await createRecord(db, book.id, {
    recordId: "rec_remap_same_source",
    type: "worldbuilding",
    title: "Harbor Bell",
    body: "A bronze bell over the quay.",
    fields: { kind: "place" },
    authorityStatus: "approved",
  });
  await createRecord(db, book.id, {
    recordId: "rec_remap_same_other",
    type: "worldbuilding",
    title: "Quay Lamp",
    body: "A lamp.",
    fields: { kind: "place" },
    authorityStatus: "approved",
  });
  await createRecord(db, book.id, {
    recordId: "rec_remap_same_chapter",
    type: "manuscript_chapter",
    title: "Chapter 1",
    body: "The bell rang.",
    authorityStatus: "draft",
  });
  let imageId: string | undefined;
  if (options?.image) {
    const [image] = await addRecordImages(
      db,
      book.id,
      "rec_remap_same_source",
      [{ filename: "bell.png", bytes: makePng(8, 8) }],
      { confirmProtected: false },
    );
    imageId = image!.id;
  }
  const copyId = await copyInto(db, book.id, "rec_remap_same_source", book.id, "Harbor Bell Copy");
  return { workspace, book, copyId, imageId };
}

async function previewReady(
  db: Db,
  viewingProjectId: string,
  sourceRecordId: string,
  copyRecordId: string,
  dependentIds: string[] = [],
) {
  const preview = await previewReferenceRemap(db, {
    viewingProjectId,
    sourceRecordId,
    copyRecordId,
    dependentIds,
  });
  expect(preview.status).toBe("ready");
  if (preview.status !== "ready") throw new Error("preview failed");
  return preview.preview;
}

async function applySelected(
  db: Db,
  viewingProjectId: string,
  sourceRecordId: string,
  copyRecordId: string,
  dependentIds: string[],
) {
  const preview = await previewReady(db, viewingProjectId, sourceRecordId, copyRecordId, dependentIds);
  return applyReferenceRemap(db, {
    viewingProjectId,
    sourceRecordId,
    copyRecordId,
    dependentIds,
    previewToken: preview.previewToken,
    confirmed: true,
  });
}

describe("reviewed dependency remapping", () => {
  it("previews without writing and keeps dependents on the source by default", async () => {
    const sourceDb = await createTestDb();
    try {
      const { source, copyId } = await seedCopy(sourceDb.db);
      const preview = await previewReferenceRemap(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordId: "rec_remap_source",
        copyRecordId: copyId,
        dependentIds: [],
      });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") throw new Error("preview failed");
      expect(preview.preview.writesNothing).toBe(true);
      const link = await sourceDb.db.recordLink.findFirst({ where: { toRecordId: "rec_remap_source" } });
      expect(link).not.toBeNull();
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses remapping a source-book manuscript link onto a copy that lives in another book", async () => {
    const sourceDb = await createTestDb();
    try {
      const { source, copyId } = await seedCopy(sourceDb.db);
      const preview = await previewReferenceRemap(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordId: "rec_remap_source",
        copyRecordId: copyId,
        dependentIds: [],
      });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") throw new Error("preview failed");
      const link = preview.preview.dependents.find((row) => row.kind === "manuscript_link");
      expect(link?.available).toBe(false);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("remaps a same-book manuscript link onto a same-book copy", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId } = await seedSameBook(sourceDb.db);
      await linkReference(sourceDb.db, book.id, "rec_remap_same_chapter", "rec_remap_same_source");
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const link = preview.dependents.find((row) => row.kind === "manuscript_link");
      expect(link?.available).toBe(true);
      const result = await applySelected(sourceDb.db, book.id, "rec_remap_same_source", copyId, [link!.id]);
      expect(result.status).toBe("applied");
      const remapped = await sourceDb.db.recordLink.findFirst({ where: { fromRecordId: "rec_remap_same_chapter" } });
      expect(remapped?.toRecordId).toBe(copyId);
      const sourceRecord = await sourceDb.db.record.findUnique({ where: { id: "rec_remap_same_source" } });
      expect(sourceRecord?.body).toBe("A bronze bell over the quay.");
      const chapter = await sourceDb.db.record.findUnique({ where: { id: "rec_remap_same_chapter" } });
      expect(chapter?.body).toBe("The bell rang.");
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses remapping onto a record that is not a live copy of the source", async () => {
    const sourceDb = await createTestDb();
    try {
      const { source, destination } = await seedCopy(sourceDb.db);
      await createRecord(sourceDb.db, destination.id, {
        recordId: "rec_not_a_copy",
        type: "worldbuilding",
        title: "Other",
        body: "",
        authorityStatus: "draft",
      });
      const preview = await previewReferenceRemap(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordId: "rec_remap_source",
        copyRecordId: "rec_not_a_copy",
        dependentIds: [],
      });
      expect(preview.status).toBe("rejected");
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses apply without confirmation", async () => {
    const sourceDb = await createTestDb();
    try {
      const { source, copyId } = await seedCopy(sourceDb.db);
      const preview = await previewReferenceRemap(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordId: "rec_remap_source",
        copyRecordId: copyId,
        dependentIds: [],
      });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") throw new Error("preview failed");
      const result = await applyReferenceRemap(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordId: "rec_remap_source",
        copyRecordId: copyId,
        dependentIds: preview.preview.dependents.filter((row) => row.supported).map((row) => row.id),
        previewToken: preview.preview.previewToken,
        confirmed: false,
      });
      expect(result.status).toBe("rejected");
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("remaps a same-book reading pin onto the copy", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId } = await seedSameBook(sourceDb.db);
      const pin = await addReadingPin(sourceDb.db, book.id, "", "rec_remap_same_source");
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const dependent = preview.dependents.find((row) => row.kind === "reading_pin" && row.dependentId === pin.pinId);
      expect(dependent?.available).toBe(true);
      const result = await applySelected(sourceDb.db, book.id, "rec_remap_same_source", copyId, [dependent!.id]);
      expect(result.status).toBe("applied");
      expect((await sourceDb.db.readingPin.findUnique({ where: { id: pin.pinId } }))?.recordId).toBe(copyId);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("remaps a map pin onto the copy", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId, imageId } = await seedSameBook(sourceDb.db, { image: true });
      const map = await createWorldMap(sourceDb.db, book.id, { title: "Harbor chart", imageId: imageId! });
      const pin = await addWorldMapPin(sourceDb.db, book.id, map.id, {
        recordId: "rec_remap_same_source",
        xNorm: 0.4,
        yNorm: 0.4,
      });
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const dependent = preview.dependents.find((row) => row.kind === "world_map_pin" && row.dependentId === pin.id);
      expect(dependent?.available).toBe(true);
      const result = await applySelected(sourceDb.db, book.id, "rec_remap_same_source", copyId, [dependent!.id]);
      expect(result.status).toBe("applied");
      expect((await sourceDb.db.worldMapPin.findUnique({ where: { id: pin.id } }))?.recordId).toBe(copyId);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("remaps a board card onto the copy", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId } = await seedSameBook(sourceDb.db);
      const board = await createBoard(sourceDb.db, book.id, { title: "Harbor board", templateKey: "blank" });
      const card = await addRecordCard(sourceDb.db, book.id, board.id, {
        recordId: "rec_remap_same_source",
        x: 8,
        y: 8,
      });
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const dependent = preview.dependents.find((row) => row.kind === "board_card" && row.dependentId === card.id);
      expect(dependent?.available).toBe(true);
      const result = await applySelected(sourceDb.db, book.id, "rec_remap_same_source", copyId, [dependent!.id]);
      expect(result.status).toBe("applied");
      expect((await sourceDb.db.boardCard.findUnique({ where: { id: card.id } }))?.recordId).toBe(copyId);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("remaps a board-card image onto the matching copied image", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId, imageId } = await seedSameBook(sourceDb.db, { image: true });
      const board = await createBoard(sourceDb.db, book.id, { title: "Image board", templateKey: "blank" });
      const card = await addImageCard(sourceDb.db, book.id, board.id, { imageId: imageId!, x: 8, y: 8 });
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const imageDependent = preview.dependents.find((row) => row.kind === "board_card_image" && row.dependentId === card.id);
      const recordDependent = preview.dependents.find((row) => row.kind === "board_card" && row.dependentId === card.id);
      expect(imageDependent?.available).toBe(true);
      const selected = [imageDependent!.id, ...(recordDependent ? [recordDependent.id] : [])];
      const result = await applySelected(sourceDb.db, book.id, "rec_remap_same_source", copyId, selected);
      expect(result.status).toBe("applied");
      const remapped = await sourceDb.db.boardCard.findUnique({ where: { id: card.id } });
      expect(remapped?.imageId).toBe(imageDependent!.proposedId);
      expect(remapped?.imageId).not.toBe(imageId);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("remaps a map image onto the matching copied image and keeps the association", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId, imageId } = await seedSameBook(sourceDb.db, { image: true });
      const map = await createWorldMap(sourceDb.db, book.id, { title: "Harbor chart", imageId: imageId! });
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const dependent = preview.dependents.find((row) => row.kind === "world_map_image" && row.dependentId === map.id);
      expect(dependent?.available).toBe(true);
      const result = await applySelected(sourceDb.db, book.id, "rec_remap_same_source", copyId, [dependent!.id]);
      expect(result.status).toBe("applied");
      const remapped = await sourceDb.db.worldMap.findUnique({ where: { id: map.id } });
      expect(remapped?.imageId).toBe(dependent!.proposedId);
      expect(remapped?.imageId).toBeTruthy();
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses a map-image remap when the matching copied image is missing", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId } = await seedSameBook(sourceDb.db);
      const [later] = await addRecordImages(
        sourceDb.db,
        book.id,
        "rec_remap_same_source",
        [{ filename: "later.png", bytes: makePng(6, 6) }],
        { confirmProtected: false },
      );
      const map = await createWorldMap(sourceDb.db, book.id, { title: "Later chart", imageId: later!.id });
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const dependent = preview.dependents.find((row) => row.kind === "world_map_image" && row.dependentId === map.id);
      expect(dependent?.available).toBe(false);
      const blocked = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId, [dependent!.id]);
      expect(blocked.canApply).toBe(false);
      const result = await applyReferenceRemap(sourceDb.db, {
        viewingProjectId: book.id,
        sourceRecordId: "rec_remap_same_source",
        copyRecordId: copyId,
        dependentIds: [dependent!.id],
        previewToken: blocked.previewToken,
        confirmed: true,
      });
      expect(result.status).toBe("rejected");
      expect((await sourceDb.db.worldMap.findUnique({ where: { id: map.id } }))?.imageId).toBe(later!.id);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("remaps a place relation onto the copy", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId } = await seedSameBook(sourceDb.db);
      const relation = await addPlaceRelation(sourceDb.db, book.id, {
        fromRecordId: "rec_remap_same_source",
        toRecordId: "rec_remap_same_other",
        kind: "part_of",
      });
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const dependent = preview.dependents.find((row) => row.kind === "place_relation" && row.dependentId === relation.id);
      expect(dependent?.available).toBe(true);
      const result = await applySelected(sourceDb.db, book.id, "rec_remap_same_source", copyId, [dependent!.id]);
      expect(result.status).toBe("applied");
      expect((await sourceDb.db.placeRelation.findUnique({ where: { id: relation.id } }))?.fromRecordId).toBe(copyId);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("keeps a book-scoped relation remappable onto a book-scoped copy", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId } = await seedSameBook(sourceDb.db);
      const relation = await addRecordRelation(sourceDb.db, book.id, {
        fromRecordId: "rec_remap_same_source",
        toRecordId: "rec_remap_same_other",
        kind: "allied_with",
        scope: "book",
      });
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const dependent = preview.dependents.find((row) => row.kind === "record_relation" && row.dependentId === relation.id);
      expect(dependent?.available).toBe(true);
      expect(dependent?.explanation).toMatch(/can cite the copy/);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses a series-scoped record relation remap onto a book-scoped copy", async () => {
    const sourceDb = await createTestDb();
    try {
      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
      const workspace = await createWorkspace(sourceDb.db, { id: "wsp_remap_series", name: "Series Remap Press" });
      const book = await createProject(sourceDb.db, {
        id: "prj_remap_series",
        workspaceId: workspace.id,
        title: "Series Remap Book",
      });
      const series = await createSeries(sourceDb.db, {
        id: "ser_remap_series",
        workspaceId: workspace.id,
        name: "Remap Cycle",
      });
      await createSeriesMembership(sourceDb.db, { seriesId: series.id, projectId: book.id, seriesPosition: 1 });
      await createRecord(sourceDb.db, book.id, {
        recordId: "rec_remap_series_source",
        type: "worldbuilding",
        title: "Shared Harbor",
        body: "A quay.",
        fields: { kind: "place" },
        authorityStatus: "approved",
        worldScope: "series",
      });
      await createRecord(sourceDb.db, book.id, {
        recordId: "rec_remap_series_peer",
        type: "worldbuilding",
        title: "Shared Lamp",
        body: "A lamp.",
        fields: { kind: "place" },
        authorityStatus: "approved",
        worldScope: "series",
      });
      const relation = await addRecordRelation(sourceDb.db, book.id, {
        fromRecordId: "rec_remap_series_source",
        toRecordId: "rec_remap_series_peer",
        kind: "allied_with",
        scope: "series",
      });
      const copyId = await copyInto(sourceDb.db, book.id, "rec_remap_series_source", book.id, "Shared Harbor Copy");
      const copy = await sourceDb.db.record.findUnique({ where: { id: copyId } });
      expect(copy?.worldScope).toBe("book");
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_series_source", copyId);
      const dependent = preview.dependents.find((row) => row.kind === "record_relation" && row.dependentId === relation.id);
      expect(dependent?.available).toBe(false);
      expect(dependent?.blocking).toBe(true);
      expect(dependent?.explanation).toMatch(/series-scoped and can remap only when the copy is shared with the whole series/);
      expect(dependent?.explanation).toMatch(/not series-shared/);
      const blocked = await previewReady(sourceDb.db, book.id, "rec_remap_series_source", copyId, [dependent!.id]);
      expect(blocked.canApply).toBe(false);
      const result = await applyReferenceRemap(sourceDb.db, {
        viewingProjectId: book.id,
        sourceRecordId: "rec_remap_series_source",
        copyRecordId: copyId,
        dependentIds: [dependent!.id],
        previewToken: blocked.previewToken,
        confirmed: true,
      });
      expect(result.status).toBe("rejected");
      expect((await sourceDb.db.recordRelation.findUnique({ where: { id: relation.id } }))?.fromRecordId).toBe(
        "rec_remap_series_source",
      );
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses a series-scoped place relation remap onto a book-scoped copy", async () => {
    const sourceDb = await createTestDb();
    try {
      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
      const workspace = await createWorkspace(sourceDb.db, { id: "wsp_remap_place_series", name: "Place Remap Press" });
      const book = await createProject(sourceDb.db, {
        id: "prj_remap_place_series",
        workspaceId: workspace.id,
        title: "Place Remap Book",
      });
      const series = await createSeries(sourceDb.db, {
        id: "ser_remap_place_series",
        workspaceId: workspace.id,
        name: "Place Remap Cycle",
      });
      await createSeriesMembership(sourceDb.db, { seriesId: series.id, projectId: book.id, seriesPosition: 1 });
      await createRecord(sourceDb.db, book.id, {
        recordId: "rec_remap_place_source",
        type: "worldbuilding",
        title: "Shared Quay",
        body: "A quay.",
        fields: { kind: "place" },
        authorityStatus: "approved",
        worldScope: "series",
      });
      await createRecord(sourceDb.db, book.id, {
        recordId: "rec_remap_place_peer",
        type: "worldbuilding",
        title: "Shared Pier",
        body: "A pier.",
        fields: { kind: "place" },
        authorityStatus: "approved",
        worldScope: "series",
      });
      const relation = await addPlaceRelation(sourceDb.db, book.id, {
        fromRecordId: "rec_remap_place_source",
        toRecordId: "rec_remap_place_peer",
        kind: "part_of",
        scope: "series",
      });
      const copyId = await copyInto(sourceDb.db, book.id, "rec_remap_place_source", book.id, "Shared Quay Copy");
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_place_source", copyId);
      const dependent = preview.dependents.find((row) => row.kind === "place_relation" && row.dependentId === relation.id);
      expect(dependent?.available).toBe(false);
      expect(dependent?.explanation).toMatch(/not series-shared/);
      const blocked = await previewReady(sourceDb.db, book.id, "rec_remap_place_source", copyId, [dependent!.id]);
      expect(blocked.canApply).toBe(false);
      const result = await applyReferenceRemap(sourceDb.db, {
        viewingProjectId: book.id,
        sourceRecordId: "rec_remap_place_source",
        copyRecordId: copyId,
        dependentIds: [dependent!.id],
        previewToken: blocked.previewToken,
        confirmed: true,
      });
      expect(result.status).toBe("rejected");
      expect((await sourceDb.db.placeRelation.findUnique({ where: { id: relation.id } }))?.fromRecordId).toBe(
        "rec_remap_place_source",
      );
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("remaps a record relation onto the copy", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId } = await seedSameBook(sourceDb.db);
      const relation = await addRecordRelation(sourceDb.db, book.id, {
        fromRecordId: "rec_remap_same_source",
        toRecordId: "rec_remap_same_other",
        kind: "allied_with",
      });
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const dependent = preview.dependents.find((row) => row.kind === "record_relation" && row.dependentId === relation.id);
      expect(dependent?.available).toBe(true);
      const result = await applySelected(sourceDb.db, book.id, "rec_remap_same_source", copyId, [dependent!.id]);
      expect(result.status).toBe("applied");
      expect((await sourceDb.db.recordRelation.findUnique({ where: { id: relation.id } }))?.fromRecordId).toBe(copyId);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("remaps structured-reference fields onto the copy", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId } = await seedSameBook(sourceDb.db);
      await updateRecord(sourceDb.db, book.id, {
        recordId: "rec_remap_same_other",
        expectedRevision: 1,
        fields: { kind: "place", referenceRecordId: "rec_remap_same_source" },
      });
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const dependent = preview.dependents.find(
        (row) => row.kind === "structured_field" && row.dependentId === "rec_remap_same_other",
      );
      expect(dependent?.available).toBe(true);
      const result = await applySelected(sourceDb.db, book.id, "rec_remap_same_source", copyId, [dependent!.id]);
      expect(result.status).toBe("applied");
      const updated = await sourceDb.db.record.findUnique({ where: { id: "rec_remap_same_other" } });
      expect(updated?.fields).toContain(copyId);
      expect(updated?.fields).not.toContain("rec_remap_same_source");
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses a partial remap of a grouped board card", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId, imageId } = await seedSameBook(sourceDb.db, { image: true });
      const board = await createBoard(sourceDb.db, book.id, { title: "Grouped board", templateKey: "blank" });
      const card = await addImageCard(sourceDb.db, book.id, board.id, { imageId: imageId!, x: 8, y: 8 });
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const recordDependent = preview.dependents.find((row) => row.kind === "board_card" && row.dependentId === card.id);
      expect(recordDependent).toBeTruthy();
      const blocked = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId, [recordDependent!.id]);
      expect(blocked.canApply).toBe(false);
      expect(blocked.blockers.some((row) => /both a record and an image/.test(row))).toBe(true);
      const result = await applyReferenceRemap(sourceDb.db, {
        viewingProjectId: book.id,
        sourceRecordId: "rec_remap_same_source",
        copyRecordId: copyId,
        dependentIds: [recordDependent!.id],
        previewToken: blocked.previewToken,
        confirmed: true,
      });
      expect(result.status).toBe("rejected");
      expect((await sourceDb.db.boardCard.findUnique({ where: { id: card.id } }))?.recordId).toBe("rec_remap_same_source");
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses a relationship remap that would create a self-link", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId } = await seedSameBook(sourceDb.db);
      const relation = await addRecordRelation(sourceDb.db, book.id, {
        fromRecordId: "rec_remap_same_source",
        toRecordId: copyId,
        kind: "allied_with",
      });
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const dependent = preview.dependents.find((row) => row.kind === "record_relation" && row.dependentId === relation.id);
      const result = await applySelected(sourceDb.db, book.id, "rec_remap_same_source", copyId, [dependent!.id]);
      expect(result.status).toBe("rejected");
      expect((await sourceDb.db.recordRelation.findUnique({ where: { id: relation.id } }))?.fromRecordId).toBe(
        "rec_remap_same_source",
      );
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses a relationship remap that would duplicate a stored relationship", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId } = await seedSameBook(sourceDb.db);
      await addRecordRelation(sourceDb.db, book.id, {
        fromRecordId: copyId,
        toRecordId: "rec_remap_same_other",
        kind: "allied_with",
      });
      const relation = await addRecordRelation(sourceDb.db, book.id, {
        fromRecordId: "rec_remap_same_source",
        toRecordId: "rec_remap_same_other",
        kind: "allied_with",
      });
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const dependent = preview.dependents.find((row) => row.kind === "record_relation" && row.dependentId === relation.id);
      const result = await applySelected(sourceDb.db, book.id, "rec_remap_same_source", copyId, [dependent!.id]);
      expect(result.status).toBe("rejected");
      expect((await sourceDb.db.recordRelation.findUnique({ where: { id: relation.id } }))?.fromRecordId).toBe(
        "rec_remap_same_source",
      );
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses structured-field remap on a protected record", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId } = await seedSameBook(sourceDb.db);
      await updateRecord(sourceDb.db, book.id, {
        recordId: "rec_remap_same_other",
        expectedRevision: 1,
        fields: { kind: "place", referenceRecordId: "rec_remap_same_source" },
      });
      await setProtection(sourceDb.db, book.id, "rec_remap_same_other", true);
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const dependent = preview.dependents.find(
        (row) => row.kind === "structured_field" && row.dependentId === "rec_remap_same_other",
      );
      expect(dependent?.available).toBe(false);
      const blocked = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId, [dependent!.id]);
      expect(blocked.canApply).toBe(false);
      const result = await applyReferenceRemap(sourceDb.db, {
        viewingProjectId: book.id,
        sourceRecordId: "rec_remap_same_source",
        copyRecordId: copyId,
        dependentIds: [dependent!.id],
        previewToken: blocked.previewToken,
        confirmed: true,
      });
      expect(result.status).toBe("rejected");
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("rolls back every selected dependent when one selected remap fails", async () => {
    const sourceDb = await createTestDb();
    try {
      const { book, copyId } = await seedSameBook(sourceDb.db);
      await linkReference(sourceDb.db, book.id, "rec_remap_same_chapter", "rec_remap_same_source");
      await addRecordRelation(sourceDb.db, book.id, {
        fromRecordId: copyId,
        toRecordId: "rec_remap_same_other",
        kind: "allied_with",
      });
      const relation = await addRecordRelation(sourceDb.db, book.id, {
        fromRecordId: "rec_remap_same_source",
        toRecordId: "rec_remap_same_other",
        kind: "allied_with",
      });
      const preview = await previewReady(sourceDb.db, book.id, "rec_remap_same_source", copyId);
      const link = preview.dependents.find((row) => row.kind === "manuscript_link");
      const dependent = preview.dependents.find((row) => row.kind === "record_relation" && row.dependentId === relation.id);
      const result = await applySelected(sourceDb.db, book.id, "rec_remap_same_source", copyId, [link!.id, dependent!.id]);
      expect(result.status).toBe("rejected");
      expect((await sourceDb.db.recordLink.findFirst({ where: { fromRecordId: "rec_remap_same_chapter" } }))?.toRecordId).toBe(
        "rec_remap_same_source",
      );
      expect((await sourceDb.db.recordRelation.findUnique({ where: { id: relation.id } }))?.fromRecordId).toBe(
        "rec_remap_same_source",
      );
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses a foreign-workspace source or copy without disclosing that reference", async () => {
    const sourceDb = await createTestDb();
    try {
      const { source, copyId } = await seedCopy(sourceDb.db);
      const foreignWorkspace = await createWorkspace(sourceDb.db, { id: "wsp_remap_foreign", name: "Foreign Press" });
      const foreignBook = await createProject(sourceDb.db, {
        id: "prj_remap_foreign",
        workspaceId: foreignWorkspace.id,
        title: "Foreign Book",
      });
      await createRecord(sourceDb.db, foreignBook.id, {
        recordId: "rec_remap_foreign",
        type: "worldbuilding",
        title: "Secret Harbor",
        body: "Hidden.",
        authorityStatus: "approved",
      });
      const foreignSource = await previewReferenceRemap(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordId: "rec_remap_foreign",
        copyRecordId: copyId,
        dependentIds: [],
      });
      expect(foreignSource.status).toBe("rejected");
      if (foreignSource.status !== "rejected") throw new Error("expected refusal");
      expect(foreignSource.issues.map((issue) => issue.message).join(" ")).not.toMatch(/Secret Harbor|Foreign Book/);

      const foreignCopy = await previewReferenceRemap(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordId: "rec_remap_source",
        copyRecordId: "rec_remap_foreign",
        dependentIds: [],
      });
      expect(foreignCopy.status).toBe("rejected");
      if (foreignCopy.status !== "rejected") throw new Error("expected refusal");
      expect(foreignCopy.issues.map((issue) => issue.message).join(" ")).not.toMatch(/Secret Harbor|Foreign Book/);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses an unavailable source reference", async () => {
    const sourceDb = await createTestDb();
    try {
      const { source, destination, copyId } = await seedCopy(sourceDb.db);
      await createRecord(sourceDb.db, destination.id, {
        recordId: "rec_remap_local_only",
        type: "worldbuilding",
        title: "Local Lantern",
        body: "Only this book.",
        authorityStatus: "approved",
        worldScope: "book",
      });
      const preview = await previewReferenceRemap(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordId: "rec_remap_local_only",
        copyRecordId: copyId,
        dependentIds: [],
      });
      expect(preview.status).toBe("rejected");
      if (preview.status !== "rejected") throw new Error("expected refusal");
      expect(preview.issues.map((issue) => issue.message).join(" ")).not.toMatch(/Local Lantern/);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses apply of a foreign-workspace source or copy without writing", async () => {
    const sourceDb = await createTestDb();
    try {
      const { source, copyId } = await seedCopy(sourceDb.db);
      const foreignWorkspace = await createWorkspace(sourceDb.db, { id: "wsp_remap_foreign_apply", name: "Foreign Apply" });
      const foreignBook = await createProject(sourceDb.db, {
        id: "prj_remap_foreign_apply",
        workspaceId: foreignWorkspace.id,
        title: "Foreign Apply Book",
      });
      await createRecord(sourceDb.db, foreignBook.id, {
        recordId: "rec_remap_foreign_apply",
        type: "worldbuilding",
        title: "Secret Apply Harbor",
        body: "Hidden.",
        authorityStatus: "approved",
      });
      const foreignSource = await applyReferenceRemap(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordId: "rec_remap_foreign_apply",
        copyRecordId: copyId,
        dependentIds: ["manuscript_link:missing"],
        previewToken: "0".repeat(64),
        confirmed: true,
      });
      expect(foreignSource.status).toBe("rejected");
      if (foreignSource.status !== "rejected") throw new Error("expected refusal");
      expect(foreignSource.issues.map((issue) => issue.message).join(" ")).not.toMatch(/Secret Apply Harbor|Foreign Apply/);

      const foreignCopy = await applyReferenceRemap(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordId: "rec_remap_source",
        copyRecordId: "rec_remap_foreign_apply",
        dependentIds: ["manuscript_link:missing"],
        previewToken: "0".repeat(64),
        confirmed: true,
      });
      expect(foreignCopy.status).toBe("rejected");
      if (foreignCopy.status !== "rejected") throw new Error("expected refusal");
      expect(foreignCopy.issues.map((issue) => issue.message).join(" ")).not.toMatch(/Secret Apply Harbor|Foreign Apply/);
      expect((await sourceDb.db.recordLink.findFirst({ where: { toRecordId: "rec_remap_source" } }))?.toRecordId).toBe(
        "rec_remap_source",
      );
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("lists live copies only inside the viewing workspace", async () => {
    const sourceDb = await createTestDb();
    try {
      const { workspace, source, copyId } = await seedCopy(sourceDb.db);
      const foreignWorkspace = await createWorkspace(sourceDb.db, { id: "wsp_remap_copy_foreign", name: "Copy Foreign" });
      const foreignBook = await createProject(sourceDb.db, {
        id: "prj_remap_copy_foreign",
        workspaceId: foreignWorkspace.id,
        title: "Copy Foreign Book",
      });
      await createRecord(sourceDb.db, foreignBook.id, {
        recordId: "rec_remap_copy_foreign",
        type: "worldbuilding",
        title: "Foreign Copy Title",
        body: "Hidden copy.",
        authorityStatus: "draft",
      });
      const copies = await listLiveReferenceCopies(sourceDb.db, "rec_remap_source", workspace.id);
      expect(copies.map((row) => row.recordId)).toEqual([copyId]);
      expect(copies.map((row) => row.title).join(" ")).not.toMatch(/Foreign Copy Title/);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses apply of an unavailable source without writing", async () => {
    const sourceDb = await createTestDb();
    try {
      const { source, destination, copyId } = await seedCopy(sourceDb.db);
      await createRecord(sourceDb.db, destination.id, {
        recordId: "rec_remap_local_apply",
        type: "worldbuilding",
        title: "Apply Lantern",
        body: "Only this book.",
        authorityStatus: "approved",
        worldScope: "book",
      });
      const result = await applyReferenceRemap(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordId: "rec_remap_local_apply",
        copyRecordId: copyId,
        dependentIds: ["reading_pin:missing"],
        previewToken: "0".repeat(64),
        confirmed: true,
      });
      expect(result.status).toBe("rejected");
      if (result.status !== "rejected") throw new Error("expected refusal");
      expect(result.issues.map((issue) => issue.message).join(" ")).not.toMatch(/Apply Lantern/);
    } finally {
      await sourceDb.cleanup();
    }
  });
});
