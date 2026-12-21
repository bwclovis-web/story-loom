import type { RecordType } from "@/domain/recordTypes";
import type { DbOrTx } from "@/server/db";
import { listManuscriptInBookOrder } from "./searchService";
import {
  addSensoryCounts,
  emptySensoryCounts,
  scanSensoryText,
  sensoryDensity,
  sensorySavedBodyIdentity,
  type SensoryCounts,
  type SensoryDensity,
  type SensoryOccurrence,
} from "@/writing/sensoryAnalysis";

export interface SensoryRecordReport {
  id: string;
  type: RecordType;
  title: string;
  parentTitle: string | null;
  parentRecordId: string | null;
  currentRevision: number;
  savedBodyIdentity: string;
  words: number;
  counts: SensoryCounts;
  density: SensoryDensity;
  occurrences: SensoryOccurrence[];
}

export interface SensoryChapterReport {
  id: string;
  title: string;
  words: number;
  counts: SensoryCounts;
  density: SensoryDensity;
  recordIds: string[];
}

export interface ManuscriptSensoryResult {
  manuscript: {
    words: number;
    counts: SensoryCounts;
    density: SensoryDensity;
  };
  chapters: SensoryChapterReport[];
  records: SensoryRecordReport[];
}

/** Saved manuscript chapters and scenes only, in book order. No writes. */
export async function runManuscriptSensoryAnalysis(
  db: DbOrTx,
  input: { projectId: string; draftId?: string | null; hasDrafts?: boolean },
): Promise<ManuscriptSensoryResult> {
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

  const records: SensoryRecordReport[] = [];
  for (const row of manuscriptRows) {
    const scan = scanSensoryText(row.body);
    records.push({
      id: row.id,
      type: row.type,
      title: row.title,
      parentTitle: row.parentTitle,
      parentRecordId: parentById.get(row.id) ?? null,
      currentRevision: row.currentRevision,
      savedBodyIdentity: sensorySavedBodyIdentity(row.body),
      words: scan.words,
      counts: scan.counts,
      density: scan.density,
      occurrences: scan.occurrences,
    });
  }

  const manuscriptCounts = emptySensoryCounts();
  let manuscriptWords = 0;
  for (const record of records) {
    manuscriptWords += record.words;
    addSensoryCounts(manuscriptCounts, record.counts);
  }

  const chapters: SensoryChapterReport[] = [];
  for (const record of records) {
    if (record.type !== "manuscript_chapter") continue;
    const counts = emptySensoryCounts();
    addSensoryCounts(counts, record.counts);
    let words = record.words;
    const recordIds = [record.id];
    for (const scene of records) {
      if (scene.type !== "manuscript_scene" || scene.parentRecordId !== record.id) continue;
      addSensoryCounts(counts, scene.counts);
      words += scene.words;
      recordIds.push(scene.id);
    }
    chapters.push({
      id: record.id,
      title: record.title,
      words,
      counts,
      density: sensoryDensity(counts, words),
      recordIds,
    });
  }

  return {
    manuscript: {
      words: manuscriptWords,
      counts: manuscriptCounts,
      density: sensoryDensity(manuscriptCounts, manuscriptWords),
    },
    chapters,
    records,
  };
}
