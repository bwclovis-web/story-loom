import { afterEach, describe, expect, it, vi } from "vitest";
import { OWNERSHIP_TRANSFER_ACTION } from "@/backup/ownershipTransferLineage";
import { sha256 } from "@/domain/json";
import {
  createWorkspaceBackup,
  restoreWorkspaceBackup,
  validateWorkspaceBackup,
} from "@/server/services/backupService";
import { addRecordImages } from "@/server/services/imageService";
import { linkReference } from "@/server/services/linkService";
import { setRecordProtection } from "@/server/services/mutationService";
import {
  applyOwnershipTransfer,
  previewOwnershipTransfer,
} from "@/server/services/ownershipTransferService";
import { createProject, createWorkspace } from "@/server/services/projectService";
import { createGlossaryTerm } from "@/server/services/glossaryService";
import { createRecord } from "@/server/services/recordService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { createTestDb, type TestDb } from "../helpers";
import { makePng } from "../imageFixtures";

const RECORD = "rec_writer_harbor";
const CHAPTER = "rec_writer_chapter";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function seedSeries(t: TestDb, worldScope: "book" | "series" = "series") {
  vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
  const workspace = await createWorkspace(t.db, { name: "Writer Press" });
  const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Writer Cycle" });
  const bookA = await createProject(t.db, { workspaceId: workspace.id, title: "Writer A" });
  const bookB = await createProject(t.db, { workspaceId: workspace.id, title: "Writer B" });
  await createSeriesMembership(t.db, { seriesId: series.id, projectId: bookA.id });
  await createSeriesMembership(t.db, { seriesId: series.id, projectId: bookB.id });
  await createRecord(t.db, bookA.id, {
    recordId: RECORD,
    type: "worldbuilding",
    title: "Harbor Light",
    body: "Invented harbor light.",
    authorityStatus: "approved",
    worldScope,
  });
  await createRecord(t.db, bookA.id, {
    recordId: CHAPTER,
    type: "manuscript_chapter",
    title: "Chapter 1",
    body: "The lamp turned once.",
    authorityStatus: "draft",
  });
  return { workspace, series, bookA, bookB };
}

async function previewAndApply(
  t: TestDb,
  input: { viewingProjectId: string; destinationProjectId: string; recordIds: string[] },
) {
  const previewed = await previewOwnershipTransfer(t.db, input);
  expect(previewed.status).toBe("ready");
  if (previewed.status !== "ready") throw new Error("preview failed");
  return applyOwnershipTransfer(t.db, {
    ...input,
    previewToken: previewed.preview.previewToken,
    confirmed: true,
  });
}

describe("ownership-transfer writer", () => {
  it("previews without writing and refuses an unconfirmed apply", async () => {
    const source = await createTestDb();
    try {
      const { bookA, bookB } = await seedSeries(source);
      const before = await source.db.record.findUniqueOrThrow({ where: { id: RECORD } });
      const previewed = await previewOwnershipTransfer(source.db, {
        viewingProjectId: bookA.id,
        destinationProjectId: bookB.id,
        recordIds: [RECORD],
      });
      expect(previewed.status).toBe("ready");
      if (previewed.status !== "ready") return;
      expect(previewed.preview.writesNothing).toBe(true);
      expect(previewed.preview.canApply).toBe(true);
      expect((await source.db.record.findUniqueOrThrow({ where: { id: RECORD } })).projectId).toBe(before.projectId);
      expect(await source.db.auditEntry.count({ where: { action: OWNERSHIP_TRANSFER_ACTION } })).toBe(0);

      const refused = await applyOwnershipTransfer(source.db, {
        viewingProjectId: bookA.id,
        destinationProjectId: bookB.id,
        recordIds: [RECORD],
        previewToken: previewed.preview.previewToken,
        confirmed: false,
      });
      expect(refused.status).toBe("rejected");
      expect((await source.db.record.findUniqueOrThrow({ where: { id: RECORD } })).projectId).toBe(bookA.id);
    } finally {
      await source.cleanup();
    }
  });

  it("relocates home, keeps identity and provenance, and moves images and proofread runs", async () => {
    const source = await createTestDb();
    try {
      const { workspace, bookA, bookB } = await seedSeries(source);
      await setRecordProtection(source.db, {
        projectId: bookA.id,
        recordId: RECORD,
        protected: true,
        actor: "author",
      });
      const images = await addRecordImages(
        source.db,
        bookA.id,
        RECORD,
        [{ filename: "lamp.png", bytes: makePng(2, 2) }],
        { confirmProtected: true },
      );
      await source.db.proofreadRun.create({
        data: {
          id: "prf_writer_one",
          workspaceId: workspace.id,
          projectId: bookA.id,
          recordId: RECORD,
          revisionNumber: 1,
          scope: "document",
          rangeStart: 0,
          rangeEnd: 12,
          contentHash: sha256("Invented run"),
          status: "complete",
          model: "fixture",
          requestChars: 12,
        },
      });
      const revisionBefore = await source.db.revision.findFirstOrThrow({
        where: { recordId: RECORD, revisionNumber: 1 },
        include: { source: true },
      });

      const applied = await previewAndApply(source, {
        viewingProjectId: bookA.id,
        destinationProjectId: bookB.id,
        recordIds: [RECORD],
      });
      expect(applied.status).toBe("applied");

      const moved = await source.db.record.findUniqueOrThrow({ where: { id: RECORD } });
      expect(moved.id).toBe(RECORD);
      expect(moved.projectId).toBe(bookB.id);
      expect(moved.currentRevision).toBe(1);
      expect(moved.protected).toBe(true);
      expect(moved.authorityStatus).toBe("approved");
      expect(moved.worldScope).toBe("series");
      const revisionAfter = await source.db.revision.findFirstOrThrow({
        where: { recordId: RECORD, revisionNumber: 1 },
        include: { source: true },
      });
      expect(revisionAfter.contentHash).toBe(revisionBefore.contentHash);
      expect(revisionAfter.source.projectId).toBe(bookA.id);
      expect(revisionAfter.source.kind).toBe(revisionBefore.source.kind);
      expect((await source.db.recordImage.findUniqueOrThrow({ where: { id: images[0]!.id } })).projectId).toBe(bookB.id);
      expect((await source.db.proofreadRun.findUniqueOrThrow({ where: { id: "prf_writer_one" } })).projectId).toBe(bookB.id);
      const event = await source.db.auditEntry.findFirstOrThrow({ where: { action: OWNERSHIP_TRANSFER_ACTION } });
      expect(event.projectId).toBe(bookB.id);
      const details = JSON.parse(event.detailsJson) as { sequence: number; fromProjectId: string; toProjectId: string };
      expect(details.sequence).toBe(1);
      expect(details.fromProjectId).toBe(bookA.id);
      expect(details.toProjectId).toBe(bookB.id);
    } finally {
      await source.cleanup();
    }
  });

  it("refuses a stale preview, a manuscript record, and a book-scoped former-home citation", async () => {
    const source = await createTestDb();
    try {
      const { bookA, bookB } = await seedSeries(source, "book");
      await linkReference(source.db, bookA.id, CHAPTER, RECORD);
      const previewed = await previewOwnershipTransfer(source.db, {
        viewingProjectId: bookA.id,
        destinationProjectId: bookB.id,
        recordIds: [RECORD],
      });
      expect(previewed.status).toBe("ready");
      if (previewed.status !== "ready") return;
      expect(previewed.preview.canApply).toBe(false);

      const blocked = await applyOwnershipTransfer(source.db, {
        viewingProjectId: bookA.id,
        destinationProjectId: bookB.id,
        recordIds: [RECORD],
        previewToken: previewed.preview.previewToken,
        confirmed: true,
      });
      expect(blocked.status).toBe("rejected");
      expect((await source.db.record.findUniqueOrThrow({ where: { id: RECORD } })).projectId).toBe(bookA.id);

      const stale = await applyOwnershipTransfer(source.db, {
        viewingProjectId: bookA.id,
        destinationProjectId: bookB.id,
        recordIds: [RECORD],
        previewToken: "stale-token",
        confirmed: true,
      });
      expect(stale.status).toBe("rejected");

      const manuscript = await previewOwnershipTransfer(source.db, {
        viewingProjectId: bookA.id,
        destinationProjectId: bookB.id,
        recordIds: [CHAPTER],
      });
      expect(manuscript.status).toBe("ready");
      if (manuscript.status !== "ready") return;
      expect(manuscript.preview.canApply).toBe(false);
    } finally {
      await source.cleanup();
    }
  });

  it("refuses preview and apply of another book's live World reference", async () => {
    const source = await createTestDb();
    try {
      const { bookA, bookB } = await seedSeries(source);
      await createRecord(source.db, bookB.id, {
        recordId: "rec_writer_foreign",
        type: "worldbuilding",
        title: "Book B quay",
        body: "Invented quay.",
        authorityStatus: "draft",
        worldScope: "series",
      });

      const previewed = await previewOwnershipTransfer(source.db, {
        viewingProjectId: bookA.id,
        destinationProjectId: bookB.id,
        recordIds: ["rec_writer_foreign"],
      });
      expect(previewed.status).toBe("ready");
      if (previewed.status !== "ready") return;
      expect(previewed.preview.canApply).toBe(false);
      expect(previewed.preview.items[0]?.fromProjectId).not.toBe(bookB.id);

      const refused = await applyOwnershipTransfer(source.db, {
        viewingProjectId: bookA.id,
        destinationProjectId: bookB.id,
        recordIds: ["rec_writer_foreign"],
        previewToken: previewed.preview.previewToken,
        confirmed: true,
      });
      expect(refused.status).toBe("rejected");
      expect((await source.db.record.findUniqueOrThrow({ where: { id: "rec_writer_foreign" } })).projectId).toBe(bookB.id);
      expect(await source.db.auditEntry.count({ where: { action: OWNERSHIP_TRANSFER_ACTION } })).toBe(0);
    } finally {
      await source.cleanup();
    }
  });

  it("refuses a glossary term", async () => {
    const source = await createTestDb();
    try {
      const { bookA, bookB } = await seedSeries(source);
      const term = await createGlossaryTerm(source.db, bookA.id, {
        title: "Harbor lamp",
        body: "Invented glossary note.",
      });

      const previewed = await previewOwnershipTransfer(source.db, {
        viewingProjectId: bookA.id,
        destinationProjectId: bookB.id,
        recordIds: [term.record.id],
      });
      expect(previewed.status).toBe("ready");
      if (previewed.status !== "ready") return;
      expect(previewed.preview.canApply).toBe(false);

      const refused = await applyOwnershipTransfer(source.db, {
        viewingProjectId: bookA.id,
        destinationProjectId: bookB.id,
        recordIds: [term.record.id],
        previewToken: previewed.preview.previewToken,
        confirmed: true,
      });
      expect(refused.status).toBe("rejected");
      expect((await source.db.record.findUniqueOrThrow({ where: { id: term.record.id } })).projectId).toBe(bookA.id);
    } finally {
      await source.cleanup();
    }
  });

  it("round-trips a live writer transfer with preserve-ID and remapped-ID restore", async () => {
    const source = await createTestDb();
    let target: TestDb | undefined;
    try {
      target = await createTestDb();
      const { workspace, bookA, bookB } = await seedSeries(source, "series");
      await linkReference(source.db, bookA.id, CHAPTER, RECORD);
      const applied = await previewAndApply(source, {
        viewingProjectId: bookA.id,
        destinationProjectId: bookB.id,
        recordIds: [RECORD],
      });
      expect(applied.status).toBe("applied");

      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.records.find((record) => record.id === RECORD)?.projectId).toBe(bookB.id);
      const rev1 = backup.revisions.find((revision) => revision.recordId === RECORD && revision.revisionNumber === 1)!;
      expect(backup.sources.find((entry) => entry.id === rev1.sourceId)?.projectId).toBe(bookA.id);
      expect(backup.auditEntries.some((entry) => entry.action === OWNERSHIP_TRANSFER_ACTION)).toBe(true);
      expect((await validateWorkspaceBackup(target.db, backup, { idStrategy: "preserve" })).ok).toBe(true);

      const preserved = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
      expect(preserved.ok).toBe(true);
      expect((await target.db.record.findUniqueOrThrow({ where: { id: RECORD } })).projectId).toBe(bookB.id);
      const restoredRev = await target.db.revision.findFirstOrThrow({
        where: { recordId: RECORD, revisionNumber: 1 },
        include: { source: true },
      });
      expect(restoredRev.source.projectId).toBe(bookA.id);
      expect(await target.db.auditEntry.count({ where: { action: OWNERSHIP_TRANSFER_ACTION } })).toBe(1);
      expect(await target.db.recordLink.count()).toBe(1);

      await target.cleanup();
      target = undefined;
      const remappedTarget = await createTestDb();
      try {
        const remapped = await restoreWorkspaceBackup(remappedTarget.db, backup, { idStrategy: "remap" });
        expect(remapped.ok).toBe(true);
        if (!remapped.ok) return;
        const copy = await createWorkspaceBackup(remappedTarget.db, remapped.workspaceId);
        const moved = copy.records.find((record) => record.title === "Harbor Light")!;
        expect(moved.projectId).not.toBe(bookB.id);
        const first = copy.revisions.find((revision) => revision.recordId === moved.id && revision.revisionNumber === 1)!;
        expect(copy.sources.find((entry) => entry.id === first.sourceId)?.projectId).not.toBe(moved.projectId);
        const event = copy.auditEntries.find((entry) => entry.action === OWNERSHIP_TRANSFER_ACTION)!;
        const details = JSON.parse(event.detailsJson) as { recordId: string; toProjectId: string };
        expect(details.recordId).toBe(moved.id);
        expect(details.toProjectId).toBe(moved.projectId);
        const replay = await createTestDb();
        try {
          const remappedCheck = await validateWorkspaceBackup(replay.db, copy, { idStrategy: "preserve" });
          expect(remappedCheck.ok, remappedCheck.issues.map((issue) => issue.message).join(" | ")).toBe(true);
          expect((await restoreWorkspaceBackup(replay.db, copy, { idStrategy: "preserve" })).ok).toBe(true);
        } finally {
          await replay.cleanup();
        }
      } finally {
        await remappedTarget.cleanup();
      }
    } finally {
      await source.cleanup();
      await target?.cleanup();
    }
  });

  it("round-trips a version 1 standalone transfer with no former-home citation", async () => {
    const source = await createTestDb();
    const target = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { name: "Standalone Writer" });
      const bookA = await createProject(source.db, { workspaceId: workspace.id, title: "Standalone A" });
      const bookB = await createProject(source.db, { workspaceId: workspace.id, title: "Standalone B" });
      await createRecord(source.db, bookA.id, {
        recordId: RECORD,
        type: "worldbuilding",
        title: "Harbor Light",
        body: "Invented harbor light.",
        authorityStatus: "approved",
        worldScope: "book",
      });
      const applied = await previewAndApply(source, {
        viewingProjectId: bookA.id,
        destinationProjectId: bookB.id,
        recordIds: [RECORD],
      });
      expect(applied.status).toBe("applied");
      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(1);
      const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      expect((await target.db.record.findUniqueOrThrow({ where: { id: RECORD } })).projectId).toBe(bookB.id);
    } finally {
      await source.cleanup();
      await target.cleanup();
    }
  });
});
