import {
  BOOK_PLAN_TEXT_KEYS,
  CHARACTER_DEVELOPMENT_KEY,
  CHARACTER_DEVELOPMENT_UNSUPPORTED_MESSAGE,
  CharacterDevelopmentPreserveError,
  SERIES_PLAN_TEXT_KEYS,
  emptyBookState,
  emptyLivedExperience,
  forgottenArcs,
  knowledgeWindowOpen,
  readCharacterDevelopment,
  resolveCharacterState,
  resolveKnowledgeAtPoint,
  slice2UnrestrictedView,
  unsupportedCharacterDevelopmentVersion,
  withCharacterDevelopment,
  type CharacterDevelopment,
  type CharacterSliceNarrativeFilter,
  type ContextSlice,
  type KnowledgeHolder,
  type KnowledgeItem,
  type NarrativePoint,
  type StateConflict,
} from "@/domain/characterDevelopment";
import { DOSSIER_MARKDOWN_ARCHIVE_KEY } from "@/domain/characterDossierUpgrade";
import type { JsonObject } from "@/domain/json";
import type { OrderEdge } from "@/world/storyOrder";

/*
 * Writing-task character context: which slice, which knowledge holders, and
 * which planned/future material may appear. Keeps spoilers and future plans
 * out of earlier-scene drafting unless the author opts in.
 */

export const WRITING_CONTEXT_MODES = ["drafting", "editorial", "planning"] as const;
export type WritingContextMode = (typeof WRITING_CONTEXT_MODES)[number];

export const CHARACTER_CONTINUITY_KINDS = [
  "character_state_conflict",
  "character_knowledge",
  "character_limitation",
  "forgotten_arc",
  "character_identity",
] as const;
export type CharacterContinuityKind = (typeof CHARACTER_CONTINUITY_KINDS)[number];

export interface WritingContextPolicy {
  mode: WritingContextMode;
  slice: ContextSlice;
  /** Holders allowed into AI context. Empty = none. */
  knowledgeHolders: readonly KnowledgeHolder[];
  /** Include planned (not yet established) knowledge and arcs, labeled as plans. */
  includePlanned: boolean;
  /** Include spoiler-visibility knowledge (also requires slice "spoiler" or planning). */
  includeSpoilers: boolean;
}

export function writingContextPolicy(mode: WritingContextMode, allowFuturePlans = false): WritingContextPolicy {
  if (mode === "drafting") {
    return {
      mode,
      slice: "dialogue",
      knowledgeHolders: ["character", "both"],
      includePlanned: false,
      includeSpoilers: false,
    };
  }
  if (mode === "planning" || allowFuturePlans) {
    return {
      mode: "planning",
      slice: "spoiler",
      knowledgeHolders: ["character", "reader", "both"],
      includePlanned: true,
      includeSpoilers: true,
    };
  }
  return {
    mode: "editorial",
    slice: "continuity",
    knowledgeHolders: ["character", "reader", "both"],
    includePlanned: false,
    includeSpoilers: false,
  };
}

export function filterKnowledgeForWriting(
  items: readonly KnowledgeItem[],
  policy: WritingContextPolicy,
): KnowledgeItem[] {
  return items.filter((item) => {
    if (item.aiVisibility === "omit") return false;
    if (item.aiVisibility === "spoiler" && !policy.includeSpoilers && policy.slice !== "spoiler") return false;
    if (item.planned && !policy.includePlanned) return false;
    if (!policy.knowledgeHolders.includes(item.holder)) return false;
    return true;
  });
}

export interface CharacterContinuityFinding {
  key: string;
  kind: CharacterContinuityKind;
  severity: "info" | "warn" | "error";
  title: string;
  detail: string;
  characterRecordId: string;
  applicableCanon: string;
  explanation: string;
  evidence: string;
  suggestion: string;
  storyLocation: string;
}

function conflictFinding(
  characterId: string,
  title: string,
  conflict: StateConflict,
): CharacterContinuityFinding {
  return {
    key: `character_state_conflict:${characterId}:${conflict.facet}:${conflict.changeIds.join(",")}`,
    kind: "character_state_conflict",
    severity: "warn",
    title,
    detail: `${conflict.facet}: ${conflict.reason}`,
    characterRecordId: characterId,
    applicableCanon: `Approved ${conflict.facet} state changes`,
    explanation:
      "Two or more approved state changes could not be ordered at this story point. This may be a timeline gap, not a forced rewrite.",
    evidence: conflict.changeIds.join(", "),
    suggestion: "Order the events or supersede one change with a correction. Personality archetypes are not rules.",
    storyLocation: conflict.facet,
  };
}

/**
 * Deterministic character continuity findings at a narrative point.
 * Distinguishes unresolved ordering from hard errors. Does not rewrite prose.
 */
export function collectCharacterContinuityFindings(input: {
  characterRecordId: string;
  characterTitle: string;
  profile: CharacterDevelopment;
  point: NarrativePoint;
  edges?: readonly OrderEdge[];
  liveProjectIds?: ReadonlySet<string> | readonly string[];
}): CharacterContinuityFinding[] {
  const edges = input.edges ?? [];
  const findings: CharacterContinuityFinding[] = [];
  const state = resolveCharacterState(input.profile, input.point, edges);
  const hasPointAnchor = Boolean(
    input.point.storyEventId ||
      input.point.chapterRecordId ||
      input.point.sceneRecordId ||
      input.point.sequence !== null,
  );
  for (const conflict of state.conflicts) {
    findings.push(conflictFinding(input.characterRecordId, input.characterTitle, conflict));
  }
  for (const changeId of state.unplacedChangeIds) {
    const change = input.profile.stateChanges.find((item) => item.id === changeId);
    if (!change || change.approval !== "approved" || change.planned) continue;
    const changeHasAnchor = Boolean(
      change.storyEventId || change.chapterRecordId || change.sceneRecordId || change.sequence !== null,
    );
    // Project-wide Continuity Ledger (no focus point) should not flag properly anchored changes as unplaced.
    if (!hasPointAnchor && changeHasAnchor) continue;
    findings.push({
      key: `character_limitation:${input.characterRecordId}:${changeId}`,
      kind: "character_limitation",
      severity: "info",
      title: input.characterTitle,
      detail: changeHasAnchor
        ? `Approved ${change.facet} change could not be ordered relative to this story point.`
        : `Approved ${change.facet} change is not placed on the timeline yet.`,
      characterRecordId: input.characterRecordId,
      applicableCanon: `Approved ${change.facet}: ${change.text || "(state change)"}`,
      explanation: changeHasAnchor
        ? "This change has a timeline/chapter anchor, but no story-event order connects it to the current focus point."
        : "The change is canon but has no story-event or chapter anchor yet. Growth or a temporary reaction may still be fine.",
      evidence: change.note || change.text || change.facet,
      suggestion: changeHasAnchor
        ? "Link the story events in Timeline order if ordering matters here, or mark the finding intentional."
        : "Link the change to a story event, chapter, or scene, or mark the Continuity finding intentional.",
      storyLocation: change.storyEventId ?? change.sceneRecordId ?? change.chapterRecordId ?? change.bookProjectId ?? "unplaced",
    });
  }

  const knowledge = resolveKnowledgeAtPoint(input.profile, input.point, edges, input.liveProjectIds);
  const secretsWithoutAnchor = input.profile.knowledge.filter(
    (item) =>
      item.approval === "approved" &&
      !item.planned &&
      item.kind === "secret" &&
      item.holder === "character" &&
      !item.fromStoryEventId &&
      !item.sceneRecordId &&
      !knowledge.some((open) => open.id === item.id),
  );
  for (const secret of secretsWithoutAnchor) {
    findings.push({
      key: `character_knowledge:${input.characterRecordId}:${secret.id}`,
      kind: "character_knowledge",
      severity: "info",
      title: input.characterTitle,
      detail: `Secret without a story anchor: ${secret.statement.slice(0, 120)}`,
      characterRecordId: input.characterRecordId,
      applicableCanon: `Character-held secret (${secret.aiVisibility})`,
      explanation:
        "A character should not automatically know bible facts. This secret has no from-event or scene, so drafting context will omit it until anchored.",
      evidence: secret.statement,
      suggestion: "Set when the character learns it (story event or scene), or keep it as author-only with visibility omit.",
      storyLocation: secret.bookProjectId ?? "unanchored",
    });
  }

  for (const arc of forgottenArcs(input.profile)) {
    findings.push({
      key: `forgotten_arc:${input.characterRecordId}:${arc.id}`,
      kind: "forgotten_arc",
      severity: "info",
      title: input.characterTitle,
      detail: `Arc “${arc.title}” has no recent manuscript-linked milestone.`,
      characterRecordId: input.characterRecordId,
      applicableCanon: `Approved arc (${arc.scope})`,
      explanation: "This is a planning cue, not proof the prose is wrong. Intentional quiet arcs can be marked intentional.",
      evidence: arc.title,
      suggestion: "Add a milestone, link a scene, or mark the finding intentional.",
      storyLocation: arc.bookProjectId ?? "series",
    });
  }

  const variant = input.profile.variant;
  const inheritsNothing =
    !!variant?.foundationRecordId &&
    (variant.fieldInheritance !== undefined
      ? Object.keys(variant.fieldInheritance).length === 0
      : variant.inheritedKeys.length === 0);
  if (inheritsNothing && variant) {
    findings.push({
      key: `character_identity:${input.characterRecordId}:variant`,
      kind: "character_identity",
      severity: "info",
      title: input.characterTitle,
      detail: "Variant identity has a foundation but inherits no traits yet.",
      characterRecordId: input.characterRecordId,
      applicableCanon: `Variant (${variant.relationshipKind.replaceAll("_", " ")})`,
      explanation: "Alternate identities keep independent histories; inheritance is optional and explicit.",
      evidence: variant.foundationRecordId,
      suggestion: "Tick inherited traits when this variant should share baseline voice or identity.",
      storyLocation: input.point.bookProjectId ?? "series",
    });
  }

  return findings;
}

export interface AssembledCharacterContextMeta {
  characterRecordId: string;
  title: string;
  slice: ContextSlice;
  mode: WritingContextMode;
  point: NarrativePoint;
  omittedSpoilers: number;
  omittedPlanned: number;
  omittedOtherHolders: number;
  knowledgeCount: number;
  stateConflicts: number;
}

export function summarizeKnowledgeOmissions(
  profile: CharacterDevelopment,
  point: NarrativePoint,
  edges: readonly OrderEdge[],
  policy: WritingContextPolicy,
  liveProjectIds?: ReadonlySet<string> | readonly string[],
): Pick<AssembledCharacterContextMeta, "omittedSpoilers" | "omittedPlanned" | "omittedOtherHolders" | "knowledgeCount"> {
  const atPoint = resolveKnowledgeAtPoint(profile, point, edges, liveProjectIds);
  const planned = profile.knowledge.filter((item) => item.approval === "approved" && item.planned);
  const included = filterKnowledgeForWriting(
    policy.includePlanned ? [...atPoint, ...planned] : atPoint,
    policy,
  );
  const omittedSpoilers = atPoint.filter((item) => item.aiVisibility === "spoiler" && !policy.includeSpoilers).length;
  const omittedPlanned = planned.filter((item) => !policy.includePlanned).length;
  const omittedOtherHolders = atPoint.filter(
    (item) => item.aiVisibility !== "omit" && !policy.knowledgeHolders.includes(item.holder),
  ).length;
  return {
    omittedSpoilers,
    omittedPlanned,
    omittedOtherHolders,
    knowledgeCount: included.length,
  };
}

/**
 * Fallback narrative book order for series dossiers whose bookStates do not set
 * narrativeIndex explicitly. Never overrides author-chosen narrativeIndex values.
 * Proofreading and selection writing-assist still call this in this slice.
 * Assist, Write context, export, analysis, and connected-reference previews do not.
 */
export function withSeriesBookOrderFallback(
  profile: CharacterDevelopment,
  bookIds: readonly string[],
): CharacterDevelopment {
  if (bookIds.length <= 1) return profile;
  if (profile.bookStates.some((book) => book.narrativeIndex !== null)) return profile;
  const byId = new Map(profile.bookStates.map((book) => [book.projectId, book]));
  const bookStates = bookIds.map((id, index) => ({
    ...(byId.get(id) ?? emptyBookState(id)),
    narrativeIndex: index,
  }));
  return { ...profile, bookStates };
}

/** Slice 2: sibling list order is not narrative book order when narrativeIndex is unset. */
export function profileWithoutSeriesBookOrderFallback(profile: CharacterDevelopment): CharacterDevelopment {
  return profile;
}

export function slice2NarrativeFilter(
  mode: WritingContextMode,
  unrestrictedView = false,
): CharacterSliceNarrativeFilter {
  return { mode, unrestrictedView: unrestrictedView || mode === "planning" };
}

function pushOmittedPhrase(phrases: string[], text: string) {
  const trimmed = text.normalize("NFC").trim();
  if (trimmed.length >= 12) phrases.push(trimmed);
}

/**
 * Phrases that the current story point and mode must not retransmit.
 * Used to re-filter selected conversation history and summaries.
 */
export function collectOmittedCharacterPhrases(input: {
  profile: CharacterDevelopment;
  body: string;
  point: NarrativePoint;
  edges?: readonly OrderEdge[];
  mode: WritingContextMode;
  unrestrictedView?: boolean;
  liveProjectIds?: ReadonlySet<string> | readonly string[];
}): string[] {
  const filter = slice2NarrativeFilter(input.mode, input.unrestrictedView === true);
  const unrestricted = slice2UnrestrictedView(filter);
  const policy = writingContextPolicy(input.mode);
  const phrases: string[] = [];
  if (!unrestricted) {
    for (const part of input.body.split(/\n{2,}/)) pushOmittedPhrase(phrases, part);
    for (const key of SERIES_PLAN_TEXT_KEYS) pushOmittedPhrase(phrases, input.profile.seriesPlan[key]);
    for (const book of input.profile.bookStates) {
      if (book.projectId && input.point.bookProjectId && book.projectId === input.point.bookProjectId) continue;
      for (const key of BOOK_PLAN_TEXT_KEYS) pushOmittedPhrase(phrases, book[key]);
    }
  }
  const atPoint = resolveKnowledgeAtPoint(input.profile, input.point, input.edges ?? [], input.liveProjectIds);
  const planned = policy.includePlanned
    ? input.profile.knowledge.filter((item) => item.approval === "approved" && item.planned)
    : [];
  const allowed = new Set(
    filterKnowledgeForWriting([...atPoint, ...planned], policy).map((item) => item.id),
  );
  for (const item of input.profile.knowledge) {
    if (!allowed.has(item.id)) pushOmittedPhrase(phrases, item.statement);
  }
  return [...new Set(phrases)];
}

export function textContainsOmittedPhrase(text: string, phrases: readonly string[]): boolean {
  if (!phrases.length || !text) return false;
  const hay = text.normalize("NFC");
  return phrases.some((phrase) => hay.includes(phrase));
}

export interface ConversationNarrativeRefilter {
  mode: WritingContextMode;
  unrestrictedView?: boolean;
  /** Currently allowed Assist documents for this story point and mode. */
  allowedTexts: readonly string[];
  omittedPhrases?: readonly string[];
}

function normalizeConversationText(text: string): string {
  return text.normalize("NFC").replace(/\s+/g, " ").trim().toLocaleLowerCase("en-US");
}

function conversationChunks(text: string): string[] {
  return text
    .normalize("NFC")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function allowedConversationUnits(allowedTexts: readonly string[]): Set<string> {
  const units = new Set<string>();
  for (const text of allowedTexts) {
    const whole = normalizeConversationText(text);
    if (whole) units.add(whole);
    for (const paragraph of text.split(/\n{2,}/)) {
      const normalized = normalizeConversationText(paragraph);
      if (normalized) units.add(normalized);
    }
    for (const chunk of conversationChunks(text)) {
      const normalized = normalizeConversationText(chunk);
      if (normalized) units.add(normalized);
    }
  }
  return units;
}

function conversationUnitSupported(text: string, units: ReadonlySet<string>): boolean {
  const needle = normalizeConversationText(text);
  return Boolean(needle) && units.has(needle);
}

/**
 * Rebuild a remainder that is supported by the currently allowed context.
 * A kept unit must match a complete allowed document, paragraph, or sentence.
 * Unbounded substring fragments are not treated as support.
 */
export function conversationSafeRemainder(
  text: string,
  allowedTexts: readonly string[],
  omittedPhrases: readonly string[] = [],
): string {
  const original = text.normalize("NFC").trim();
  if (!original) return "";
  const units = allowedConversationUnits(allowedTexts);
  if (conversationUnitSupported(original, units) && !textContainsOmittedPhrase(original, omittedPhrases)) {
    return original;
  }
  const kept = conversationChunks(original).filter((chunk) => {
    if (textContainsOmittedPhrase(chunk, omittedPhrases)) return false;
    return conversationUnitSupported(chunk, units);
  });
  return kept.join(" ");
}

function isOmittedPhraseList(
  phrasesOrInput: readonly string[] | ConversationNarrativeRefilter,
): phrasesOrInput is readonly string[] {
  return Array.isArray(phrasesOrInput);
}

function conversationFilterActive(input: ConversationNarrativeRefilter): boolean {
  return input.unrestrictedView !== true && input.mode !== "planning";
}

/** True when drafting/editorial history text is fully supported by the current allowed context. */
export function conversationHistoryTextIsSafe(text: string, input: ConversationNarrativeRefilter): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  const omittedPhrases = input.omittedPhrases ?? [];
  if (!conversationFilterActive(input)) {
    return !textContainsOmittedPhrase(trimmed, omittedPhrases);
  }
  if (textContainsOmittedPhrase(trimmed, omittedPhrases)) return false;
  const units = allowedConversationUnits(input.allowedTexts);
  if (conversationUnitSupported(trimmed, units)) return true;
  const chunks = conversationChunks(trimmed);
  return chunks.length > 0 && chunks.every((chunk) => conversationUnitSupported(chunk, units));
}

/**
 * Re-evaluate selected conversation history against the current story point and mode.
 * Earlier user messages, assistant answers, and summaries are kept only when a
 * remainder can be rebuilt from the currently allowed context. Phrase absence
 * alone does not keep a prior message.
 */
export function refilterPriorMessages<T extends { content: string; role?: "user" | "assistant" }>(
  messages: readonly T[],
  phrasesOrInput: readonly string[] | ConversationNarrativeRefilter,
): { kept: T[]; omittedCount: number } {
  const input: ConversationNarrativeRefilter = isOmittedPhraseList(phrasesOrInput)
    ? { mode: "editorial", allowedTexts: [], omittedPhrases: phrasesOrInput }
    : phrasesOrInput;
  if (!conversationFilterActive(input) && !(input.omittedPhrases?.length)) {
    return { kept: [...messages], omittedCount: 0 };
  }
  const omittedPhrases = input.omittedPhrases ?? [];
  const kept: T[] = [];
  for (const message of messages) {
    if (!conversationFilterActive(input)) {
      if (!textContainsOmittedPhrase(message.content, omittedPhrases)) kept.push(message);
      continue;
    }
    const remainder = conversationSafeRemainder(message.content, input.allowedTexts, omittedPhrases);
    if (!remainder) continue;
    kept.push(remainder === message.content ? message : { ...message, content: remainder });
  }
  return { kept, omittedCount: messages.length - kept.length };
}

/** Re-filter a conversation summary the same way as earlier user messages and assistant answers. */
export function refilterConversationSummary(summary: string, input: ConversationNarrativeRefilter): string {
  const trimmed = summary.trim();
  if (!trimmed) return "";
  if (!conversationFilterActive(input)) {
    return textContainsOmittedPhrase(trimmed, input.omittedPhrases ?? []) ? "" : trimmed;
  }
  return conversationSafeRemainder(trimmed, input.allowedTexts, input.omittedPhrases ?? []);
}

/**
 * Optionally strips lived-experience notes, omit/spoiler knowledge, and planned
 * future character items from raw record fields when exporting a spoiler-safe bundle.
 */
export function redactCharacterFieldsForExport(
  fields: JsonObject,
  policy: WritingContextPolicy,
  scope?: {
    point?: NarrativePoint | null;
    edges?: readonly OrderEdge[];
    liveProjectIds?: ReadonlySet<string> | readonly string[];
  },
): JsonObject {
  const copy: JsonObject = { ...fields };
  delete copy[DOSSIER_MARKDOWN_ARCHIVE_KEY];
  if (!(CHARACTER_DEVELOPMENT_KEY in copy)) return copy;
  if (unsupportedCharacterDevelopmentVersion(copy)) {
    throw new CharacterDevelopmentPreserveError(CHARACTER_DEVELOPMENT_UNSUPPORTED_MESSAGE);
  }
  const read = readCharacterDevelopment(copy);
  const point = scope?.point ?? null;
  const edges = scope?.edges ?? [];
  const filteredKnowledge = filterKnowledgeForWriting(read.profile.knowledge, policy).filter((item) => {
    if (!point || policy.includeSpoilers) return true;
    return knowledgeWindowOpen(item, point, edges, read.profile, scope?.liveProjectIds);
  });
  const filteredChanges = policy.includePlanned
    ? read.profile.stateChanges
    : read.profile.stateChanges.filter((item) => !item.planned);
  const filteredArcs = policy.includePlanned
    ? read.profile.arcs
    : read.profile.arcs.filter((arc) => arc.approval === "approved");
  const omitLaterSeriesPlan = policy.mode !== "planning" && !policy.includePlanned;
  const redacted: CharacterDevelopment = {
    ...read.profile,
    livedExperience: emptyLivedExperience(),
    knowledge: filteredKnowledge,
    stateChanges: filteredChanges,
    arcs: filteredArcs,
    reviewNotes: [],
    migrationHold: [],
    bookStates: omitLaterSeriesPlan
      ? read.profile.bookStates.map((book) => {
          if (point?.bookProjectId && book.projectId === point.bookProjectId) return book;
          const next = { ...book };
          for (const key of BOOK_PLAN_TEXT_KEYS) next[key] = "";
          return next;
        })
      : read.profile.bookStates,
    seriesPlan: omitLaterSeriesPlan
      ? {
          ...read.profile.seriesPlan,
          overallArc: "",
          initialEmotionalState: "",
          longTermGoals: "",
          persistentInternalConflict: "",
          majorTransformations: "",
          intendedFinalState: "",
          unresolvedThreads: "",
        }
      : read.profile.seriesPlan,
  };
  return withCharacterDevelopment(copy, redacted);
}
