import { sha256 } from "@/domain/json";
import type { CrossRefIndex } from "./crossRefs";
import { findMatches } from "./findReplace";

export type StyleCheckKind =
  | "echo"
  | "filter"
  | "filler"
  | "vague"
  | "qualifier"
  | "redundancy"
  | "adverb"
  | "long_sentence"
  | "name_repeat"
  | "passive"
  | "weak_verb";

export interface StyleIssue {
  kind: StyleCheckKind;
  start: number;
  end: number;
  detail: string;
}

export interface StyleCheckOptions {
  echoWordWindow?: number;
  echoMinLetters?: number;
  longSentenceWords?: number;
  nameWordWindow?: number;
  nameRepeatCount?: number;
  characterNames?: readonly string[];
  maxIssues?: number;
}

const DEFAULT_OPTS: Required<Omit<StyleCheckOptions, "characterNames">> & { characterNames: readonly string[] } = {
  echoWordWindow: 12,
  echoMinLetters: 4,
  longSentenceWords: 40,
  nameWordWindow: 60,
  nameRepeatCount: 3,
  characterNames: [],
  maxIssues: 400,
};

/** Weak words that often clutter prose. Whole-word, case-insensitive. */
export const FILTER_WORDS = [
  "just",
  "very",
  "really",
  "quite",
  "rather",
  "somewhat",
  "suddenly",
  "actually",
  "basically",
  "literally",
  "maybe",
  "perhaps",
  "seemed",
  "seems",
  "almost",
  "simply",
  "totally",
  "absolutely",
  "definitely",
  "certainly",
  "obviously",
  "apparently",
  "hopefully",
  "finally",
] as const;

/**
 * Extra filler tokens beyond FILTER_WORDS. Existing filter-word checks stay.
 * Whole-word, case-insensitive. These lists are heuristics, not a quota.
 */
export const FILLER_WORDS = ["um", "uh", "er", "ah", "hmm"] as const;

export const FILLER_PHRASES = ["you know", "i mean", "or something", "or whatever", "and stuff", "and things"] as const;

/** Placeholder or underspecified wording. Advisory only. */
export const VAGUE_WORDS = ["thing", "things", "stuff", "something", "someone", "somewhere", "somehow", "whatever", "etc"] as const;

export const VAGUE_PHRASES = ["and so on", "and so forth", "a lot", "lots of", "some kind of", "some sort of"] as const;

/** Hedges and softeners that are not already in FILTER_WORDS. */
export const QUALIFIER_WORDS = ["slightly", "fairly"] as const;

export const QUALIFIER_PHRASES = [
  "a bit",
  "a little",
  "a tad",
  "more or less",
  "in a way",
  "in some ways",
  "to some extent",
  "to a degree",
  "i think",
  "i guess",
  "i suppose",
  "i believe",
  "kind of",
  "sort of",
  "pretty much",
] as const;

/** Tautological phrases. Adjacent duplicate words are flagged separately. */
export const REDUNDANCY_PHRASES = [
  "past history",
  "end result",
  "close proximity",
  "free gift",
  "unexpected surprise",
  "added bonus",
  "each and every",
  "first and foremost",
  "absolutely essential",
  "completely unique",
  "join together",
  "joined together",
  "revert back",
  "reverted back",
  "advance planning",
  "future plans",
  "true facts",
  "personal opinion",
  "final outcome",
  "collaborate together",
  "repeat again",
  "return back",
  "returned back",
  "still remains",
  "already existing",
  "exact same",
  "combine together",
  "plan ahead",
  "sufficient enough",
  "reason why",
] as const;

/** Consecutive repeats that are ordinary grammar, not redundancy flags. */
const ADJACENT_REPEAT_EXCEPTIONS = new Set(["had", "that"]);

/** Words ending in -ly that are usually not adverbs. */
const ADVERB_EXCEPTIONS = new Set([
  "family",
  "only",
  "ugly",
  "lonely",
  "likely",
  "lovely",
  "lively",
  "holy",
  "jelly",
  "belly",
  "ally",
  "apply",
  "supply",
  "reply",
  "early",
  "daily",
  "weekly",
  "monthly",
  "it",
  "italy",
]);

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

function snippet(text: string, start: number, end: number, radius = 24): string {
  const left = Math.max(0, start - radius);
  const right = Math.min(text.length, end + radius);
  const excerpt = text.slice(left, right).replace(/\s+/g, " ").trim();
  return excerpt.length > 72 ? `${excerpt.slice(0, 69)}…` : excerpt;
}

function pushIssue(out: StyleIssue[], issue: StyleIssue, max: number): boolean {
  if (out.length >= max) return false;
  out.push(issue);
  return true;
}

function findEchoes(text: string, tokens: WordToken[], opts: typeof DEFAULT_OPTS, out: StyleIssue[]): void {
  const { echoWordWindow, echoMinLetters, maxIssues } = opts;
  const flagged = new Set<number>();
  for (let i = 1; i < tokens.length; i++) {
    if (out.length >= maxIssues) return;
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
    if (
      !pushIssue(
        out,
        {
          kind: "echo",
          start: t.start,
          end: t.end,
          detail: `“${text.slice(t.start, t.end)}” repeats within ${echoWordWindow} words (${snippet(text, t.start, t.end)})`,
        },
        maxIssues,
      )
    ) {
      return;
    }
  }
}

function findFilterWords(text: string, opts: typeof DEFAULT_OPTS, out: StyleIssue[]): void {
  for (const word of FILTER_WORDS) {
    if (out.length >= opts.maxIssues) return;
    for (const m of findMatches(text, word, { matchCase: false, wholeWord: true })) {
      if (
        !pushIssue(
          out,
          {
            kind: "filter",
            start: m.start,
            end: m.end,
            detail: `Filter word “${text.slice(m.start, m.end)}” (${snippet(text, m.start, m.end)})`,
          },
          opts.maxIssues,
        )
      ) {
        return;
      }
    }
  }
}

function findListedMatches(
  text: string,
  terms: readonly string[],
  kind: StyleCheckKind,
  label: string,
  opts: typeof DEFAULT_OPTS,
  out: StyleIssue[],
): void {
  const ordered = [...terms].sort((a, b) => b.length - a.length || a.localeCompare(b));
  for (const term of ordered) {
    if (out.length >= opts.maxIssues) return;
    for (const m of findMatches(text, term, { matchCase: false, wholeWord: true })) {
      if (
        !pushIssue(
          out,
          {
            kind,
            start: m.start,
            end: m.end,
            detail: `${label} “${text.slice(m.start, m.end)}” (${snippet(text, m.start, m.end)})`,
          },
          opts.maxIssues,
        )
      ) {
        return;
      }
    }
  }
}

function findFiller(text: string, opts: typeof DEFAULT_OPTS, out: StyleIssue[]): void {
  findListedMatches(text, FILLER_WORDS, "filler", "Filler", opts, out);
  findListedMatches(text, FILLER_PHRASES, "filler", "Filler", opts, out);
}

function findVague(text: string, opts: typeof DEFAULT_OPTS, out: StyleIssue[]): void {
  findListedMatches(text, VAGUE_WORDS, "vague", "Vague language", opts, out);
  findListedMatches(text, VAGUE_PHRASES, "vague", "Vague language", opts, out);
}

function findQualifiers(text: string, opts: typeof DEFAULT_OPTS, out: StyleIssue[]): void {
  findListedMatches(text, QUALIFIER_WORDS, "qualifier", "Unnecessary qualifier", opts, out);
  findListedMatches(text, QUALIFIER_PHRASES, "qualifier", "Unnecessary qualifier", opts, out);
}

function onlyWhitespaceBetween(text: string, start: number, end: number): boolean {
  for (let i = start; i < end; i++) {
    if (!/\s/.test(text[i]!)) return false;
  }
  return true;
}

function findRedundancy(text: string, tokens: WordToken[], opts: typeof DEFAULT_OPTS, out: StyleIssue[]): void {
  findListedMatches(text, REDUNDANCY_PHRASES, "redundancy", "Redundancy", opts, out);
  for (let i = 1; i < tokens.length; i++) {
    if (out.length >= opts.maxIssues) return;
    const prev = tokens[i - 1]!;
    const here = tokens[i]!;
    if (here.lower !== prev.lower) continue;
    if (here.lower.length < 2) continue;
    if (ADJACENT_REPEAT_EXCEPTIONS.has(here.lower)) continue;
    if (!onlyWhitespaceBetween(text, prev.end, here.start)) continue;
    if (
      !pushIssue(
        out,
        {
          kind: "redundancy",
          start: prev.start,
          end: here.end,
          detail: `Repeated “${text.slice(here.start, here.end)}” (${snippet(text, prev.start, here.end)})`,
        },
        opts.maxIssues,
      )
    ) {
      return;
    }
  }
}

function findAdverbs(text: string, opts: typeof DEFAULT_OPTS, out: StyleIssue[]): void {
  const re = /\b[\p{L}\p{M}]+ly\b/gu;
  for (const m of text.matchAll(re)) {
    if (out.length >= opts.maxIssues) return;
    const word = m[0];
    if (ADVERB_EXCEPTIONS.has(word.toLocaleLowerCase())) continue;
    if (word.length < 5) continue;
    const start = m.index!;
    const end = start + word.length;
    if (
      !pushIssue(
        out,
        {
          kind: "adverb",
          start,
          end,
          detail: `Adverb “${word}” (${snippet(text, start, end)})`,
        },
        opts.maxIssues,
      )
    ) {
      return;
    }
  }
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
    const body = text.slice(start, i + 1);
    if (body.trim()) ranges.push({ start, end });
    start = end;
    i = j - 1;
  }
  if (start < text.length && text.slice(start).trim()) ranges.push({ start, end: text.length });
  return ranges;
}

function wordCountInRange(text: string, start: number, end: number): number {
  return tokenizeWords(text.slice(start, end)).length;
}

function findLongSentences(text: string, opts: typeof DEFAULT_OPTS, out: StyleIssue[]): void {
  for (const range of sentenceRanges(text)) {
    if (out.length >= opts.maxIssues) return;
    const words = wordCountInRange(text, range.start, range.end);
    if (words <= opts.longSentenceWords) continue;
    if (
      !pushIssue(
        out,
        {
          kind: "long_sentence",
          start: range.start,
          end: range.end,
          detail: `Long sentence (${words} words; over ${opts.longSentenceWords})`,
        },
        opts.maxIssues,
      )
    ) {
      return;
    }
  }
}

function tokenIndexFor(tokens: WordToken[], pos: number): number {
  let lo = 0;
  let hi = tokens.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const t = tokens[mid]!;
    if (pos < t.start) hi = mid - 1;
    else if (pos >= t.end) lo = mid + 1;
    else return mid;
  }
  return -1;
}

function findNameRepeats(text: string, tokens: WordToken[], opts: typeof DEFAULT_OPTS, out: StyleIssue[]): void {
  const names = [...opts.characterNames].sort((a, b) => b.length - a.length || a.localeCompare(b));
  if (!names.length) return;
  for (const name of names) {
    if (out.length >= opts.maxIssues) return;
    const matches = findMatches(text, name, { matchCase: true, wholeWord: true });
    if (matches.length < opts.nameRepeatCount) continue;
    const tokenAt = matches.map((m) => tokenIndexFor(tokens, m.start));
    for (let i = 0; i < matches.length; i++) {
      if (out.length >= opts.maxIssues) return;
      const here = tokenAt[i];
      if (here < 0) continue;
      let cluster = 0;
      for (let j = i; j >= 0; j--) {
        const there = tokenAt[j];
        if (there < 0) continue;
        if (here - there > opts.nameWordWindow) break;
        cluster++;
      }
      if (cluster < opts.nameRepeatCount) continue;
      const m = matches[i]!;
      if (
        !pushIssue(
          out,
          {
            kind: "name_repeat",
            start: m.start,
            end: m.end,
            detail: `“${text.slice(m.start, m.end)}” appears ${cluster} times within ${opts.nameWordWindow} words`,
          },
          opts.maxIssues,
        )
      ) {
        return;
      }
    }
  }
}

/** Deterministic local style pass on Markdown source text. Nothing is changed. */
export function runStyleCheck(text: string, options: StyleCheckOptions = {}): StyleIssue[] {
  const opts = { ...DEFAULT_OPTS, ...options, characterNames: options.characterNames ?? DEFAULT_OPTS.characterNames };
  const out: StyleIssue[] = [];
  if (!text.trim()) return out;
  const tokens = tokenizeWords(text);
  findLongSentences(text, opts, out);
  findFilterWords(text, opts, out);
  findFiller(text, opts, out);
  findVague(text, opts, out);
  findQualifiers(text, opts, out);
  findRedundancy(text, tokens, opts, out);
  findAdverbs(text, opts, out);
  findNameRepeats(text, tokens, opts, out);
  findEchoes(text, tokens, opts, out);
  findPassiveAndWeak(text, opts, out);
  out.sort((a, b) => a.start - b.start || a.end - b.end || a.kind.localeCompare(b.kind));
  return out;
}

const PASSIVE =
  /\b(?:was|were|is|are|been|be|being)\s+(?:[\p{L}\p{M}'-]+ed|known|seen|done|made|taken|given|told|written|found|left|kept)\b/giu;
const WEAK_VERBS = ["got", "get", "went", "looked", "look", "walked", "walk"] as const;

function findPassiveAndWeak(text: string, opts: typeof DEFAULT_OPTS, out: StyleIssue[]): void {
  for (const match of text.matchAll(PASSIVE)) {
    if (
      !pushIssue(
        out,
        {
          kind: "passive",
          start: match.index!,
          end: match.index! + match[0].length,
          detail: `Possible passive: “${snippet(text, match.index!, match.index! + match[0].length)}”`,
        },
        opts.maxIssues,
      )
    ) {
      return;
    }
  }
  for (const verb of WEAK_VERBS) {
    const hits = findMatches(text, verb, { matchCase: false, wholeWord: true });
    for (const hit of hits) {
      if (
        !pushIssue(
          out,
          {
            kind: "weak_verb",
            start: hit.start,
            end: hit.end,
            detail: `Weak verb “${text.slice(hit.start, hit.end)}”`,
          },
          opts.maxIssues,
        )
      ) {
        return;
      }
    }
  }
}

export interface DialogueRatio {
  dialogueWords: number;
  narrationWords: number;
}

/** Words inside straight or curly quotes, compared with the rest of the text. */
export function dialogueRatio(text: string): DialogueRatio {
  const quoted = text.match(/"[^"\n]{0,500}"|“[^”\n]{0,500}”/g) ?? [];
  const dialogueWords = quoted.reduce((sum, part) => sum + tokenizeWords(part).length, 0);
  const narrationWords = Math.max(0, tokenizeWords(text).length - dialogueWords);
  return { dialogueWords, narrationWords };
}

export interface PovCount {
  name: string;
  count: number;
}

export function povCounts(text: string, names: readonly string[]): PovCount[] {
  return names
    .map((name) => ({ name, count: findMatches(text, name, { matchCase: true, wholeWord: true }).length }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function styleCheckNameTerms(index: CrossRefIndex): string[] {
  return [...index.names.keys()].sort((a, b) => b.length - a.length || a.localeCompare(b));
}

/** Selection end for highlighting an issue in the editor (UTF-16 offsets on saved text). */
export function styleIssueSelectionEnd(issue: Pick<StyleIssue, "kind" | "start" | "end">): number {
  return styleRangeHighlightEnd(issue.start, issue.end, issue.kind === "long_sentence");
}

/** From a start/end pair (e.g. a style-check deep link). Long spans select an initial slice only. */
export function styleRangeHighlightEnd(start: number, end: number, forceLong = false): number {
  const span = end - start;
  return forceLong || span > 120 ? start + Math.min(80, span) : end;
}

export function parseStyleRangeQuery(input: {
  styleStart?: string;
  styleEnd?: string;
}): { start: number; end: number } | null {
  if (input.styleStart === undefined || input.styleEnd === undefined) return null;
  const start = Number(input.styleStart);
  const end = Number(input.styleEnd);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end < start) return null;
  return { start: Math.floor(start), end: Math.floor(end) };
}

/** SHA-256 of the saved Markdown body. Coalesced autosave can rewrite that body in place. */
export function styleSavedBodyIdentity(body: string): string {
  return sha256(body);
}

export function parseStylePinnedRangeQuery(input: {
  styleStart?: string;
  styleEnd?: string;
  styleRevision?: string;
  styleBody?: string;
}): { start: number; end: number; revision: number; bodyIdentity: string } | null {
  if (
    input.styleStart === undefined ||
    input.styleEnd === undefined ||
    input.styleRevision === undefined ||
    input.styleBody === undefined
  ) {
    return null;
  }
  const start = Number(input.styleStart);
  const end = Number(input.styleEnd);
  const revision = Number(input.styleRevision);
  const bodyIdentity = input.styleBody.trim().toLowerCase();
  if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(revision)) return null;
  if (start < 0 || end < start || revision < 1 || !Number.isInteger(revision)) return null;
  if (!/^[0-9a-f]{64}$/.test(bodyIdentity)) return null;
  return { start: Math.floor(start), end: Math.floor(end), revision, bodyIdentity };
}

/** Apply offsets only when the pinned revision and saved-body identity still match. */
export function resolveStyleOccurrenceSelection(
  query: { start: number; end: number; revision: number; bodyIdentity: string } | null,
  current: { revision: number; bodyIdentity: string },
): { stale: boolean; range: { start: number; end: number } | null } {
  if (!query) return { stale: false, range: null };
  if (query.revision !== current.revision || query.bodyIdentity !== current.bodyIdentity) {
    return { stale: true, range: null };
  }
  return { stale: false, range: { start: query.start, end: query.end } };
}

/**
 * Manuscript-wide style links pin revision and saved-body identity.
 * Unpinned styleStart/styleEnd links stay available for other occurrence jumps.
 */
export function resolveStyleRangeFromQuery(
  query: {
    styleStart?: string;
    styleEnd?: string;
    styleRevision?: string;
    styleBody?: string;
  },
  current: { revision: number; bodyIdentity: string },
): { stale: boolean; range: { start: number; end: number } | null } {
  const pinned = parseStylePinnedRangeQuery(query);
  if (pinned) return resolveStyleOccurrenceSelection(pinned, current);
  return { stale: false, range: parseStyleRangeQuery(query) };
}