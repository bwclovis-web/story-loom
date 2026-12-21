import { sha256 } from "@/domain/json";

export const EDITORIAL_VOCABULARY_STORE_VERSION = 1;

export const EDITORIAL_PREFERENCE_KINDS = ["avoid", "preferred"] as const;
export type EditorialPreferenceKind = (typeof EDITORIAL_PREFERENCE_KINDS)[number];

export const EDITORIAL_MATCH_MODES = ["whole", "partial"] as const;
export type EditorialMatchMode = (typeof EDITORIAL_MATCH_MODES)[number];

export const EDITORIAL_EXCEPTION_CONTEXTS = [
  "project",
  "series",
  "draft",
  "record",
  "dialogue",
  "quotation",
  "note",
] as const;
export type EditorialExceptionContext = (typeof EDITORIAL_EXCEPTION_CONTEXTS)[number];

export const EDITORIAL_CITATION_STATUSES = ["active", "unresolved"] as const;
export type EditorialCitationStatus = (typeof EDITORIAL_CITATION_STATUSES)[number];

export const EDITORIAL_THRESHOLD_SCOPES = ["global", "term"] as const;
export type EditorialThresholdScope = (typeof EDITORIAL_THRESHOLD_SCOPES)[number];

export const EDITORIAL_DIALOGUE_LABELS = ["dialogue", "narration", "unresolved"] as const;
export type EditorialDialogueLabel = (typeof EDITORIAL_DIALOGUE_LABELS)[number];

export const MAX_EDITORIAL_PHRASE_CHARS = 200;
export const MAX_EDITORIAL_NOTE_CHARS = 500;
export const MAX_EDITORIAL_REASON_CHARS = 500;

const APOSTROPHES = /['\u2018\u2019\u02BC]/g;

export function normalizeEditorialText(value: string): string {
  return value.normalize("NFC").replace(APOSTROPHES, "'");
}

export function editorialPhraseKey(value: string): string {
  return normalizeEditorialText(value).trim().toLocaleLowerCase("en");
}

export function excerptHash(excerpt: string): string {
  return sha256(normalizeEditorialText(excerpt));
}

export function isEditorialPreferenceKind(value: string): value is EditorialPreferenceKind {
  return (EDITORIAL_PREFERENCE_KINDS as readonly string[]).includes(value);
}

export function isEditorialMatchMode(value: string): value is EditorialMatchMode {
  return (EDITORIAL_MATCH_MODES as readonly string[]).includes(value);
}

export function isEditorialExceptionContext(value: string): value is EditorialExceptionContext {
  return (EDITORIAL_EXCEPTION_CONTEXTS as readonly string[]).includes(value);
}

export function isEditorialCitationStatus(value: string): value is EditorialCitationStatus {
  return (EDITORIAL_CITATION_STATUSES as readonly string[]).includes(value);
}

export function isEditorialThresholdScope(value: string): value is EditorialThresholdScope {
  return (EDITORIAL_THRESHOLD_SCOPES as readonly string[]).includes(value);
}

function isWordChar(ch: string | undefined): boolean {
  if (!ch) return false;
  return /[\p{L}\p{N}_]/u.test(ch);
}

function isHyphen(ch: string | undefined): boolean {
  return ch === "-" || ch === "\u2010" || ch === "\u2011";
}

function wholeBoundary(text: string, index: number, side: "before" | "after"): boolean {
  const ch = side === "before" ? text[index - 1] : text[index];
  if (!ch) return true;
  if (isWordChar(ch)) return false;
  if (isHyphen(ch)) {
    const beyond = side === "before" ? text[index - 2] : text[index + 1];
    return !isWordChar(beyond);
  }
  return true;
}

export interface EditorialMatch {
  start: number;
  end: number;
  excerpt: string;
}

/**
 * Case-insensitive whole-word / whole-phrase matching on NFC source text.
 * Straight and curly apostrophes are equivalent. A hyphenated compound stays
 * one whole word unless that term opts into partial-word matching.
 */
export function findEditorialMatches(
  source: string,
  phrase: string,
  matchMode: EditorialMatchMode,
): EditorialMatch[] {
  const haystack = normalizeEditorialText(source);
  const needle = editorialPhraseKey(phrase);
  if (!needle) return [];
  const lower = haystack.toLocaleLowerCase("en");
  const matches: EditorialMatch[] = [];
  let from = 0;
  while (from <= lower.length - needle.length) {
    const start = lower.indexOf(needle, from);
    if (start < 0) break;
    const end = start + needle.length;
    const whole = matchMode !== "partial";
    if (!whole || (wholeBoundary(haystack, start, "before") && wholeBoundary(haystack, end, "after"))) {
      matches.push({ start, end, excerpt: source.slice(start, end) });
    }
    from = start + 1;
  }
  return matches;
}

interface QuoteSpan {
  start: number;
  end: number;
  reliable: boolean;
}

function quoteSpans(text: string): QuoteSpan[] {
  const spans: QuoteSpan[] = [];
  const reliable = /"[^"\n]{0,500}"|“[^”\n]{0,500}”/g;
  let match: RegExpExecArray | null;
  while ((match = reliable.exec(text))) {
    spans.push({ start: match.index, end: match.index + match[0].length, reliable: true });
  }
  const uncertain = /['\u2018\u2019][^'\u2018\u2019\n]{0,500}['\u2018\u2019]|«[^»\n]{0,500}»/g;
  while ((match = uncertain.exec(text))) {
    spans.push({ start: match.index, end: match.index + match[0].length, reliable: false });
  }
  if (/["“”]/.test(text) && spans.every((span) => !span.reliable || text.slice(span.start, span.end).includes("\n"))) {
    // leftover quote marks that did not form a same-line pair stay uncertain
  }
  const unmatched = [...text.matchAll(/["“”]/g)];
  if (unmatched.length > 0 && spans.filter((span) => span.reliable).length === 0) {
    spans.push({ start: 0, end: text.length, reliable: false });
  }
  return spans;
}

/**
 * Reliable dialogue is same-line straight or curly double quotes, matching
 * current dialogueRatio. Every other quoted or marked span stays unresolved.
 * Uncertain classification never silently suppresses a finding.
 */
export function classifyEditorialDialogue(source: string, start: number, end: number): EditorialDialogueLabel {
  const text = source;
  const spans = quoteSpans(text);
  const covering = spans.filter((span) => start >= span.start && end <= span.end);
  if (covering.some((span) => span.reliable)) return "dialogue";
  if (covering.length > 0) return "unresolved";
  const overlapping = spans.filter((span) => start < span.end && end > span.start);
  if (overlapping.length > 0) return "unresolved";
  if (/["“”]/.test(text) && covering.length === 0 && overlapping.length === 0) {
    const lineStart = text.lastIndexOf("\n", start - 1) + 1;
    const lineEnd = text.indexOf("\n", end);
    const line = text.slice(lineStart, lineEnd < 0 ? text.length : lineEnd);
    if (/["“”]/.test(line) && !/"[^"\n]{0,500}"|“[^”\n]{0,500}”/.test(line)) return "unresolved";
  }
  return "narration";
}

export function parseLinkedPreferenceIds(json: string): string[] {
  try {
    const value = JSON.parse(json) as unknown;
    if (!Array.isArray(value)) return [];
    return value.filter((entry): entry is string => typeof entry === "string" && entry.length > 0);
  } catch {
    return [];
  }
}
