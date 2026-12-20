import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { CHARACTER_DEVELOPMENT_KEY } from "@/domain/characterDevelopment";
import { decodeReferenceCopyProvenance, referenceCopyRenameKey } from "@/domain/referenceCopy";
import { SOURCE_KINDS } from "@/domain/statuses";
import { workspaceBackupV1Schema } from "@/backup/format.v1";
import { workspaceBackupV2Schema } from "@/backup/format.v2";
import { syncBundleV1Schema } from "@/backup/syncBundle.v1";
import { snapshotSqlite } from "@/server/backupFiles";
import type { Db } from "@/server/db";
import { applyAssignments, previewAssignments } from "@/server/services/assignmentService";
import { createWorkspaceBackup, restoreWorkspaceBackup } from "@/server/services/backupService";
import { addRecordImages } from "@/server/services/imageService";
import { linkReference } from "@/server/services/linkService";
import { restoreTrashBatch, trashRecord } from "@/server/services/mutationService";
import { createProject, createWorkspace } from "@/server/services/projectService";
import { createRecord, updateRecord } from "@/server/services/recordService";
import { applyReferenceCopy, previewReferenceCopy } from "@/server/services/referenceCopyService";
import { setRecordProtection } from "@/server/services/mutationService";
import { createSeries } from "@/server/services/seriesIdentityService";
import { deleteFromTrash } from "@/server/services/trashService";
import { createSyncBundle } from "@/server/syncBundleService";
import * as imageService from "@/server/services/imageService";
import { createTestDb } from "../helpers";
import { makePng } from "../imageFixtures";

afterEach(() => {
  vi.restoreAllMocks();
});

async function seedBooks(db: Db) {
  const workspace = await createWorkspace(db, { id: "wsp_copy", name: "Copy Press" });
  const source = await createProject(db, { id: "prj_copy_source", workspaceId: workspace.id, title: "Source Book" });
  const destination = await createProject(db, {
    id: "prj_copy_dest",
    workspaceId: workspace.id,
    title: "Destination Book",
  });
  return { workspace, source, destination };
}

async function previewAndApply(
  db: Db,
  input: {
    viewingProjectId: string;
    sourceRecordIds: string[];
    destinationProjectIds: string[];
    renames?: Record<string, string>;
    protectCopies?: boolean;
  },
) {
  const previewed = await previewReferenceCopy(db, input);
  expect(previewed.status).toBe("ready");
  if (previewed.status !== "ready") throw new Error("preview failed");
  return applyReferenceCopy(db, {
    ...input,
    previewToken: previewed.preview.previewToken,
    confirmed: true,
  });
}

describe("reviewed reference copy", () => {
  it("copies a World reference into a manuscript-independent destination as a new draft", async () => {
    const sourceDb = await createTestDb();
    try {
      const { workspace, source, destination } = await seedBooks(sourceDb.db);
      await createSeries(sourceDb.db, { id: "ser_copy", workspaceId: workspace.id, name: "Copy Series" });
      const created = await createRecord(sourceDb.db, source.id, {
        type: "worldbuilding",
        title: "Harbor Bell",
        body: "A bronze bell over the quay.",
        fields: { aliases: ["Quay Bell"], kind: "place" },
        authorityStatus: "approved",
        recordId: "rec_harbor_bell",
      });
      const sourceId = created.outcomes[0]!.recordId;
      await setRecordProtection(sourceDb.db, {
        projectId: source.id,
        recordId: sourceId,
        protected: true,
        actor: "author",
      });

      const previewed = await previewReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [sourceId],
        destinationProjectIds: [destination.id],
      });
      expect(previewed.status).toBe("ready");
      if (previewed.status !== "ready") return;
      expect(previewed.preview.canApply).toBe(true);
      expect(await sourceDb.db.record.count({ where: { projectId: destination.id } })).toBe(0);

      const applied = await applyReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [sourceId],
        destinationProjectIds: [destination.id],
        previewToken: previewed.preview.previewToken,
        confirmed: true,
      });
      expect(applied.status).toBe("applied");
      if (applied.status !== "applied") return;

      const copy = await sourceDb.db.record.findFirstOrThrow({ where: { id: applied.copies[0]!.recordId } });
      expect(copy.id).not.toBe(sourceId);
      expect(copy.projectId).toBe(destination.id);
      expect(copy.authorityStatus).toBe("draft");
      expect(copy.protected).toBe(false);
      expect(copy.worldScope).toBe("book");
      expect(copy.title).toBe("Harbor Bell");
      expect(copy.body).toBe("A bronze bell over the quay.");
      expect(JSON.parse(copy.fields).aliases).toEqual(["Quay Bell"]);

      const original = await sourceDb.db.record.findFirstOrThrow({ where: { id: sourceId } });
      expect(original.authorityStatus).toBe("approved");
      expect(original.protected).toBe(true);
      expect(original.currentRevision).toBe(1);
      expect(original.projectId).toBe(source.id);

      const revision = await sourceDb.db.revision.findFirstOrThrow({
        where: { recordId: copy.id, revisionNumber: 1 },
        include: { source: true },
      });
      expect(revision.source.kind).toBe("reference_copy");
      expect(decodeReferenceCopyProvenance(revision.source.conversationLabel)).toMatchObject({
        sourceProjectId: source.id,
        sourceRecordId: sourceId,
        sourceRevision: 1,
        sourceAuthorityStatus: "approved",
        destinationProjectId: destination.id,
      });

      const backup = await createWorkspaceBackup(sourceDb.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      const restored = await createTestDb();
      try {
        const outcome = await restoreWorkspaceBackup(restored.db, backup, { idStrategy: "preserve" });
        expect(outcome.ok).toBe(true);
        const restoredCopy = await restored.db.record.findFirstOrThrow({ where: { id: copy.id } });
        expect(restoredCopy.authorityStatus).toBe("draft");
        const restoredRevision = await restored.db.revision.findFirstOrThrow({
          where: { recordId: copy.id, revisionNumber: 1 },
          include: { source: true },
        });
        expect(decodeReferenceCopyProvenance(restoredRevision.source.conversationLabel)?.sourceRecordId).toBe(sourceId);
      } finally {
        await restored.cleanup();
      }
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("copies images and a character dossier when participant references stay eligible", async () => {
    const sourceDb = await createTestDb();
    try {
      const { source, destination } = await seedBooks(sourceDb.db);
      const other = await createRecord(sourceDb.db, source.id, {
        type: "character_dossier",
        title: "Bren Holt",
        body: "A quay clerk.",
        authorityStatus: "draft",
        recordId: "rec_bren_holt",
        worldScope: "series",
      });
      const dossier = await createRecord(sourceDb.db, source.id, {
        type: "character_dossier",
        title: "Aldric Vale",
        body: "![Bell](image:bell.png)\nKeeps the harbor watch.",
        fields: {
          [CHARACTER_DEVELOPMENT_KEY]: {
            version: 1,
            arcs: [
              {
                id: "arc_watch",
                title: "Harbor watch",
                participantRecordIds: [other.outcomes[0]!.recordId],
                perceptions: [{ recordId: other.outcomes[0]!.recordId, feeling: "steady", belief: "The watch holds" }],
              },
            ],
          },
        },
        authorityStatus: "approved",
        recordId: "rec_aldric_vale",
        worldScope: "series",
      });
      await addRecordImages(
        sourceDb.db,
        source.id,
        dossier.outcomes[0]!.recordId,
        [{ filename: "bell.png", bytes: makePng(8, 8) }],
        { confirmProtected: false },
      );

      const applied = await previewAndApply(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [dossier.outcomes[0]!.recordId],
        destinationProjectIds: [source.id],
        renames: { [referenceCopyRenameKey("rec_aldric_vale", source.id)]: "Aldric Vale Copy" },
      });
      expect(applied.status).toBe("applied");
      if (applied.status !== "applied") return;
      const aldricCopy = applied.copies.find((item) => item.sourceRecordId === "rec_aldric_vale");
      expect(aldricCopy).toBeTruthy();
      const images = await sourceDb.db.recordImage.findMany({ where: { recordId: aldricCopy!.recordId } });
      expect(images).toHaveLength(1);
      expect(images[0]!.id).not.toBe(
        (await sourceDb.db.recordImage.findFirstOrThrow({ where: { recordId: "rec_aldric_vale" } })).id,
      );
      expect(images[0]!.name).toBe("bell.png");
      expect(images[0]!.contentHash).toBe(
        (await sourceDb.db.recordImage.findFirstOrThrow({ where: { recordId: "rec_aldric_vale" } })).contentHash,
      );
      const copied = await sourceDb.db.record.findFirstOrThrow({ where: { id: aldricCopy!.recordId } });
      expect(JSON.parse(copied.fields)[CHARACTER_DEVELOPMENT_KEY].arcs[0].participantRecordIds).toEqual(["rec_bren_holt"]);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses unresolved participants, collisions, repeats, trash copies, manuscript sources, and stale previews", async () => {
    const sourceDb = await createTestDb();
    try {
      const { source, destination } = await seedBooks(sourceDb.db);
      const chapter = await createRecord(sourceDb.db, source.id, {
        type: "manuscript_chapter",
        title: "Chapter One",
        body: "The bell rang.",
        authorityStatus: "draft",
        recordId: "rec_chapter_one",
      });
      const place = await createRecord(sourceDb.db, source.id, {
        type: "worldbuilding",
        title: "Harbor Bell",
        body: "A bronze bell.",
        authorityStatus: "draft",
        recordId: "rec_harbor_bell",
      });
      await createRecord(sourceDb.db, destination.id, {
        type: "worldbuilding",
        title: "Harbor Bell",
        body: "Another bell.",
        authorityStatus: "draft",
        recordId: "rec_dest_bell",
      });
      const dossier = await createRecord(sourceDb.db, source.id, {
        type: "character_dossier",
        title: "Cora Wynn",
        body: "A cartographer.",
        fields: {
          [CHARACTER_DEVELOPMENT_KEY]: {
            version: 1,
            arcs: [{ id: "arc_missing", title: "Missing", participantRecordIds: ["rec_missing_person"] }],
          },
        },
        authorityStatus: "draft",
        recordId: "rec_cora_wynn",
      });
      await linkReference(sourceDb.db, source.id, chapter.outcomes[0]!.recordId, place.outcomes[0]!.recordId);

      const manuscript = await previewReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [chapter.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
      });
      expect(manuscript.status).toBe("rejected");

      const invalid = await previewReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [dossier.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
      });
      expect(invalid.status).toBe("ready");
      if (invalid.status === "ready") expect(invalid.preview.canApply).toBe(false);

      const collision = await previewReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
      });
      expect(collision.status).toBe("ready");
      if (collision.status === "ready") {
        expect(collision.preview.canApply).toBe(false);
        expect(collision.preview.items[0]!.dependents.some((item) => item.kind === "manuscript_link")).toBe(true);
      }

      const renamed = await previewAndApply(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
        renames: { [referenceCopyRenameKey(place.outcomes[0]!.recordId, destination.id)]: "Harbor Bell Copy" },
      });
      expect(renamed.status).toBe("applied");
      expect(await sourceDb.db.recordLink.count({ where: { toRecordId: place.outcomes[0]!.recordId } })).toBe(1);

      const repeat = await previewReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
        renames: { [referenceCopyRenameKey(place.outcomes[0]!.recordId, destination.id)]: "Harbor Bell Again" },
      });
      expect(repeat.status).toBe("ready");
      if (repeat.status === "ready") expect(repeat.preview.canApply).toBe(false);

      if (renamed.status === "applied") {
        await trashRecord(sourceDb.db, {
          projectId: destination.id,
          recordId: renamed.copies[0]!.recordId,
          actor: "author",
          unlockProtected: false,
        });
      }
      const trashed = await previewReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
        renames: { [referenceCopyRenameKey(place.outcomes[0]!.recordId, destination.id)]: "Harbor Bell Restored" },
      });
      expect(trashed.status).toBe("ready");
      if (trashed.status === "ready") expect(trashed.preview.items[0]!.previousCopy?.trashed).toBe(true);

      const fresh = await previewReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [source.id],
        renames: { [referenceCopyRenameKey(place.outcomes[0]!.recordId, source.id)]: "Harbor Bell Local Copy" },
      });
      expect(fresh.status).toBe("ready");
      if (fresh.status !== "ready") return;
      await updateRecord(sourceDb.db, source.id, {
        recordId: place.outcomes[0]!.recordId,
        expectedRevision: 1,
        body: "A bronze bell, revised.",
      });
      const stale = await applyReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [source.id],
        renames: { [referenceCopyRenameKey(place.outcomes[0]!.recordId, source.id)]: "Harbor Bell Local Copy" },
        previewToken: fresh.preview.previewToken,
        confirmed: true,
      });
      expect(stale.status).toBe("rejected");
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("protects copies only when the author selects protection, and rolls back a failed apply", async () => {
    const sourceDb = await createTestDb();
    try {
      const { source, destination } = await seedBooks(sourceDb.db);
      const place = await createRecord(sourceDb.db, source.id, {
        type: "research_note",
        title: "Tide Tables",
        body: "Spring tides.",
        authorityStatus: "draft",
        recordId: "rec_tide_tables",
      });
      const applied = await previewAndApply(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
        protectCopies: true,
      });
      expect(applied.status).toBe("applied");
      if (applied.status !== "applied") return;
      const copy = await sourceDb.db.record.findFirstOrThrow({ where: { id: applied.copies[0]!.recordId } });
      expect(copy.protected).toBe(true);

      const unconfirmed = await applyReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [source.id],
        previewToken: "nope",
        confirmed: false,
      });
      expect(unconfirmed.status).toBe("rejected");
      expect(await sourceDb.db.record.count({ where: { projectId: destination.id } })).toBe(1);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("refuses alias collisions and keeps provenance after source edit, unshare, and Trash", async () => {
    const sourceDb = await createTestDb();
    try {
      const { source, destination } = await seedBooks(sourceDb.db);
      const place = await createRecord(sourceDb.db, source.id, {
        type: "worldbuilding",
        title: "North Quay",
        body: "Stone steps.",
        fields: { aliases: ["Quay"] },
        authorityStatus: "approved",
        recordId: "rec_north_quay",
        worldScope: "series",
      });
      await createRecord(sourceDb.db, destination.id, {
        type: "worldbuilding",
        title: "South Quay",
        body: "Another quay.",
        fields: { aliases: ["Quay"] },
        authorityStatus: "draft",
        recordId: "rec_south_quay",
      });
      const aliasFree = await createProject(sourceDb.db, {
        id: "prj_copy_alias_free",
        workspaceId: (await sourceDb.db.project.findFirstOrThrow({ where: { id: source.id } })).workspaceId,
        title: "Alias Free Book",
      });
      const aliasPreview = await previewReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
        renames: { [referenceCopyRenameKey(place.outcomes[0]!.recordId, destination.id)]: "North Quay Copy" },
      });
      expect(aliasPreview.status).toBe("ready");
      if (aliasPreview.status === "ready") expect(aliasPreview.preview.canApply).toBe(false);

      const applied = await previewAndApply(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [aliasFree.id],
        renames: { [referenceCopyRenameKey(place.outcomes[0]!.recordId, aliasFree.id)]: "North Quay Copy" },
      });
      expect(applied.status).toBe("applied");
      if (applied.status !== "applied") return;
      const copyId = applied.copies[0]!.recordId;

      await updateRecord(sourceDb.db, source.id, {
        recordId: place.outcomes[0]!.recordId,
        expectedRevision: 1,
        body: "Stone steps, revised.",
      });
      const assignmentPreview = await previewAssignments(sourceDb.db, source.id, {
        worldScopes: [{ recordId: place.outcomes[0]!.recordId, scope: "book" }],
      });
      const unshared = await applyAssignments(sourceDb.db, source.id, {
        plan: assignmentPreview.plan,
        previewToken: assignmentPreview.previewToken,
      });
      expect(unshared.status).toBe("applied");
      await trashRecord(sourceDb.db, {
        projectId: source.id,
        recordId: place.outcomes[0]!.recordId,
        actor: "author",
        unlockProtected: false,
      });

      const copyRevision = await sourceDb.db.revision.findFirstOrThrow({
        where: { recordId: copyId, revisionNumber: 1 },
        include: { source: true },
      });
      expect(decodeReferenceCopyProvenance(copyRevision.source.conversationLabel)).toMatchObject({
        sourceRecordId: place.outcomes[0]!.recordId,
        sourceRevision: 1,
        sourceAuthorityStatus: "approved",
      });
      const copy = await sourceDb.db.record.findFirstOrThrow({ where: { id: copyId } });
      expect(copy.body).toBe("Stone steps.");
      expect(copy.worldScope).toBe("book");
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("rolls back every write when image copying fails after the record is created", async () => {
    const sourceDb = await createTestDb();
    try {
      const { source, destination } = await seedBooks(sourceDb.db);
      const place = await createRecord(sourceDb.db, source.id, {
        type: "worldbuilding",
        title: "Lantern Store",
        body: "Oil and wicks.",
        authorityStatus: "draft",
        recordId: "rec_lantern_store",
      });
      await addRecordImages(
        sourceDb.db,
        source.id,
        place.outcomes[0]!.recordId,
        [{ filename: "lantern.png", bytes: makePng(8, 8) }],
        { confirmProtected: false },
      );
      const previewed = await previewReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
      });
      expect(previewed.status).toBe("ready");
      if (previewed.status !== "ready") return;

      vi.spyOn(imageService, "copyRecordImagesInTx").mockRejectedValueOnce(new Error("injected image copy failure"));
      await expect(
        applyReferenceCopy(sourceDb.db, {
          viewingProjectId: source.id,
          sourceRecordIds: [place.outcomes[0]!.recordId],
          destinationProjectIds: [destination.id],
          previewToken: previewed.preview.previewToken,
          confirmed: true,
        }),
      ).rejects.toThrow("injected image copy failure");

      expect(await sourceDb.db.record.count({ where: { projectId: destination.id } })).toBe(0);
      expect(await sourceDb.db.recordImage.count({ where: { projectId: destination.id } })).toBe(0);
      const original = await sourceDb.db.record.findFirstOrThrow({ where: { id: place.outcomes[0]!.recordId } });
      expect(original.title).toBe("Lantern Store");
      expect(await sourceDb.db.recordImage.count({ where: { recordId: original.id } })).toBe(1);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("copies several references into several destinations in one atomic apply", async () => {
    const sourceDb = await createTestDb();
    try {
      const { workspace, source, destination } = await seedBooks(sourceDb.db);
      const secondDest = await createProject(sourceDb.db, {
        id: "prj_copy_dest_two",
        workspaceId: workspace.id,
        title: "Second Destination",
      });
      const bell = await createRecord(sourceDb.db, source.id, {
        type: "worldbuilding",
        title: "Harbor Bell",
        body: "A bronze bell.",
        authorityStatus: "approved",
        recordId: "rec_harbor_bell",
      });
      const quay = await createRecord(sourceDb.db, source.id, {
        type: "research_note",
        title: "Tide Tables",
        body: "Spring tides.",
        authorityStatus: "draft",
        recordId: "rec_tide_tables",
      });

      const applied = await previewAndApply(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [bell.outcomes[0]!.recordId, quay.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id, secondDest.id],
      });
      expect(applied.status).toBe("applied");
      if (applied.status !== "applied") return;
      expect(applied.copies).toHaveLength(4);
      expect(new Set(applied.copies.map((item) => item.recordId)).size).toBe(4);
      expect(await sourceDb.db.record.count({ where: { projectId: destination.id } })).toBe(2);
      expect(await sourceDb.db.record.count({ where: { projectId: secondDest.id } })).toBe(2);
      for (const copy of applied.copies) {
        const row = await sourceDb.db.record.findFirstOrThrow({ where: { id: copy.recordId } });
        expect(row.authorityStatus).toBe("draft");
        expect(row.worldScope).toBe("book");
        expect(row.protected).toBe(false);
      }
      expect((await sourceDb.db.record.findFirstOrThrow({ where: { id: bell.outcomes[0]!.recordId } })).authorityStatus).toBe(
        "approved",
      );
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("writes nothing when one selected copy in a multi-destination batch is refused", async () => {
    const sourceDb = await createTestDb();
    try {
      const { workspace, source, destination } = await seedBooks(sourceDb.db);
      const blocked = await createProject(sourceDb.db, {
        id: "prj_copy_blocked",
        workspaceId: workspace.id,
        title: "Blocked Destination",
      });
      const place = await createRecord(sourceDb.db, source.id, {
        type: "worldbuilding",
        title: "Harbor Bell",
        body: "A bronze bell.",
        authorityStatus: "draft",
        recordId: "rec_harbor_bell",
      });
      await createRecord(sourceDb.db, blocked.id, {
        type: "worldbuilding",
        title: "Harbor Bell",
        body: "Another bell.",
        authorityStatus: "draft",
        recordId: "rec_blocked_bell",
      });

      const previewed = await previewReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id, blocked.id],
      });
      expect(previewed.status).toBe("ready");
      if (previewed.status !== "ready") return;
      expect(previewed.preview.canApply).toBe(false);

      const applied = await applyReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id, blocked.id],
        previewToken: previewed.preview.previewToken,
        confirmed: true,
      });
      expect(applied.status).toBe("rejected");
      expect(await sourceDb.db.record.count({ where: { projectId: destination.id } })).toBe(0);
      expect(await sourceDb.db.record.count({ where: { projectId: blocked.id } })).toBe(1);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("rolls back earlier copies when a later selected copy fails during apply", async () => {
    const sourceDb = await createTestDb();
    try {
      const { source, destination } = await seedBooks(sourceDb.db);
      const first = await createRecord(sourceDb.db, source.id, {
        type: "worldbuilding",
        title: "North Quay",
        body: "Stone steps.",
        authorityStatus: "draft",
        recordId: "rec_north_quay",
      });
      const second = await createRecord(sourceDb.db, source.id, {
        type: "worldbuilding",
        title: "Lantern Store",
        body: "Oil and wicks.",
        authorityStatus: "draft",
        recordId: "rec_lantern_store",
      });
      await addRecordImages(
        sourceDb.db,
        source.id,
        first.outcomes[0]!.recordId,
        [{ filename: "quay.png", bytes: makePng(8, 8) }],
        { confirmProtected: false },
      );
      await addRecordImages(
        sourceDb.db,
        source.id,
        second.outcomes[0]!.recordId,
        [{ filename: "lantern.png", bytes: makePng(8, 8) }],
        { confirmProtected: false },
      );
      const previewed = await previewReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [first.outcomes[0]!.recordId, second.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
      });
      expect(previewed.status).toBe("ready");
      if (previewed.status !== "ready") return;

      const original = imageService.copyRecordImagesInTx;
      vi.spyOn(imageService, "copyRecordImagesInTx")
        .mockImplementationOnce((tx, input) => original(tx, input))
        .mockRejectedValueOnce(new Error("injected later image copy failure"));

      await expect(
        applyReferenceCopy(sourceDb.db, {
          viewingProjectId: source.id,
          sourceRecordIds: [first.outcomes[0]!.recordId, second.outcomes[0]!.recordId],
          destinationProjectIds: [destination.id],
          previewToken: previewed.preview.previewToken,
          confirmed: true,
        }),
      ).rejects.toThrow("injected later image copy failure");

      expect(await sourceDb.db.record.count({ where: { projectId: destination.id } })).toBe(0);
      expect(await sourceDb.db.recordImage.count({ where: { projectId: destination.id } })).toBe(0);
      expect(await sourceDb.db.record.count({ where: { projectId: source.id } })).toBe(2);
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("keeps a trashed previous copy blocked until restore or permanent delete", async () => {
    const sourceDb = await createTestDb();
    const backupsDir = mkdtempSync(path.join(tmpdir(), "wordly-copy-trash-"));
    try {
      const { source, destination } = await seedBooks(sourceDb.db);
      const place = await createRecord(sourceDb.db, source.id, {
        type: "worldbuilding",
        title: "Harbor Bell",
        body: "A bronze bell.",
        authorityStatus: "draft",
        recordId: "rec_harbor_bell",
      });
      const applied = await previewAndApply(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
      });
      expect(applied.status).toBe("applied");
      if (applied.status !== "applied") return;
      const copyId = applied.copies[0]!.recordId;
      const trashed = await trashRecord(sourceDb.db, {
        projectId: destination.id,
        recordId: copyId,
        actor: "author",
        unlockProtected: false,
      });

      const blocked = await previewReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
      });
      expect(blocked.status).toBe("ready");
      if (blocked.status === "ready") {
        expect(blocked.preview.canApply).toBe(false);
        expect(blocked.preview.items[0]!.previousCopy).toEqual({ recordId: copyId, trashed: true });
        expect(blocked.preview.items[0]!.blockers.join(" ")).toMatch(/Trash/);
      }

      await restoreTrashBatch(sourceDb.db, {
        projectId: destination.id,
        batchId: trashed.batchId,
        actor: "author",
      });
      const liveAgain = await previewReferenceCopy(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
      });
      expect(liveAgain.status).toBe("ready");
      if (liveAgain.status === "ready") {
        expect(liveAgain.preview.canApply).toBe(false);
        expect(liveAgain.preview.items[0]!.previousCopy?.trashed).toBe(false);
      }

      const retrash = await trashRecord(sourceDb.db, {
        projectId: destination.id,
        recordId: copyId,
        actor: "author",
        unlockProtected: false,
      });
      const deleted = await deleteFromTrash(
        sourceDb.db,
        { kind: "records", projectId: destination.id, batchId: retrash.batchId },
        { databaseFile: sourceDb.file, backupsDir, actor: "author" },
      );
      expect(deleted.ok).toBe(true);

      const afterDelete = await previewAndApply(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
      });
      expect(afterDelete.status).toBe("applied");
      if (afterDelete.status !== "applied") return;
      expect(afterDelete.copies[0]!.recordId).not.toBe(copyId);
    } finally {
      rmSync(backupsDir, { recursive: true, force: true });
      await sourceDb.cleanup();
    }
  });

  it("round-trips reference_copy provenance in format version 1 and keeps sync bundles free of source kinds", async () => {
    const sourceDb = await createTestDb();
    try {
      const { workspace, source, destination } = await seedBooks(sourceDb.db);
      const place = await createRecord(sourceDb.db, source.id, {
        type: "worldbuilding",
        title: "Harbor Bell",
        body: "A bronze bell.",
        authorityStatus: "approved",
        recordId: "rec_harbor_bell",
      });
      const applied = await previewAndApply(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
      });
      expect(applied.status).toBe("applied");
      if (applied.status !== "applied") return;

      const backup = await createWorkspaceBackup(sourceDb.db, workspace.id);
      expect(backup.formatVersion).toBe(1);
      expect(workspaceBackupV1Schema.parse(backup).sources.some((row) => row.kind === "reference_copy")).toBe(true);
      const olderKinds = SOURCE_KINDS.filter((kind) => kind !== "reference_copy");
      const olderKind = z.enum(olderKinds as [string, ...string[]]);
      expect(olderKind.safeParse("reference_copy").success).toBe(false);
      expect(backup.sources.some((row) => !olderKind.safeParse(row.kind).success)).toBe(true);

      const restored = await createTestDb();
      try {
        const outcome = await restoreWorkspaceBackup(restored.db, backup, { idStrategy: "preserve" });
        expect(outcome.ok).toBe(true);
        const restoredRevision = await restored.db.revision.findFirstOrThrow({
          where: { recordId: applied.copies[0]!.recordId, revisionNumber: 1 },
          include: { source: true },
        });
        expect(restoredRevision.source.kind).toBe("reference_copy");
        expect(decodeReferenceCopyProvenance(restoredRevision.source.conversationLabel)?.sourceRecordId).toBe(
          place.outcomes[0]!.recordId,
        );
      } finally {
        await restored.cleanup();
      }

      const bundle = await createSyncBundle(sourceDb.db, workspace.id);
      expect(syncBundleV1Schema.parse(bundle).records.length).toBeGreaterThan(0);
      expect(JSON.stringify(bundle)).not.toContain("reference_copy");
      expect(JSON.stringify(bundle)).not.toContain("conversationLabel");

      const snapshotDir = mkdtempSync(path.join(tmpdir(), "wordly-copy-snapshot-"));
      const snapshotFile = path.join(snapshotDir, "copy-snapshot.db");
      try {
        await snapshotSqlite(sourceDb.file, snapshotFile);
        const sqlite = new Database(snapshotFile, { readonly: true, fileMustExist: true });
        try {
          const kinds = sqlite.prepare("SELECT kind FROM Source WHERE kind = ?").all("reference_copy") as Array<{
            kind: string;
          }>;
          expect(kinds.length).toBeGreaterThan(0);
        } finally {
          sqlite.close();
        }
      } finally {
        rmSync(snapshotDir, { recursive: true, force: true });
      }
    } finally {
      await sourceDb.cleanup();
    }
  });

  it("keeps reference_copy provenance valid in a format version 2 portable backup", async () => {
    const sourceDb = await createTestDb();
    try {
      const { workspace, source, destination } = await seedBooks(sourceDb.db);
      await createSeries(sourceDb.db, { id: "ser_copy_v2", workspaceId: workspace.id, name: "Copy Series" });
      const place = await createRecord(sourceDb.db, source.id, {
        type: "worldbuilding",
        title: "Harbor Bell",
        body: "A bronze bell.",
        authorityStatus: "draft",
        recordId: "rec_harbor_bell",
      });
      const applied = await previewAndApply(sourceDb.db, {
        viewingProjectId: source.id,
        sourceRecordIds: [place.outcomes[0]!.recordId],
        destinationProjectIds: [destination.id],
      });
      expect(applied.status).toBe("applied");
      const backup = await createWorkspaceBackup(sourceDb.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      expect(workspaceBackupV2Schema.parse(backup).sources.some((row) => row.kind === "reference_copy")).toBe(true);
    } finally {
      await sourceDb.cleanup();
    }
  });
});
