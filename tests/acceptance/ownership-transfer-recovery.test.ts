import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  OWNERSHIP_TRANSFER_ACTION,
  OWNERSHIP_TRANSFER_KIND,
} from "@/backup/ownershipTransferLineage";
import { sha256, stableStringify } from "@/domain/json";
import {
  backupChecksum,
  createWorkspaceBackup,
  restoreWorkspaceBackup,
  validateWorkspaceBackup,
  type WorkspaceBackup,
} from "@/server/services/backupService";
import { addRecordImages } from "@/server/services/imageService";
import { linkReference } from "@/server/services/linkService";
import { createProject, createWorkspace } from "@/server/services/projectService";
import { addReadingPin } from "@/server/services/readingPinService";
import { createRecord, moveRecordToTrash, updateRecord } from "@/server/services/recordService";
import { addEditorialPreference } from "@/server/services/editorialVocabularyService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { deleteFromTrash, restoreProject, trashProject } from "@/server/services/trashService";
import { createTestDb, type TestDb } from "../helpers";
import { makePng } from "../imageFixtures";

const RECORD = "rec_transfer_harbor";
const CHAPTER = "rec_transfer_chapter";
const PLACE_B = "rec_transfer_place_b";

function resign(backup: WorkspaceBackup): WorkspaceBackup {
  const { checksum: _ignored, ...body } = backup;
  return { ...body, checksum: backupChecksum(body) } as WorkspaceBackup;
}

function olderSourceHomeRuleFails(backup: WorkspaceBackup): boolean {
  const home = new Map(backup.records.map((record) => [record.id, record.projectId]));
  const sourceProject = new Map(backup.sources.map((source) => [source.id, source.projectId]));
  return backup.revisions.some((revision) => sourceProject.get(revision.sourceId) !== home.get(revision.recordId));
}

async function addProofreadRun(
  db: TestDb["db"],
  input: { workspaceId: string; projectId: string; recordId: string; id: string },
) {
  await db.proofreadRun.create({
    data: {
      id: input.id,
      workspaceId: input.workspaceId,
      projectId: input.projectId,
      recordId: input.recordId,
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
}

async function writeTransferEvent(
  db: TestDb["db"],
  input: {
    auditId: string;
    eventId: string;
    sequence: number;
    recordId: string;
    recordRevision: number;
    fromProjectId: string;
    toProjectId: string;
    workspaceId: string;
    imageIds?: string[];
    proofreadRunIds?: string[];
    transferredAt?: string;
    action?: string;
    kind?: string;
    omit?: string;
  },
) {
  const details: Record<string, unknown> = {
    kind: input.kind ?? OWNERSHIP_TRANSFER_KIND,
    eventId: input.eventId,
    sequence: input.sequence,
    recordId: input.recordId,
    recordRevision: input.recordRevision,
    fromProjectId: input.fromProjectId,
    toProjectId: input.toProjectId,
    workspaceId: input.workspaceId,
    imageIds: input.imageIds ?? [],
    proofreadRunIds: input.proofreadRunIds ?? [],
    transferredAt: input.transferredAt ?? "2026-12-20T18:00:00.000Z",
    previewToken: `preview_${input.eventId}`,
  };
  if (input.omit) delete details[input.omit];
  await db.auditEntry.create({
    data: {
      id: input.auditId,
      projectId: input.toProjectId,
      action: input.action ?? OWNERSHIP_TRANSFER_ACTION,
      actor: "fixture",
      summary: "Synthetic ownership-transfer fixture",
      detailsJson: stableStringify(details),
    },
  });
}

async function relocateRecordHome(
  db: TestDb["db"],
  recordId: string,
  toProjectId: string,
  extras: { imageIds?: string[]; proofreadRunIds?: string[] } = {},
) {
  await db.record.update({ where: { id: recordId }, data: { projectId: toProjectId } });
  if (extras.imageIds?.length) {
    await db.recordImage.updateMany({ where: { id: { in: extras.imageIds } }, data: { projectId: toProjectId } });
  }
  if (extras.proofreadRunIds?.length) {
    await db.proofreadRun.updateMany({ where: { id: { in: extras.proofreadRunIds } }, data: { projectId: toProjectId } });
  }
}

async function seedSeriesWorkspace(t: TestDb, worldScope: "book" | "series" = "series") {
  const workspace = await createWorkspace(t.db, { name: "Transfer Press" });
  const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Harbor Cycle" });
  const bookA = await createProject(t.db, { workspaceId: workspace.id, title: "Book A" });
  const bookB = await createProject(t.db, { workspaceId: workspace.id, title: "Book B" });
  const bookC = await createProject(t.db, { workspaceId: workspace.id, title: "Book C" });
  await createSeriesMembership(t.db, { seriesId: series.id, projectId: bookA.id });
  await createSeriesMembership(t.db, { seriesId: series.id, projectId: bookB.id });
  await createSeriesMembership(t.db, { seriesId: series.id, projectId: bookC.id });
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
  await createRecord(t.db, bookB.id, {
    recordId: PLACE_B,
    type: "worldbuilding",
    title: "Book B quay",
    body: "Invented quay.",
    authorityStatus: "draft",
    worldScope: "series",
  });
  return { workspace, series, bookA, bookB, bookC };
}

async function seedStandaloneWorkspace(t: TestDb) {
  const workspace = await createWorkspace(t.db, { name: "Standalone Press" });
  const bookA = await createProject(t.db, { workspaceId: workspace.id, title: "Standalone A" });
  const bookB = await createProject(t.db, { workspaceId: workspace.id, title: "Standalone B" });
  await createRecord(t.db, bookA.id, {
    recordId: RECORD,
    type: "worldbuilding",
    title: "Harbor Light",
    body: "Invented harbor light.",
    authorityStatus: "approved",
    worldScope: "book",
  });
  return { workspace, bookA, bookB };
}

describe("ownership-transfer recovery prerequisite", () => {
  let source: TestDb | undefined;
  let target: TestDb | undefined;

  afterEach(async () => {
    await source?.cleanup();
    await target?.cleanup();
    source = undefined;
    target = undefined;
  });

  it("keeps non-transfer source/home and same-project citation refusals", async () => {
    source = await createTestDb();
    target = await createTestDb();
    const { workspace, bookA, bookB } = await seedSeriesWorkspace(source);
    await linkReference(source.db, bookA.id, CHAPTER, RECORD);
    const backup = await createWorkspaceBackup(source.db, workspace.id);
    expect(backup.formatVersion).toBe(2);

    const movedHome = resign({
      ...backup,
      records: backup.records.map((record) => (record.id === RECORD ? { ...record, projectId: bookB.id } : record)),
    });
    const mismatch = await validateWorkspaceBackup(target.db, movedHome, { idStrategy: "preserve" });
    expect(mismatch.ok).toBe(false);
    expect(mismatch.issues.some((issue) => issue.message.includes("provenance belongs to another project"))).toBe(true);

    const foreignLink = resign({
      ...backup,
      records: backup.records.map((record) => (record.id === RECORD ? { ...record, projectId: bookB.id } : record)),
      sources: backup.sources.map((entry) => entry),
    });
    const citation = await restoreWorkspaceBackup(target.db, foreignLink, { idStrategy: "preserve" });
    expect(citation.ok).toBe(false);
    expect(await target.db.workspace.count()).toBe(0);
    expect(await target.db.record.count()).toBe(0);

    await source.cleanup();
    await target.cleanup();
    source = await createTestDb();
    target = await createTestDb();
    const standalone = await seedStandaloneWorkspace(source);
    const v1 = await createWorkspaceBackup(source.db, standalone.workspace.id);
    expect(v1.formatVersion).toBe(1);
    const v1Mismatch = resign({
      ...v1,
      records: v1.records.map((record) => (record.id === RECORD ? { ...record, projectId: standalone.bookB.id } : record)),
    });
    const v1Check = await validateWorkspaceBackup(target.db, v1Mismatch, { idStrategy: "preserve" });
    expect(v1Check.ok).toBe(false);
    expect(v1Check.issues.some((issue) => issue.message.includes("provenance belongs to another project"))).toBe(true);
    expect(await target.db.workspace.count()).toBe(0);
  });

  it("round-trips a synthetic A to B transfer and reconstructs historical source ownership", async () => {
    source = await createTestDb();
    target = await createTestDb();
    const { workspace, bookA, bookB } = await seedSeriesWorkspace(source);
    const images = await addRecordImages(
      source.db,
      bookA.id,
      RECORD,
      [{ filename: "lamp.png", bytes: makePng(2, 2) }],
      { confirmProtected: false },
    );
    await addProofreadRun(source.db, {
      workspaceId: workspace.id,
      projectId: bookA.id,
      recordId: RECORD,
      id: "prf_transfer_one",
    });
    await relocateRecordHome(source.db, RECORD, bookB.id, {
      imageIds: images.map((image) => image.id),
      proofreadRunIds: ["prf_transfer_one"],
    });
    await writeTransferEvent(source.db, {
      auditId: "aud_transfer_ab",
      eventId: "evt_transfer_ab",
      sequence: 1,
      recordId: RECORD,
      recordRevision: 1,
      fromProjectId: bookA.id,
      toProjectId: bookB.id,
      workspaceId: workspace.id,
      imageIds: images.map((image) => image.id),
      proofreadRunIds: ["prf_transfer_one"],
    });
    await updateRecord(source.db, bookB.id, {
      recordId: RECORD,
      expectedRevision: 1,
      body: "Invented harbor light, revised in Book B.",
    });

    const backup = await createWorkspaceBackup(source.db, workspace.id);
    expect(backup.auditEntries.some((entry) => entry.action === OWNERSHIP_TRANSFER_ACTION)).toBe(true);
    expect(olderSourceHomeRuleFails(backup)).toBe(true);
    const rev1 = backup.revisions.find((revision) => revision.recordId === RECORD && revision.revisionNumber === 1)!;
    const rev2 = backup.revisions.find((revision) => revision.recordId === RECORD && revision.revisionNumber === 2)!;
    expect(backup.sources.find((entry) => entry.id === rev1.sourceId)?.projectId).toBe(bookA.id);
    expect(backup.sources.find((entry) => entry.id === rev2.sourceId)?.projectId).toBe(bookB.id);
    expect(backup.records.find((record) => record.id === RECORD)?.projectId).toBe(bookB.id);
    expect(backup.recordImages?.every((image) => image.recordId !== RECORD || image.projectId === bookB.id)).toBe(true);

    const restored = await restoreWorkspaceBackup(target.db, JSON.stringify(backup), { idStrategy: "preserve" });
    expect(restored.ok).toBe(true);
    const again = await createWorkspaceBackup(target.db, workspace.id);
    expect(again.records.find((record) => record.id === RECORD)?.projectId).toBe(bookB.id);
    const restoredRev1 = again.revisions.find((revision) => revision.recordId === RECORD && revision.revisionNumber === 1)!;
    expect(again.sources.find((entry) => entry.id === restoredRev1.sourceId)?.projectId).toBe(bookA.id);
    expect(again.auditEntries.filter((entry) => entry.action === OWNERSHIP_TRANSFER_ACTION)).toHaveLength(1);
  });

  it("round-trips a version 3 backup of series membership and ownership-transfer lineage", async () => {
    source = await createTestDb();
    target = await createTestDb();
    const { workspace, series, bookA, bookB, bookC } = await seedSeriesWorkspace(source);
    await source.db.project.update({ where: { id: bookA.id }, data: { seriesName: "Harbor leftover", assignmentRevision: 2 } });
    await source.db.project.update({ where: { id: bookB.id }, data: { seriesName: "Different leftover" } });
    await addEditorialPreference(source.db, { projectId: bookA.id, kind: "avoid", phrase: "ledger" });
    await relocateRecordHome(source.db, RECORD, bookB.id);
    await writeTransferEvent(source.db, {
      auditId: "aud_transfer_v3",
      eventId: "evt_transfer_v3",
      sequence: 1,
      recordId: RECORD,
      recordRevision: 1,
      fromProjectId: bookA.id,
      toProjectId: bookB.id,
      workspaceId: workspace.id,
    });

    const backup = await createWorkspaceBackup(source.db, workspace.id);
    expect(backup.formatVersion).toBe(3);
    if (backup.formatVersion !== 3) throw new Error("expected version 3");
    expect(backup.series.map((row) => row.id)).toEqual([series.id]);
    expect(backup.seriesMemberships.map((row) => row.projectId).sort()).toEqual([bookA.id, bookB.id, bookC.id].sort());
    expect(backup.projects.find((project) => project.id === bookA.id)?.seriesName).toBe("Harbor leftover");
    expect(backup.projects.find((project) => project.id === bookA.id)?.assignmentRevision).toBe(2);
    expect(backup.records.find((record) => record.id === RECORD)?.projectId).toBe(bookB.id);
    expect(backup.auditEntries.some((entry) => entry.action === OWNERSHIP_TRANSFER_ACTION)).toBe(true);
    expect(backup.editorialPreferences).toHaveLength(1);

    const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
    expect(restored.ok).toBe(true);
    const again = await createWorkspaceBackup(target.db, workspace.id);
    expect(again.formatVersion).toBe(3);
    if (again.formatVersion !== 3) throw new Error("expected version 3");
    expect(again.series.map((row) => row.id)).toEqual([series.id]);
    expect(again.seriesMemberships).toHaveLength(3);
    expect(again.records.find((record) => record.id === RECORD)?.projectId).toBe(bookB.id);
    const restoredRev1 = again.revisions.find((revision) => revision.recordId === RECORD && revision.revisionNumber === 1)!;
    expect(again.sources.find((entry) => entry.id === restoredRev1.sourceId)?.projectId).toBe(bookA.id);
    expect(again.auditEntries.filter((entry) => entry.action === OWNERSHIP_TRANSFER_ACTION)).toHaveLength(1);
    expect(again.editorialPreferences).toHaveLength(1);
    expect((await target.db.project.findUniqueOrThrow({ where: { id: bookA.id } })).seriesName).toBe("Harbor leftover");
  });

  it("reconstructs A to B to C and two transfers at the same revision by sequence", async () => {
    source = await createTestDb();
    target = await createTestDb();
    const { workspace, bookA, bookB, bookC } = await seedSeriesWorkspace(source);
    await relocateRecordHome(source.db, RECORD, bookB.id);
    await writeTransferEvent(source.db, {
      auditId: "aud_transfer_ab",
      eventId: "evt_transfer_ab",
      sequence: 1,
      recordId: RECORD,
      recordRevision: 1,
      fromProjectId: bookA.id,
      toProjectId: bookB.id,
      workspaceId: workspace.id,
      transferredAt: "2026-12-20T18:00:00.000Z",
    });
    await relocateRecordHome(source.db, RECORD, bookC.id);
    await writeTransferEvent(source.db, {
      auditId: "aud_transfer_bc",
      eventId: "evt_transfer_bc",
      sequence: 2,
      recordId: RECORD,
      recordRevision: 1,
      fromProjectId: bookB.id,
      toProjectId: bookC.id,
      workspaceId: workspace.id,
      transferredAt: "2026-12-20T18:00:00.000Z",
    });

    const backup = await createWorkspaceBackup(source.db, workspace.id);
    const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
    expect(restored.ok).toBe(true);
    expect((await target.db.record.findUniqueOrThrow({ where: { id: RECORD } })).projectId).toBe(bookC.id);
    const sourceRow = await target.db.revision.findFirstOrThrow({
      where: { recordId: RECORD, revisionNumber: 1 },
      include: { source: true },
    });
    expect(sourceRow.source.projectId).toBe(bookA.id);
    expect(await target.db.auditEntry.count({ where: { action: OWNERSHIP_TRANSFER_ACTION } })).toBe(2);
  });

  it("refuses missing, malformed, contradictory, and incomplete lineage without writing", async () => {
    source = await createTestDb();
    target = await createTestDb();
    const { workspace, bookA, bookB } = await seedSeriesWorkspace(source);
    await relocateRecordHome(source.db, RECORD, bookB.id);
    await writeTransferEvent(source.db, {
      auditId: "aud_transfer_ab",
      eventId: "evt_transfer_ab",
      sequence: 1,
      recordId: RECORD,
      recordRevision: 1,
      fromProjectId: bookA.id,
      toProjectId: bookB.id,
      workspaceId: workspace.id,
    });
    const backup = await createWorkspaceBackup(source.db, workspace.id);

    const missingEvent = resign({
      ...backup,
      auditEntries: backup.auditEntries.filter((entry) => entry.action !== OWNERSHIP_TRANSFER_ACTION),
      counts: {
        ...backup.counts,
        auditEntries: backup.auditEntries.filter((entry) => entry.action !== OWNERSHIP_TRANSFER_ACTION).length,
      },
    } as WorkspaceBackup);
    expect((await restoreWorkspaceBackup(target.db, missingEvent, { idStrategy: "preserve" })).ok).toBe(false);

    const malformed = resign({
      ...backup,
      auditEntries: backup.auditEntries.map((entry) =>
        entry.action === OWNERSHIP_TRANSFER_ACTION
          ? { ...entry, detailsJson: stableStringify({ kind: OWNERSHIP_TRANSFER_KIND, recordId: RECORD }) }
          : entry,
      ),
    });
    expect((await validateWorkspaceBackup(target.db, malformed, { idStrategy: "preserve" })).ok).toBe(false);

    const skipped = resign({
      ...backup,
      auditEntries: backup.auditEntries.map((entry) =>
        entry.action === OWNERSHIP_TRANSFER_ACTION
          ? {
              ...entry,
              detailsJson: stableStringify({
                ...JSON.parse(entry.detailsJson),
                sequence: 2,
              }),
            }
          : entry,
      ),
    });
    expect((await validateWorkspaceBackup(target.db, skipped, { idStrategy: "preserve" })).ok).toBe(false);

    const duplicate = resign({
      ...backup,
      auditEntries: [
        ...backup.auditEntries,
        {
          ...backup.auditEntries.find((entry) => entry.action === OWNERSHIP_TRANSFER_ACTION)!,
          id: "aud_transfer_dup",
        },
      ],
      counts: { ...backup.counts, auditEntries: backup.counts.auditEntries + 1 },
    } as WorkspaceBackup);
    expect((await validateWorkspaceBackup(target.db, duplicate, { idStrategy: "preserve" })).ok).toBe(false);

    const unused = resign({
      ...backup,
      records: backup.records.map((record) => (record.id === RECORD ? { ...record, projectId: bookA.id } : record)),
      recordImages: backup.recordImages?.map((image) =>
        image.recordId === RECORD ? { ...image, projectId: bookA.id } : image,
      ),
    });
    expect((await validateWorkspaceBackup(target.db, unused, { idStrategy: "preserve" })).ok).toBe(false);

    const missingProject = resign({
      ...backup,
      auditEntries: backup.auditEntries.map((entry) =>
        entry.action === OWNERSHIP_TRANSFER_ACTION
          ? {
              ...entry,
              detailsJson: stableStringify({
                ...JSON.parse(entry.detailsJson),
                fromProjectId: "prj_missing_home",
              }),
            }
          : entry,
      ),
    });
    expect((await validateWorkspaceBackup(target.db, missingProject, { idStrategy: "preserve" })).ok).toBe(false);

    const shapedOnAssign = resign({
      ...backup,
      auditEntries: [
        ...backup.auditEntries,
        {
          id: "aud_fake_assign",
          projectId: bookB.id,
          action: "project.assign",
          actor: "fixture",
          sourceId: null,
          packageId: null,
          summary: "Not lineage",
          detailsJson: backup.auditEntries.find((entry) => entry.action === OWNERSHIP_TRANSFER_ACTION)!.detailsJson,
          createdAt: backup.createdAt,
        },
      ],
      counts: { ...backup.counts, auditEntries: backup.counts.auditEntries + 1 },
    } as WorkspaceBackup);
    expect((await validateWorkspaceBackup(target.db, shapedOnAssign, { idStrategy: "preserve" })).ok).toBe(false);

    expect(await target.db.workspace.count()).toBe(0);
    expect(await target.db.auditEntry.count()).toBe(0);
  });

  it("accepts a trashed former home and refuses its permanent deletion while lineage remains", async () => {
    source = await createTestDb();
    target = await createTestDb();
    const workspace = await createWorkspace(source.db, { name: "Trash Press" });
    const bookA = await createProject(source.db, { workspaceId: workspace.id, title: "Trash A" });
    const bookB = await createProject(source.db, { workspaceId: workspace.id, title: "Trash B" });
    const bookC = await createProject(source.db, { workspaceId: workspace.id, title: "Trash C" });
    await createRecord(source.db, bookA.id, {
      recordId: RECORD,
      type: "worldbuilding",
      title: "Harbor Light",
      body: "Invented harbor light.",
      authorityStatus: "approved",
      worldScope: "book",
    });
    await relocateRecordHome(source.db, RECORD, bookB.id);
    await writeTransferEvent(source.db, {
      auditId: "aud_transfer_ab",
      eventId: "evt_transfer_ab",
      sequence: 1,
      recordId: RECORD,
      recordRevision: 1,
      fromProjectId: bookA.id,
      toProjectId: bookB.id,
      workspaceId: workspace.id,
    });
    await relocateRecordHome(source.db, RECORD, bookC.id);
    await writeTransferEvent(source.db, {
      auditId: "aud_transfer_bc",
      eventId: "evt_transfer_bc",
      sequence: 2,
      recordId: RECORD,
      recordRevision: 1,
      fromProjectId: bookB.id,
      toProjectId: bookC.id,
      workspaceId: workspace.id,
    });

    await trashProject(source.db, { projectId: bookA.id, actor: "author" });
    const trashedBackup = await createWorkspaceBackup(source.db, workspace.id);
    expect(trashedBackup.projects.find((project) => project.id === bookA.id)?.trashedAt).toBeTruthy();
    expect((await restoreWorkspaceBackup(target.db, trashedBackup, { idStrategy: "preserve" })).ok).toBe(true);
    await restoreProject(source.db, { projectId: bookA.id, actor: "author" });
    expect((await source.db.record.findUniqueOrThrow({ where: { id: RECORD } })).projectId).toBe(bookC.id);

    await trashProject(source.db, { projectId: bookA.id, actor: "author" });
    await trashProject(source.db, { projectId: bookB.id, actor: "author" });
    const backupsDir = mkdtempSync(path.join(tmpdir(), "wp7f-trash-"));
    const refusedA = await deleteFromTrash(
      source.db,
      { kind: "project", projectId: bookA.id },
      { databaseFile: source.file, backupsDir, actor: "author" },
    );
    expect(refusedA.ok).toBe(false);
    if (!refusedA.ok) {
      expect(refusedA.issues[0]?.code).toBe("DELETE_BLOCKED");
      expect(refusedA.issues[0]?.message).toContain(RECORD);
    }
    const refusedB = await deleteFromTrash(
      source.db,
      { kind: "project", projectId: bookB.id },
      { databaseFile: source.file, backupsDir, actor: "author" },
    );
    expect(refusedB.ok).toBe(false);
    expect(await source.db.project.count({ where: { id: { in: [bookA.id, bookB.id] } } })).toBe(2);

    const trashedRecord = await moveRecordToTrash(source.db, bookC.id, RECORD, false);
    const refusedWhileTrashed = await deleteFromTrash(
      source.db,
      { kind: "project", projectId: bookA.id },
      { databaseFile: source.file, backupsDir, actor: "author" },
    );
    expect(refusedWhileTrashed.ok).toBe(false);

    const deletedRecord = await deleteFromTrash(
      source.db,
      { kind: "records", projectId: bookC.id, batchId: trashedRecord.batchId },
      { databaseFile: source.file, backupsDir, actor: "author" },
    );
    expect(deletedRecord.ok).toBe(true);
    const deletedA = await deleteFromTrash(
      source.db,
      { kind: "project", projectId: bookA.id },
      { databaseFile: source.file, backupsDir, actor: "author" },
    );
    expect(deletedA.ok).toBe(true);
  });

  it("round-trips a series-compatible former-home citation and refuses a book-scoped one", async () => {
    source = await createTestDb();
    target = await createTestDb();
    const seriesWorld = await seedSeriesWorkspace(source, "series");
    await linkReference(source.db, seriesWorld.bookA.id, CHAPTER, RECORD);
    await addReadingPin(source.db, seriesWorld.bookA.id, "", RECORD);
    await relocateRecordHome(source.db, RECORD, seriesWorld.bookB.id);
    await writeTransferEvent(source.db, {
      auditId: "aud_transfer_ab",
      eventId: "evt_transfer_ab",
      sequence: 1,
      recordId: RECORD,
      recordRevision: 1,
      fromProjectId: seriesWorld.bookA.id,
      toProjectId: seriesWorld.bookB.id,
      workspaceId: seriesWorld.workspace.id,
    });
    const seriesBackup = await createWorkspaceBackup(source.db, seriesWorld.workspace.id);
    expect((await restoreWorkspaceBackup(target.db, seriesBackup, { idStrategy: "preserve" })).ok).toBe(true);
    expect(await target.db.recordLink.count()).toBe(1);
    expect(await target.db.readingPin.count()).toBe(1);

    await source.cleanup();
    await target.cleanup();
    source = await createTestDb();
    target = await createTestDb();
    const bookWorld = await seedSeriesWorkspace(source, "book");
    await linkReference(source.db, bookWorld.bookA.id, CHAPTER, RECORD);
    await relocateRecordHome(source.db, RECORD, bookWorld.bookB.id);
    await writeTransferEvent(source.db, {
      auditId: "aud_transfer_ab",
      eventId: "evt_transfer_ab",
      sequence: 1,
      recordId: RECORD,
      recordRevision: 1,
      fromProjectId: bookWorld.bookA.id,
      toProjectId: bookWorld.bookB.id,
      workspaceId: bookWorld.workspace.id,
    });
    await expect(createWorkspaceBackup(source.db, bookWorld.workspace.id)).rejects.toThrow(/missing record/);
  });

  it("refuses restore when images or proofread runs do not follow current home", async () => {
    source = await createTestDb();
    target = await createTestDb();
    const { workspace, bookA, bookB } = await seedSeriesWorkspace(source);
    const images = await addRecordImages(
      source.db,
      bookA.id,
      RECORD,
      [{ filename: "lamp.png", bytes: makePng(2, 2) }],
      { confirmProtected: false },
    );
    await addProofreadRun(source.db, {
      workspaceId: workspace.id,
      projectId: bookA.id,
      recordId: RECORD,
      id: "prf_transfer_one",
    });
    await source.db.record.update({ where: { id: RECORD }, data: { projectId: bookB.id } });
    await writeTransferEvent(source.db, {
      auditId: "aud_transfer_ab",
      eventId: "evt_transfer_ab",
      sequence: 1,
      recordId: RECORD,
      recordRevision: 1,
      fromProjectId: bookA.id,
      toProjectId: bookB.id,
      workspaceId: workspace.id,
      imageIds: images.map((image) => image.id),
      proofreadRunIds: ["prf_transfer_one"],
    });
    await expect(createWorkspaceBackup(source.db, workspace.id)).rejects.toThrow(/Image|Proofread run/);
  });

  it("keeps version 1 readable, remaps transfer ids, and accepts unknown audit actions", async () => {
    source = await createTestDb();
    target = await createTestDb();
    const standalone = await seedStandaloneWorkspace(source);
    const v1Before = await createWorkspaceBackup(source.db, standalone.workspace.id);
    expect(v1Before.formatVersion).toBe(1);
    expect((await restoreWorkspaceBackup(target.db, v1Before, { idStrategy: "preserve" })).ok).toBe(true);

    await target.cleanup();
    target = await createTestDb();
    await relocateRecordHome(source.db, RECORD, standalone.bookB.id);
    await writeTransferEvent(source.db, {
      auditId: "aud_transfer_ab",
      eventId: "evt_transfer_ab",
      sequence: 1,
      recordId: RECORD,
      recordRevision: 1,
      fromProjectId: standalone.bookA.id,
      toProjectId: standalone.bookB.id,
      workspaceId: standalone.workspace.id,
    });
    await source.db.auditEntry.create({
      data: {
        id: "aud_unknown_action",
        projectId: standalone.bookB.id,
        action: "future.unknown",
        actor: "fixture",
        summary: "Unknown action remains readable",
        detailsJson: stableStringify({ note: "ordinary unknown action" }),
      },
    });
    const v1Transfer = await createWorkspaceBackup(source.db, standalone.workspace.id);
    expect(v1Transfer.formatVersion).toBe(1);
    expect(olderSourceHomeRuleFails(v1Transfer)).toBe(true);
    const remapped = await restoreWorkspaceBackup(target.db, v1Transfer, { idStrategy: "remap" });
    expect(remapped.ok).toBe(true);
    if (!remapped.ok) return;
    const copy = await createWorkspaceBackup(target.db, remapped.workspaceId);
    const moved = copy.records.find((record) => record.title === "Harbor Light")!;
    expect(moved.projectId).not.toBe(standalone.bookB.id);
    const first = copy.revisions.find((revision) => revision.recordId === moved.id && revision.revisionNumber === 1)!;
    expect(copy.sources.find((entry) => entry.id === first.sourceId)?.projectId).not.toBe(moved.projectId);
    const event = copy.auditEntries.find((entry) => entry.action === OWNERSHIP_TRANSFER_ACTION)!;
    const details = JSON.parse(event.detailsJson) as { recordId: string; fromProjectId: string; toProjectId: string };
    expect(details.recordId).toBe(moved.id);
    expect(details.toProjectId).toBe(moved.projectId);
    expect(copy.auditEntries.some((entry) => entry.action === "future.unknown")).toBe(true);
  });
});
