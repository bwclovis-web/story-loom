import { sha256 } from "@/domain/json";
import { findMatches } from "./findReplace";
import { countWords } from "./wordCount";

/** Built-in sensory categories. Author-defined categories stay deferred. */
export const SENSORY_CATEGORIES = [
  "sight",
  "sound",
  "smell",
  "taste",
  "touch",
  "temperature",
  "internal",
  "proprioception",
] as const;

export type SensoryCategory = (typeof SENSORY_CATEGORIES)[number];

export type SensoryCounts = Record<SensoryCategory, number>;
export type SensoryDensity = Record<SensoryCategory, number>;

export interface SensoryOccurrence {
  category: SensoryCategory;
  start: number;
  end: number;
  term: string;
  sentence: string;
  paragraph: string;
}

export interface SensoryTextReport {
  words: number;
  counts: SensoryCounts;
  density: SensoryDensity;
  occurrences: SensoryOccurrence[];
}

/**
 * Original lexical lists for approximate classification. These are analysis
 * heuristics, not glossary terms, dictionary entries, or a quota.
 * Movement and balance sit under proprioception.
 */
export const SENSORY_LEXICON: Record<SensoryCategory, readonly string[]> = {
  sight: [
    "see",
    "sees",
    "saw",
    "seen",
    "look",
    "looks",
    "looked",
    "looking",
    "glance",
    "glanced",
    "glimpse",
    "stare",
    "stared",
    "watch",
    "watched",
    "watching",
    "gaze",
    "gazed",
    "peer",
    "peered",
    "notice",
    "noticed",
    "visible",
    "bright",
    "dark",
    "shadow",
    "colour",
    "color",
    "glow",
    "gleam",
    "flash",
    "shine",
    "shone",
    "dim",
    "pale",
    "vivid",
    "blur",
    "silhouette",
  ],
  sound: [
    "hear",
    "hears",
    "heard",
    "listen",
    "listened",
    "listening",
    "sound",
    "sounds",
    "noise",
    "whisper",
    "whispered",
    "shout",
    "shouted",
    "bang",
    "echo",
    "silent",
    "silence",
    "loud",
    "quiet",
    "murmur",
    "click",
    "thud",
    "ring",
    "rang",
    "hum",
    "hummed",
    "roar",
    "crack",
    "rustle",
  ],
  smell: [
    "smell",
    "smells",
    "smelled",
    "scent",
    "odor",
    "odour",
    "aroma",
    "fragrance",
    "stink",
    "reek",
    "reeked",
    "whiff",
    "perfume",
    "musty",
  ],
  taste: [
    "taste",
    "tastes",
    "tasted",
    "sweet",
    "bitter",
    "sour",
    "salty",
    "savory",
    "savoury",
    "flavor",
    "flavour",
  ],
  touch: [
    "touch",
    "touches",
    "touched",
    "feel",
    "feels",
    "felt",
    "rough",
    "smooth",
    "soft",
    "hard",
    "sticky",
    "damp",
    "wet",
    "dry",
    "grip",
    "gripped",
    "press",
    "pressed",
  ],
  temperature: [
    "hot",
    "cold",
    "warm",
    "cool",
    "freezing",
    "icy",
    "fever",
    "chill",
    "chilly",
    "burning",
    "lukewarm",
    "ice cold",
  ],
  internal: [
    "hungry",
    "hunger",
    "thirst",
    "thirsty",
    "nausea",
    "dizzy",
    "ache",
    "aching",
    "pain",
    "heartbeat",
    "heart pounding",
    "breathless",
    "tired",
    "fatigue",
    "pulse",
    "queasy",
  ],
  proprioception: [
    "balance",
    "balanced",
    "stumble",
    "stumbled",
    "trip",
    "tripped",
    "lean",
    "leaned",
    "leaning",
    "posture",
    "stride",
    "gait",
    "kneel",
    "knelt",
    "crouch",
    "crouched",
    "walk",
    "walked",
    "walking",
    "run",
    "ran",
    "running",
    "step",
    "stepped",
    "turn",
    "turned",
    "reach",
    "reached",
    "stretch",
    "stretched",
    "stand",
    "stood",
  ],
};

export function emptySensoryCounts(): SensoryCounts {
  return {
    sight: 0,
    sound: 0,
    smell: 0,
    taste: 0,
    touch: 0,
    temperature: 0,
    internal: 0,
    proprioception: 0,
  };
}

export function addSensoryCounts(into: SensoryCounts, add: SensoryCounts): SensoryCounts {
  for (const category of SENSORY_CATEGORIES) into[category] += add[category];
  return into;
}

/** Occurrences per saved word. Zero words yields zero density, not a failure. */
export function sensoryDensity(counts: SensoryCounts, words: number): SensoryDensity {
  const density = emptySensoryCounts();
  if (words <= 0) return density;
  for (const category of SENSORY_CATEGORIES) density[category] = counts[category] / words;
  return density;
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

function paragraphRanges(text: string): { start: number; end: number }[] {
  const ranges: { start: number; end: number }[] = [];
  const re = /\n\s*\n/g;
  let start = 0;
  for (const match of text.matchAll(re)) {
    const end = match.index!;
    if (text.slice(start, end).trim()) ranges.push({ start, end });
    start = end + match[0].length;
  }
  if (start < text.length && text.slice(start).trim()) ranges.push({ start, end: text.length });
  return ranges;
}

function enclosing(ranges: readonly { start: number; end: number }[], pos: number, text: string): string {
  const hit = ranges.find((range) => pos >= range.start && pos < range.end);
  const slice = hit ? text.slice(hit.start, hit.end) : text;
  return slice.replace(/\s+/g, " ").trim();
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

interface LexiconEntry {
  category: SensoryCategory;
  term: string;
}

function lexiconEntries(): LexiconEntry[] {
  const entries: LexiconEntry[] = [];
  for (const category of SENSORY_CATEGORIES) {
    for (const term of SENSORY_LEXICON[category]) entries.push({ category, term });
  }
  return entries.sort((a, b) => b.term.length - a.term.length || a.term.localeCompare(b.term) || a.category.localeCompare(b.category));
}

const LEXICON_ENTRIES = lexiconEntries();

/** Deterministic local scan of Markdown source. Nothing is changed. */
export function scanSensoryText(text: string): SensoryTextReport {
  const words = countWords(text);
  const counts = emptySensoryCounts();
  const occurrences: SensoryOccurrence[] = [];
  if (!text.trim()) {
    return { words, counts, density: sensoryDensity(counts, words), occurrences };
  }

  const sentences = sentenceRanges(text);
  const paragraphs = paragraphRanges(text);
  const taken: { start: number; end: number }[] = [];

  for (const entry of LEXICON_ENTRIES) {
    for (const match of findMatches(text, entry.term, { matchCase: false, wholeWord: true })) {
      if (taken.some((range) => overlaps(range.start, range.end, match.start, match.end))) continue;
      taken.push({ start: match.start, end: match.end });
      counts[entry.category] += 1;
      occurrences.push({
        category: entry.category,
        start: match.start,
        end: match.end,
        term: text.slice(match.start, match.end),
        sentence: enclosing(sentences, match.start, text),
        paragraph: enclosing(paragraphs, match.start, text),
      });
    }
  }

  occurrences.sort((a, b) => a.start - b.start || a.end - b.end || a.category.localeCompare(b.category));
  return { words, counts, density: sensoryDensity(counts, words), occurrences };
}

/** SHA-256 of the saved Markdown body. Coalesced autosave can rewrite that body in place. */
export function sensorySavedBodyIdentity(body: string): string {
  return sha256(body);
}

export function parseSensoryRangeQuery(input: {
  sensoryStart?: string;
  sensoryEnd?: string;
  sensoryRevision?: string;
  sensoryBody?: string;
}): { start: number; end: number; revision: number; bodyIdentity: string } | null {
  if (
    input.sensoryStart === undefined ||
    input.sensoryEnd === undefined ||
    input.sensoryRevision === undefined ||
    input.sensoryBody === undefined
  ) {
    return null;
  }
  const start = Number(input.sensoryStart);
  const end = Number(input.sensoryEnd);
  const revision = Number(input.sensoryRevision);
  const bodyIdentity = input.sensoryBody.trim().toLowerCase();
  if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(revision)) return null;
  if (start < 0 || end < start || revision < 1 || !Number.isInteger(revision)) return null;
  if (!/^[0-9a-f]{64}$/.test(bodyIdentity)) return null;
  return { start: Math.floor(start), end: Math.floor(end), revision, bodyIdentity };
}

/** Apply offsets only when the pinned revision and saved-body identity still match. */
export function resolveSensoryOccurrenceSelection(
  query: { start: number; end: number; revision: number; bodyIdentity: string } | null,
  current: { revision: number; bodyIdentity: string },
): { stale: boolean; range: { start: number; end: number } | null } {
  if (!query) return { stale: false, range: null };
  if (query.revision !== current.revision || query.bodyIdentity !== current.bodyIdentity) {
    return { stale: true, range: null };
  }
  return { stale: false, range: { start: query.start, end: query.end } };
}
