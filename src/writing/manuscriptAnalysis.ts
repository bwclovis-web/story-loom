import { sha256 } from "@/domain/json";
import { countWords } from "./wordCount";

/** Heuristic finding kinds for manuscript review reports. */
export type ManuscriptFindingKind =
  | "echo"
  | "near_echo"
  | "repeated_phrase"
  | "repeated_opening"
  | "long_sentence";

export interface ManuscriptFinding {
  kind: ManuscriptFindingKind;
  start: number;
  end: number;
  detail: string;
  sentence: string;
  /** Groups repeated phrase or opening rows in the UI. */
  groupKey: string;
}

export interface SentenceRhythmStats {
  sentenceCount: number;
  meanWords: number;
  medianWords: number;
  minWords: number;
  maxWords: number;
  shortSentences: number;
  mediumSentences: number;
  longSentences: number;
  veryLongSentences: number;
}

export interface DialogueProportion {
  dialogueWords: number;
  narrationWords: number;
  totalWords: number;
  /** Dialogue words divided by total saved words. Zero when there are no words. */
  dialogueShare: number;
}

export interface ManuscriptTextReport {
  words: number;
  dialogue: DialogueProportion;
  rhythm: SentenceRhythmStats;
  findings: ManuscriptFinding[];
}

export interface ManuscriptAnalysisOptions {
  echoWordWindow?: number;
  echoMinLetters?: number;
  longSentenceWords?: number;
  mediumSentenceWords?: number;
  shortSentenceWords?: number;
  veryLongSentenceWords?: number;
  repeatedPhraseMinWords?: number;
  repeatedPhraseSizes?: readonly number[];
  maxFindings?: number;
}

const DEFAULT_OPTS: Required<ManuscriptAnalysisOptions> = {
  echoWordWindow: 12,
  echoMinLetters: 4,
  longSentenceWords: 40,
  mediumSentenceWords: 25,
  shortSentenceWords: 10,
  veryLongSentenceWords: 40,
  repeatedPhraseMinWords: 3,
  repeatedPhraseSizes: [3, 4, 5],
  maxFindings: 400,
};

interface WordToken {
  start: number;
  end: number;
  lower: string;
}

function tokenizeWords(text: string): WordToken[] {
  const tokens: WordToken[] = [];
  const re = /[\p{L}\p{M}][\p{L}\p{M}'\u2019-]*/gu;
  for (const m of text.matchAll(re)) {
    const word = m[0];
    tokens.push({ start: m.index!, end: m.index! + word.length, lower: word.toLocaleLowerCase() });
  }
  return tokens;
}

function sentenceRanges(text: string): { start: number; end: number }[] {
  const ranges: { start: number; end: number }[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (!/[.!?]/.test(ch)) continue;
    let j = i + 1;
    while (j < text.length && /[\s\u00a0]/.test(text[j]!)) j++;
    const end = j;
    if (text.slice(start, i + 1).trim()) ranges.push({ start, end });
    start = end;
    i = j - 1;
  }
  if (start < text.length && text.slice(start).trim()) ranges.push({ start, end: text.length });
  return ranges;
}

function enclosingSentence(sentences: readonly { start: number; end: number }[], pos: number, text: string): string {
  const hit = sentences.find((range) => pos >= range.start && pos < range.end);
  const slice = hit ? text.slice(hit.start, hit.end) : text;
  return slice.replace(/\s+/g, " ").trim();
}

function snippet(text: string, start: number, end: number, radius = 24): string {
  const left = Math.max(0, start - radius);
  const right = Math.min(text.length, end + radius);
  const excerpt = text.slice(left, right).replace(/\s+/g, " ").trim();
  return excerpt.length > 72 ? `${excerpt.slice(0, 69)}…` : excerpt;
}

function simpleStem(lower: string): string {
  let stem = lower;
  for (const suffix of ["ingly", "edly", "ing", "ed", "ly", "es", "s"] as const) {
    if (stem.length > suffix.length + 3 && stem.endsWith(suffix)) {
      stem = stem.slice(0, -suffix.length);
      break;
    }
  }
  return stem;
}

function pushFinding(
  out: ManuscriptFinding[],
  finding: ManuscriptFinding,
  max: number,
): boolean {
  if (out.length >= max) return false;
  out.push(finding);
  return true;
}

function dialogueProportion(text: string, totalWords: number): DialogueProportion {
  const quoted = text.match(/"[^"\n]{0,500}"|“[^”\n]{0,500}”/g) ?? [];
  const dialogueWords = Math.min(
    totalWords,
    quoted.reduce((sum, part) => sum + countWords(part), 0),
  );
  const narrationWords = totalWords - dialogueWords;
  return {
    dialogueWords,
    narrationWords,
    totalWords,
    dialogueShare: totalWords > 0 ? dialogueWords / totalWords : 0,
  };
}

function sentenceRhythmStats(
  text: string,
  opts: Required<ManuscriptAnalysisOptions>,
): SentenceRhythmStats {
  const lengths: number[] = [];
  for (const range of sentenceRanges(text)) {
    const words = countWords(text.slice(range.start, range.end));
    if (words > 0) lengths.push(words);
  }
  if (!lengths.length) {
    return {
      sentenceCount: 0,
      meanWords: 0,
      medianWords: 0,
      minWords: 0,
      maxWords: 0,
      shortSentences: 0,
      mediumSentences: 0,
      longSentences: 0,
      veryLongSentences: 0,
    };
  }
  const sorted = [...lengths].sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);
  const mid = sorted.length >> 1;
  const medianWords = sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
  let shortSentences = 0;
  let mediumSentences = 0;
  let longSentences = 0;
  let veryLongSentences = 0;
  for (const n of lengths) {
    if (n < opts.shortSentenceWords) shortSentences += 1;
    else if (n <= opts.mediumSentenceWords) mediumSentences += 1;
    else if (n < opts.veryLongSentenceWords) longSentences += 1;
    else veryLongSentences += 1;
  }
  return {
    sentenceCount: lengths.length,
    meanWords: sum / lengths.length,
    medianWords,
    minWords: sorted[0]!,
    maxWords: sorted[sorted.length - 1]!,
    shortSentences,
    mediumSentences,
    longSentences,
    veryLongSentences,
  };
}

function findEchoes(
  text: string,
  tokens: WordToken[],
  sentences: readonly { start: number; end: number }[],
  opts: Required<ManuscriptAnalysisOptions>,
  out: ManuscriptFinding[],
): void {
  const { echoWordWindow, echoMinLetters, maxFindings } = opts;
  const flagged = new Set<number>();
  for (let i = 1; i < tokens.length; i++) {
    if (out.length >= maxFindings) return;
    const t = tokens[i]!;
    if (t.lower.length < echoMinLetters || flagged.has(i)) continue;
    let repeated = false;
    for (let j = i - 1; j >= 0 && i - j < echoWordWindow; j--) {
      const prev = tokens[j]!;
      if (prev.lower.length >= echoMinLetters && prev.lower === t.lower) {
        repeated = true;
        break;
      }
    }
    if (!repeated) continue;
    flagged.add(i);
    const surface = text.slice(t.start, t.end);
    if (
      !pushFinding(
        out,
        {
          kind: "echo",
          start: t.start,
          end: t.end,
          detail: `“${surface}” repeats within ${echoWordWindow} words (${snippet(text, t.start, t.end)})`,
          sentence: enclosingSentence(sentences, t.start, text),
          groupKey: t.lower,
        },
        maxFindings,
      )
    ) {
      return;
    }
  }
}

function findNearEchoes(
  text: string,
  tokens: WordToken[],
  sentences: readonly { start: number; end: number }[],
  opts: Required<ManuscriptAnalysisOptions>,
  out: ManuscriptFinding[],
): void {
  const { echoWordWindow, echoMinLetters, maxFindings } = opts;
  const flagged = new Set<string>();
  for (let i = 1; i < tokens.length; i++) {
    if (out.length >= maxFindings) return;
    const t = tokens[i]!;
    if (t.lower.length < echoMinLetters) continue;
    const stem = simpleStem(t.lower);
    if (stem.length < echoMinLetters) continue;
    for (let j = i - 1; j >= 0 && i - j < echoWordWindow; j--) {
      const prev = tokens[j]!;
      if (prev.lower.length < echoMinLetters) continue;
      if (prev.lower === t.lower) continue;
      if (simpleStem(prev.lower) !== stem) continue;
      const key = `${stem}:${i}`;
      if (flagged.has(key)) continue;
      flagged.add(key);
      const surface = text.slice(t.start, t.end);
      const prevSurface = text.slice(prev.start, prev.end);
      if (
        !pushFinding(
          out,
          {
            kind: "near_echo",
            start: t.start,
            end: t.end,
            detail: `Near repetition “${surface}” after “${prevSurface}” within ${echoWordWindow} words`,
            sentence: enclosingSentence(sentences, t.start, text),
            groupKey: stem,
          },
          maxFindings,
        )
      ) {
        return;
      }
    }
  }
}

function phraseKey(tokens: WordToken[], startIndex: number, size: number): string | null {
  if (startIndex + size > tokens.length) return null;
  const words: string[] = [];
  for (let k = 0; k < size; k++) {
    const lower = tokens[startIndex + k]!.lower;
    if (lower.length < 2) return null;
    words.push(lower);
  }
  return words.join(" ");
}

function findRepeatedPhrases(
  text: string,
  tokens: WordToken[],
  sentences: readonly { start: number; end: number }[],
  opts: Required<ManuscriptAnalysisOptions>,
  out: ManuscriptFinding[],
): void {
  const { repeatedPhraseSizes, repeatedPhraseMinWords, maxFindings } = opts;
  for (const size of repeatedPhraseSizes) {
    if (out.length >= maxFindings) return;
    const positionsByKey = new Map<string, number[]>();
    for (let i = 0; i < tokens.length; i++) {
      const key = phraseKey(tokens, i, size);
      if (!key) continue;
      const wordCount = key.split(" ").length;
      if (wordCount < repeatedPhraseMinWords) continue;
      positionsByKey.set(key, [...(positionsByKey.get(key) ?? []), i]);
    }
    for (const [key, indexes] of [...positionsByKey.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      if (indexes.length < 2) continue;
      for (const i of indexes) {
        if (out.length >= maxFindings) return;
        const start = tokens[i]!.start;
        const end = tokens[i + size - 1]!.end;
        const surface = text.slice(start, end);
        if (
          !pushFinding(
            out,
            {
              kind: "repeated_phrase",
              start,
              end,
              detail: `Repeated phrase “${surface}” (${indexes.length} times in this saved text)`,
              sentence: enclosingSentence(sentences, start, text),
              groupKey: key,
            },
            maxFindings,
          )
        ) {
          return;
        }
      }
    }
  }
}

function findRepeatedOpenings(
  text: string,
  tokens: WordToken[],
  sentences: readonly { start: number; end: number }[],
  opts: Required<ManuscriptAnalysisOptions>,
  out: ManuscriptFinding[],
): void {
  const { maxFindings } = opts;
  const openingSize = 2;
  const byOpening = new Map<string, { start: number; end: number }[]>();
  for (const range of sentences) {
    const sentenceTokens = tokens.filter((t) => t.start >= range.start && t.end <= range.end);
    if (sentenceTokens.length < openingSize + 1) continue;
    const words = sentenceTokens.slice(0, openingSize).map((t) => t.lower);
    const key = words.join(" ");
    const start = sentenceTokens[0]!.start;
    const end = sentenceTokens[openingSize - 1]!.end;
    byOpening.set(key, [...(byOpening.get(key) ?? []), { start, end }]);
  }
  for (const [key, spans] of [...byOpening.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (spans.length < 2) continue;
    for (const span of spans) {
      if (out.length >= maxFindings) return;
      const surface = text.slice(span.start, span.end);
      if (
        !pushFinding(
          out,
          {
            kind: "repeated_opening",
            start: span.start,
            end: span.end,
            detail: `Repeated sentence opening “${surface}” (${spans.length} sentences)`,
            sentence: enclosingSentence(sentences, span.start, text),
            groupKey: key,
          },
          maxFindings,
        )
      ) {
        return;
      }
    }
  }
}

function findLongSentences(
  text: string,
  sentences: readonly { start: number; end: number }[],
  opts: Required<ManuscriptAnalysisOptions>,
  out: ManuscriptFinding[],
): void {
  const { longSentenceWords, maxFindings } = opts;
  for (const range of sentences) {
    if (out.length >= maxFindings) return;
    const words = countWords(text.slice(range.start, range.end));
    if (words <= longSentenceWords) continue;
    if (
      !pushFinding(
        out,
        {
          kind: "long_sentence",
          start: range.start,
          end: range.end,
          detail: `Long sentence (${words} words; over ${longSentenceWords})`,
          sentence: enclosingSentence(sentences, range.start, text),
          groupKey: `long:${range.start}`,
        },
        maxFindings,
      )
    ) {
      return;
    }
  }
}

/** Deterministic local scan of Markdown source. Nothing is changed. */
export function scanManuscriptText(text: string, options: ManuscriptAnalysisOptions = {}): ManuscriptTextReport {
  const opts = { ...DEFAULT_OPTS, ...options, repeatedPhraseSizes: options.repeatedPhraseSizes ?? DEFAULT_OPTS.repeatedPhraseSizes };
  const words = countWords(text);
  const dialogue = dialogueProportion(text, words);
  const rhythm = sentenceRhythmStats(text, opts);
  const findings: ManuscriptFinding[] = [];
  if (!text.trim()) {
    return { words, dialogue, rhythm, findings };
  }
  const tokens = tokenizeWords(text);
  const sentences = sentenceRanges(text);
  findLongSentences(text, sentences, opts, findings);
  findEchoes(text, tokens, sentences, opts, findings);
  findNearEchoes(text, tokens, sentences, opts, findings);
  findRepeatedPhrases(text, tokens, sentences, opts, findings);
  findRepeatedOpenings(text, tokens, sentences, opts, findings);
  findings.sort(
    (a, b) => a.start - b.start || a.end - b.end || a.kind.localeCompare(b.kind) || a.groupKey.localeCompare(b.groupKey),
  );
  return { words, dialogue, rhythm, findings };
}

/** SHA-256 of the saved Markdown body. Coalesced autosave can rewrite that body in place. */
export function manuscriptSavedBodyIdentity(body: string): string {
  return sha256(body);
}

export function parseManuscriptRangeQuery(input: {
  mraStart?: string;
  mraEnd?: string;
  mraRevision?: string;
  mraBody?: string;
}): { start: number; end: number; revision: number; bodyIdentity: string } | null {
  if (
    input.mraStart === undefined ||
    input.mraEnd === undefined ||
    input.mraRevision === undefined ||
    input.mraBody === undefined
  ) {
    return null;
  }
  const start = Number(input.mraStart);
  const end = Number(input.mraEnd);
  const revision = Number(input.mraRevision);
  const bodyIdentity = input.mraBody.trim().toLowerCase();
  if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(revision)) return null;
  if (start < 0 || end < start || revision < 1 || !Number.isInteger(revision)) return null;
  if (!/^[0-9a-f]{64}$/.test(bodyIdentity)) return null;
  return { start: Math.floor(start), end: Math.floor(end), revision, bodyIdentity };
}

/** Apply offsets only when the pinned revision and saved-body identity still match. */
export function resolveManuscriptOccurrenceSelection(
  query: { start: number; end: number; revision: number; bodyIdentity: string } | null,
  current: { revision: number; bodyIdentity: string },
): { stale: boolean; range: { start: number; end: number } | null } {
  if (!query) return { stale: false, range: null };
  if (query.revision !== current.revision || query.bodyIdentity !== current.bodyIdentity) {
    return { stale: true, range: null };
  }
  return { stale: false, range: { start: query.start, end: query.end } };
}