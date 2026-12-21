import {
  classifyEditorialDialogue,
  excerptHash,
  findEditorialMatches,
  type EditorialDialogueLabel,
  type EditorialPreferenceKind,
} from "@/domain/editorialVocabulary";
import { isManuscriptType, type RecordType } from "@/domain/recordTypes";
import type { DbOrTx } from "../db";
import { listProjectEditorialVocabulary } from "./editorialVocabularyService";
import { listManuscriptInBookOrder } from "./searchService";

export interface EditorialOccurrenceHit {
  preferenceId: string;
  preferenceKind: EditorialPreferenceKind;
  phrase: string;
  scope: "project" | "series";
  projectId: string;
  draftId: string | null;
  recordId: string;
  recordType: RecordType;
  recordTitle: string;
  bookOrder: number;
  revisionNumber: number;
  start: number;
  end: number;
  excerpt: string;
  dialogue: EditorialDialogueLabel;
  exceptionState: "none" | "excepted" | "unresolved";
  dismissalState: "none" | "dismissed" | "stale" | "unresolved";
  stale: boolean;
  suggestedPreferred: string[];
  href: string;
}

export interface EditorialOccurrenceCount {
  preferenceId: string;
  phrase: string;
  kind: EditorialPreferenceKind;
  count: number;
  threshold: number | null;
  overuse: boolean;
}

export interface EditorialOccurrenceReport {
  available: boolean;
  unavailableReason: string | null;
  projectId: string;
  draftId: string | null;
  hits: EditorialOccurrenceHit[];
  counts: EditorialOccurrenceCount[];
  recordCount: number;
}

function exceptionApplies(
  exception: {
    preferenceId: string;
    contextKind: string;
    draftId: string | null;
    recordId: string | null;
    citationStatus: string;
  },
  hit: { preferenceId: string; draftId: string | null; recordId: string; dialogue: EditorialDialogueLabel },
): boolean {
  if (exception.citationStatus === "unresolved") return false;
  if (exception.preferenceId !== hit.preferenceId) return false;
  if (exception.contextKind === "project" || exception.contextKind === "series" || exception.contextKind === "note") {
    return true;
  }
  if (exception.contextKind === "draft") return exception.draftId === hit.draftId;
  if (exception.contextKind === "record") return exception.recordId === hit.recordId;
  if (exception.contextKind === "dialogue") return hit.dialogue === "dialogue";
  if (exception.contextKind === "quotation") return hit.dialogue !== "narration";
  return false;
}

export async function runEditorialOccurrenceReport(
  db: DbOrTx,
  input: { projectId: string; hasDrafts: boolean; draftId: string | null },
): Promise<EditorialOccurrenceReport> {
  const lists = await listProjectEditorialVocabulary(db, input.projectId);
  if (!lists.available) {
    return {
      available: false,
      unavailableReason: lists.unavailableReason,
      projectId: input.projectId,
      draftId: input.draftId,
      hits: [],
      counts: [],
      recordCount: 0,
    };
  }

  const records = (
    await listManuscriptInBookOrder(db, {
      projectId: input.projectId,
      hasDrafts: input.hasDrafts,
      draftId: input.draftId,
    })
  ).filter((row) => isManuscriptType(row.type) && (row.type === "manuscript_chapter" || row.type === "manuscript_scene"));

  const preferences = [
    ...lists.projectPreferences.map((row) => ({ ...row, scope: "project" as const })),
    ...lists.seriesPreferences.map((row) => ({ ...row, scope: "series" as const })),
  ];
  const preferredById = new Map(
    preferences.filter((row) => row.kind === "preferred").map((row) => [row.id, row.phrase]),
  );

  const hits: EditorialOccurrenceHit[] = [];
  records.forEach((record, index) => {
    for (const preference of preferences) {
      const matches = findEditorialMatches(record.body, preference.phrase, preference.matchMode);
      for (const match of matches) {
        const dialogue = classifyEditorialDialogue(record.body, match.start, match.end);
        const exception = lists.exceptions.find((row) =>
          exceptionApplies(row, {
            preferenceId: preference.id,
            draftId: input.draftId,
            recordId: record.id,
            dialogue,
          }),
        );
        const dismissal = lists.dismissals.find(
          (row) =>
            row.preferenceId === preference.id &&
            row.recordId === record.id &&
            row.startOffset === match.start &&
            row.endOffset === match.end,
        );
        const dismissalStale =
          Boolean(dismissal) &&
          (dismissal!.revisionNumber !== record.currentRevision ||
            dismissal!.excerpt !== match.excerpt ||
            excerptHash(dismissal!.excerpt) !== excerptHash(match.excerpt));
        const suggestedPreferred = preference.linkedPreferenceIds
          .map((id) => preferredById.get(id))
          .filter((phrase): phrase is string => Boolean(phrase));
        hits.push({
          preferenceId: preference.id,
          preferenceKind: preference.kind,
          phrase: preference.phrase,
          scope: preference.scope,
          projectId: input.projectId,
          draftId: input.draftId,
          recordId: record.id,
          recordType: record.type,
          recordTitle: record.title,
          bookOrder: index + 1,
          revisionNumber: record.currentRevision,
          start: match.start,
          end: match.end,
          excerpt: match.excerpt,
          dialogue,
          exceptionState: exception
            ? exception.citationStatus === "unresolved"
              ? "unresolved"
              : "excepted"
            : lists.exceptions.some(
                  (row) => row.preferenceId === preference.id && row.citationStatus === "unresolved",
                )
              ? "unresolved"
              : "none",
          dismissalState: !dismissal
            ? "none"
            : dismissal.citationStatus === "unresolved"
              ? "unresolved"
              : dismissalStale
                ? "stale"
                : "dismissed",
          stale: dismissalStale,
          suggestedPreferred,
          href: `/projects/${encodeURIComponent(input.projectId)}/records/${encodeURIComponent(record.id)}?${new URLSearchParams(
            {
              styleStart: String(match.start),
              styleEnd: String(match.end),
            },
          )}`,
        });
      }
    }
  });

  const globalProject = lists.thresholds.find(
    (row) => row.scopeKind === "global" && row.projectId === input.projectId && row.citationStatus === "active",
  );
  const globalSeries = lists.thresholds.find(
    (row) => row.scopeKind === "global" && row.seriesId && row.citationStatus === "active",
  );
  const counts: EditorialOccurrenceCount[] = preferences.map((preference) => {
    const count = hits.filter((hit) => hit.preferenceId === preference.id).length;
    const term = lists.thresholds.find(
      (row) => row.scopeKind === "term" && row.preferenceId === preference.id && row.citationStatus === "active",
    );
    const threshold = term?.threshold ?? globalProject?.threshold ?? globalSeries?.threshold ?? null;
    return {
      preferenceId: preference.id,
      phrase: preference.phrase,
      kind: preference.kind,
      count,
      threshold,
      overuse: threshold !== null && count > threshold,
    };
  });

  return {
    available: true,
    unavailableReason: null,
    projectId: input.projectId,
    draftId: input.draftId,
    hits,
    counts,
    recordCount: records.length,
  };
}
