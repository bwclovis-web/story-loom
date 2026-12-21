import type { RecordType } from "@/domain/recordTypes";
import type { DbOrTx } from "@/server/db";
import { listManuscriptInBookOrder } from "./searchService";
import {
  manuscriptSavedBodyIdentity,
  scanManuscriptText,
  type DialogueProportion,
  type ManuscriptFinding,
  type SentenceRhythmStats,
} from "@/writing/manuscriptAnalysis";

export interface ManuscriptReviewRecordReport {
  id: string;
  type: RecordType;
  title: string;
  parentTitle: string | null;
  parentRecordId: string | null;
  currentRevision: number;
  savedBodyIdentity: string;
  words: number;
  dialogue: DialogueProportion;
  rhythm: SentenceRhythmStats;
  findings: ManuscriptFinding[];
}

export interface ManuscriptReviewChapterReport {
  id: string;
  title: string;
  words: number;
  dialogue: DialogueProportion;
  rhythm: SentenceRhythmStats;
  recordIds: string[];
}

export interface ManuscriptReviewResult {
  manuscript: {
    words: number;
    dialogue: DialogueProportion;
    rhythm: SentenceRhythmStats;
  };
  chapters: ManuscriptReviewChapterReport[];
  records: ManuscriptReviewRecordReport[];
}

/** Saved manuscript chapters and scenes only, in book order. No writes. */
export async function runManuscriptReviewAnalysis(
  db: DbOrTx,
  input: { projectId: string; draftId?: string | null; hasDrafts?: boolean },
): Promise<ManuscriptReviewResult> {
  const rows = await listManuscriptInBookOrder(db, input);
  const manuscriptRows = rows.filter((row) => row.type === "manuscript_chapter" || row.type === "manuscript_scene");
  const manuscriptIds = manuscriptRows.map((row) => row.id);
  const structureRows =
    manuscriptIds.length === 0
      ? ([] as Array<{ id: string; parentRecordId: string | null }>)
      : await db.record.findMany({
          where: { projectId: input.projectId, trashedAt: null, id: { in: manuscriptIds } },
          select: { id: true, parentRecordId: true },
        });
  const parentById = new Map(structureRows.map((row) => [row.id, row.parentRecordId] as const));

  const records: ManuscriptReviewRecordReport[] = [];
  const bodyById = new Map<string, string>();

  for (const row of manuscriptRows) {
    const scan = scanManuscriptText(row.body);
    bodyById.set(row.id, row.body);
    records.push({
      id: row.id,
      type: row.type,
      title: row.title,
      parentTitle: row.parentTitle,
      parentRecordId: parentById.get(row.id) ?? null,
      currentRevision: row.currentRevision,
      savedBodyIdentity: manuscriptSavedBodyIdentity(row.body),
      words: scan.words,
      dialogue: scan.dialogue,
      rhythm: scan.rhythm,
      findings: scan.findings,
    });
  }

  const manuscriptBody = manuscriptRows.map((row) => row.body).filter((body) => body.trim()).join("\n\n");
  const manuscriptScan = scanManuscriptText(manuscriptBody);

  const chapters: ManuscriptReviewChapterReport[] = [];
  for (const record of records) {
    if (record.type !== "manuscript_chapter") continue;
    const recordIds = [record.id];
    const parts = [bodyById.get(record.id) ?? ""];
    for (const scene of records) {
      if (scene.type !== "manuscript_scene" || scene.parentRecordId !== record.id) continue;
      recordIds.push(scene.id);
      parts.push(bodyById.get(scene.id) ?? "");
    }
    const chapterScan = scanManuscriptText(parts.filter((body) => body.trim()).join("\n\n"));
    chapters.push({
      id: record.id,
      title: record.title,
      words: chapterScan.words,
      dialogue: chapterScan.dialogue,
      rhythm: chapterScan.rhythm,
      recordIds,
    });
  }

  return {
    manuscript: {
      words: manuscriptScan.words,
      dialogue: manuscriptScan.dialogue,
      rhythm: manuscriptScan.rhythm,
    },
    chapters,
    records,
  };
}