import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { autosaveRecord } from "@/server/services/autosaveService";
import { setRecordProtection } from "@/server/services/mutationService";
import { runManuscriptSensoryAnalysis } from "@/server/services/sensoryAnalysisService";
import { createRecord, getRecord, updateRecord } from "@/server/services/recordService";
import {
  resolveSensoryOccurrenceSelection,
  sensorySavedBodyIdentity,
} from "@/writing/sensoryAnalysis";
import { createTestDb, IDS, seedProject, snapshotState, type TestDb } from "../helpers";

async function snapshotAnalysisSafety(db: TestDb["db"]) {
  const [base, suppressions, proofreadRuns, chapterRuns, characterRuns] = await Promise.all([
    snapshotState(db),
    db.continuitySuppression.findMany({ orderBy: { id: "asc" } }),
    db.proofreadRun.findMany({ orderBy: { id: "asc" } }),
    db.chapterAnalysisRun.findMany({ orderBy: { id: "asc" } }),
    db.characterAnalysisRun.findMany({ orderBy: { id: "asc" } }),
  ]);
  return { ...base, suppressions, proofreadRuns, chapterRuns, characterRuns };
}

describe("manuscript sensory analysis", () => {
  let t: TestDb;

  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  });
  afterEach(async () => {
    await t.cleanup();
  });

  it("reads saved chapters and scenes without writing", async () => {
    await createRecord(t.db, IDS.project, {
      recordId: "rec_sensory_scene",
      type: "manuscript_scene",
      title: "Lamp room",
      body: "Mara saw the pale lamp and heard a quiet bell.",
      authorityStatus: "draft",
      parentRecordId: IDS.chapter,
    });
    const before = await snapshotAnalysisSafety(t.db);
    const result = await runManuscriptSensoryAnalysis(t.db, { projectId: IDS.project });
    expect(result.records.some((row) => row.id === IDS.chapter)).toBe(true);
    expect(result.records.some((row) => row.id === "rec_sensory_scene")).toBe(true);
    const scene = result.records.find((row) => row.id === "rec_sensory_scene")!;
    expect(scene.counts.sight).toBeGreaterThan(0);
    expect(scene.counts.sound).toBeGreaterThan(0);
    expect(scene.currentRevision).toBeGreaterThan(0);
    expect(scene.savedBodyIdentity).toBe(sensorySavedBodyIdentity("Mara saw the pale lamp and heard a quiet bell."));
    const chapter = result.chapters.find((row) => row.id === IDS.chapter)!;
    expect(chapter.counts.sight).toBeGreaterThanOrEqual(scene.counts.sight);
    expect(chapter.density.sight).toBe(chapter.words > 0 ? chapter.counts.sight / chapter.words : 0);
    expect(result.manuscript.counts.smell).toBe(0);
    expect(await snapshotAnalysisSafety(t.db)).toEqual(before);
  });

  it("marks occurrence links stale after a revision-incrementing save and does not keep old offsets", async () => {
    const first = await runManuscriptSensoryAnalysis(t.db, { projectId: IDS.project });
    const chapter = first.records.find((row) => row.id === IDS.chapter)!;
    const pinned = {
      start: 0,
      end: 3,
      revision: chapter.currentRevision,
      bodyIdentity: chapter.savedBodyIdentity,
    };
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.chapter,
      expectedRevision: chapter.currentRevision,
      body: "The ledger stayed closed in the quiet room.",
      unlockProtected: true,
    });
    const saved = await getRecord(t.db, IDS.project, IDS.chapter);
    expect(saved.currentRevision).toBeGreaterThan(pinned.revision);
    expect(
      resolveSensoryOccurrenceSelection(pinned, {
        revision: saved.currentRevision,
        bodyIdentity: sensorySavedBodyIdentity(saved.body),
      }),
    ).toEqual({ stale: true, range: null });
  });

  it("marks occurrence links stale after coalesced autosave that keeps the same revision", async () => {
    await setRecordProtection(t.db, {
      projectId: IDS.project,
      recordId: IDS.chapter,
      protected: false,
      actor: "author",
    });
    const chapter = await getRecord(t.db, IDS.project, IDS.chapter);
    const first = await autosaveRecord(t.db, IDS.project, {
      recordId: IDS.chapter,
      expectedRevision: chapter.currentRevision,
      title: chapter.title,
      body: "Mara saw the pale lamp.",
      fields: chapter.fields,
    });
    expect(first.coalesced).toBe(false);
    const pinnedRecord = await getRecord(t.db, IDS.project, IDS.chapter);
    const pinned = {
      start: 5,
      end: 8,
      revision: pinnedRecord.currentRevision,
      bodyIdentity: sensorySavedBodyIdentity(pinnedRecord.body),
    };
    const second = await autosaveRecord(t.db, IDS.project, {
      recordId: IDS.chapter,
      expectedRevision: first.revision,
      title: chapter.title,
      body: "Mara saw the pale lamp and heard a bell.",
      fields: chapter.fields,
    });
    expect(second.coalesced).toBe(true);
    expect(second.revision).toBe(pinned.revision);
    const saved = await getRecord(t.db, IDS.project, IDS.chapter);
    expect(saved.currentRevision).toBe(pinned.revision);
    expect(sensorySavedBodyIdentity(saved.body)).not.toBe(pinned.bodyIdentity);
    expect(
      resolveSensoryOccurrenceSelection(pinned, {
        revision: saved.currentRevision,
        bodyIdentity: sensorySavedBodyIdentity(saved.body),
      }),
    ).toEqual({ stale: true, range: null });
  });
});
