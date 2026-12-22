import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { autosaveRecord } from "@/server/services/autosaveService";
import { setRecordProtection } from "@/server/services/mutationService";
import { runManuscriptReviewAnalysis } from "@/server/services/manuscriptAnalysisService";
import { createRecord, getRecord, updateRecord } from "@/server/services/recordService";
import {
  manuscriptSavedBodyIdentity,
  resolveManuscriptOccurrenceSelection,
  scanManuscriptText,
} from "@/writing/manuscriptAnalysis";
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

describe("manuscript review analysis", () => {
  let t: TestDb;

  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  });
  afterEach(async () => {
    await t.cleanup();
  });

  it("reads saved chapters and scenes without writing", async () => {
    const body = 'Mara walked. "Hello," she said. She walked again through the hall.';
    await createRecord(t.db, IDS.project, {
      recordId: "rec_review_scene",
      type: "manuscript_scene",
      title: "Hall",
      body,
      authorityStatus: "draft",
      parentRecordId: IDS.chapter,
    });
    const before = await snapshotAnalysisSafety(t.db);
    const result = await runManuscriptReviewAnalysis(t.db, { projectId: IDS.project });
    expect(result.records.some((row) => row.id === IDS.chapter)).toBe(true);
    expect(result.records.some((row) => row.id === "rec_review_scene")).toBe(true);
    const scene = result.records.find((row) => row.id === "rec_review_scene")!;
    expect(scene.dialogue.dialogueWords).toBeGreaterThan(0);
    expect(scene.findings.some((row) => row.kind === "echo" || row.kind === "near_echo")).toBe(true);
    expect(scene.currentRevision).toBeGreaterThan(0);
    expect(scene.savedBodyIdentity).toBe(manuscriptSavedBodyIdentity(body));
    const chapter = result.chapters.find((row) => row.id === IDS.chapter)!;
    expect(chapter.dialogue.dialogueWords).toBeGreaterThanOrEqual(scene.dialogue.dialogueWords);
    expect(result.manuscript.rhythm.sentenceCount).toBeGreaterThan(0);
    expect(scanManuscriptText("").findings).toEqual([]);
    expect(await snapshotAnalysisSafety(t.db)).toEqual(before);
  });

  it("marks occurrence links stale after a revision-incrementing save and does not keep old offsets", async () => {
    const first = await runManuscriptReviewAnalysis(t.db, { projectId: IDS.project });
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
      resolveManuscriptOccurrenceSelection(pinned, {
        revision: saved.currentRevision,
        bodyIdentity: manuscriptSavedBodyIdentity(saved.body),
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
      body: "Mara walked on.",
      fields: chapter.fields,
    });
    expect(first.coalesced).toBe(false);
    const pinnedRecord = await getRecord(t.db, IDS.project, IDS.chapter);
    const pinned = {
      start: 5,
      end: 11,
      revision: pinnedRecord.currentRevision,
      bodyIdentity: manuscriptSavedBodyIdentity(pinnedRecord.body),
    };
    const second = await autosaveRecord(t.db, IDS.project, {
      recordId: IDS.chapter,
      expectedRevision: first.revision,
      title: chapter.title,
      body: "Mara walked through the hall.",
      fields: chapter.fields,
    });
    expect(second.coalesced).toBe(true);
    expect(second.revision).toBe(pinned.revision);
    const saved = await getRecord(t.db, IDS.project, IDS.chapter);
    expect(saved.currentRevision).toBe(pinned.revision);
    expect(manuscriptSavedBodyIdentity(saved.body)).not.toBe(pinned.bodyIdentity);
    expect(
      resolveManuscriptOccurrenceSelection(pinned, {
        revision: saved.currentRevision,
        bodyIdentity: manuscriptSavedBodyIdentity(saved.body),
      }),
    ).toEqual({ stale: true, range: null });
  });
});