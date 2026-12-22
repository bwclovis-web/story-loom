import "server-only";
import {
  developmentIsEmpty,
  resolveCharacterState,
  resolveKnowledgeAtPoint,
  type KnowledgeItem,
  type ResolvedState,
  type StateFacet,
} from "@/domain/characterDevelopment";
import { profileWithoutSeriesBookOrderFallback, writingContextPolicy, type WritingContextMode } from "@/domain/characterWritingContext";
import { parseJsonObject } from "@/domain/json";
import type { ApplicableStoryTime } from "@/domain/storyTimeAnchor";
import { formatAnchorLabel } from "@/domain/storyTimeAnchor";
import type { Db, DbOrTx } from "../db";
import {
  assembleCharacterWritingContexts,
  loadFocusManuscript,
  narrativePointForManuscript,
  selectRelevantCharacterIds,
  type FocusManuscript,
} from "./characterWritingContextService";
import { listCharacterProfiles } from "./characterDevelopmentService";
import { LIVE_RECORD } from "./trashFilters";
import { renderWorldReferenceForAssistant } from "./worldWritingContextService";

const DEFAULT_CHARACTER_CAP = 8;

export interface RetrievalTransparency {
  cap: number;
  included: Array<{ recordId: string; title: string; reason: string }>;
  /** Candidates found and skipped because of the cap (enumerated). */
  excludedByCap: Array<{ recordId: string; title: string; reason: string }>;
  /** True when name-search stopped early; not a total omitted count. */
  nameSearchStoppedEarly: boolean;
  note: string;
}

export interface CharacterPointSummary {
  recordId: string;
  title: string;
  facets: Array<{ facet: StateFacet; text: string; changeId: string }>;
  knowledge: Array<{ id: string; summary: string; holder: string; kind: string }>;
  conflicts: number;
  unplaced: number;
  sourceRevision: number | null;
}

export interface WorldPointSummary {
  recordId: string;
  title: string;
  text: string;
  sourceRevision: number | null;
}

export interface RevelationSummary {
  eventId: string;
  eventTitle: string;
  manuscriptRecordId: string;
  note: string;
}

export interface WritingPointContext {
  focusRecordId: string;
  mode: WritingContextMode;
  storyTime: ApplicableStoryTime;
  anchorLabel: string | null;
  unsavedEditorText: boolean;
  characters: CharacterPointSummary[];
  world: WorldPointSummary[];
  revelations: RevelationSummary[];
  retrieval: RetrievalTransparency;
  staleOrExcluded: string[];
}

function facetLines(state: ResolvedState): CharacterPointSummary["facets"] {
  const out: CharacterPointSummary["facets"] = [];
  for (const [facet, value] of Object.entries(state.facets) as [StateFacet, (typeof state.facets)[StateFacet]][]) {
    if (value.presence === "set") out.push({ facet, text: value.text, changeId: value.changeId });
  }
  return out;
}

function knowledgeLines(items: KnowledgeItem[]): CharacterPointSummary["knowledge"] {
  return items.slice(0, 12).map((item) => ({
    id: item.id,
    summary: item.statement,
    holder: item.holder,
    kind: item.kind,
  }));
}

/**
 * Compact “at this point” context for the writing rail.
 * Uses the same narrativePointForManuscript resolver as the assistant.
 * Does not call any model.
 */
export async function loadWritingPointContext(
  db: DbOrTx,
  projectId: string,
  input: {
    focusRecordId: string;
    mode?: WritingContextMode;
    allowFuturePlans?: boolean;
    explicitCharacterIds?: string[];
    unsavedEditorText?: boolean;
    characterCap?: number;
  },
): Promise<WritingPointContext | null> {
  const focus = await loadFocusManuscript(db, projectId, input.focusRecordId);
  if (!focus) return null;
  const mode = input.mode ?? "drafting";
  const policy = writingContextPolicy(mode, input.allowFuturePlans === true);
  const cap = input.characterCap ?? DEFAULT_CHARACTER_CAP;
  const { point, edges, bookIds, storyTime } = await narrativePointForManuscript(db, projectId, focus);

  const profiles = await listCharacterProfiles(db, projectId);
  const linked = await selectRelevantCharacterIds(db, projectId, focus, {
    limit: 100,
  });
  // Explicit Include prepends chosen dossiers without dropping the rest of the candidate list.
  const ordered = [
    ...new Set([...(input.explicitCharacterIds ?? []), ...linked]),
  ];
  // Re-run selection at cap for included set; use the uncapped list for transparency when possible.
  const includedIds = ordered.slice(0, cap);
  const byId = new Map(profiles.map((row) => [row.id, row]));
  const included: RetrievalTransparency["included"] = [];
  const excludedByCap: RetrievalTransparency["excludedByCap"] = [];
  for (const id of ordered) {
    const row = byId.get(id);
    if (!row) continue;
    if (includedIds.includes(id)) {
      included.push({
        recordId: id,
        title: row.title,
        reason: input.explicitCharacterIds?.includes(id) ? "Explicitly included" : "Linked or named in this text",
      });
    } else {
      excludedByCap.push({
        recordId: id,
        title: row.title,
        reason: `Over the character cap of ${cap}`,
      });
    }
  }

  const characters: CharacterPointSummary[] = [];
  for (const id of includedIds) {
    const row = byId.get(id);
    if (!row || developmentIsEmpty(row.profile)) continue;
    const effective = profileWithoutSeriesBookOrderFallback(row.profile);
    const state = resolveCharacterState(effective, point, edges);
    const knowledge = resolveKnowledgeAtPoint(effective, point, edges, bookIds).filter((item) =>
      policy.knowledgeHolders.includes(item.holder),
    );
    characters.push({
      recordId: id,
      title: row.title,
      facets: facetLines(state),
      knowledge: knowledgeLines(knowledge),
      conflicts: state.conflicts.length,
      unplaced: state.unplacedChangeIds.length,
      sourceRevision: row.revision ?? null,
    });
  }

  const linkedRefs = await db.recordLink.findMany({
    where: {
      projectId,
      OR: [{ fromRecordId: focus.recordId }, { toRecordId: focus.recordId }],
    },
    select: { fromRecordId: true, toRecordId: true },
  });
  const refIds = new Set<string>();
  for (const link of linkedRefs) {
    refIds.add(link.fromRecordId);
    refIds.add(link.toRecordId);
  }
  refIds.delete(focus.recordId);
  const worldRows = await db.record.findMany({
    where: {
      id: { in: [...refIds] },
      projectId: { in: bookIds },
      type: { in: ["worldbuilding", "rules_glossary", "research_note", "canon_decision", "continuity_note", "reference_note"] },
      ...LIVE_RECORD,
    },
    select: { id: true, title: true, body: true, fields: true, currentRevision: true, type: true },
    take: 6,
  });
  const world: WorldPointSummary[] = [];
  for (const row of worldRows) {
    const rendered = renderWorldReferenceForAssistant({
      recordId: row.id,
      title: row.title,
      body: row.body,
      fields: parseJsonObject(row.fields),
      type: row.type,
      point,
      edges,
      bookIds,
      mode,
      allowFuturePlans: input.allowFuturePlans === true,
      viewingProjectId: projectId,
    });
    if (!rendered?.text.trim()) continue;
    world.push({
      recordId: row.id,
      title: row.title,
      text: rendered.text.slice(0, 800),
      sourceRevision: row.currentRevision,
    });
  }

  const reveals = await db.storyEventScene.findMany({
    where: { projectId: { in: bookIds }, manuscriptRecordId: focus.recordId },
    include: { event: { select: { id: true, title: true } } },
    orderBy: { id: "asc" },
  });
  const revelations: RevelationSummary[] = reveals.map((row) => ({
    eventId: row.event.id,
    eventTitle: row.event.title,
    manuscriptRecordId: focus.recordId,
    note: "Reader revelation — not this passage’s story-time unless you set that anchor.",
  }));

  const staleOrExcluded: string[] = [];
  if (storyTime.status === "unresolved" || storyTime.status === "unavailable" || storyTime.status === "multiple") {
    staleOrExcluded.push(storyTime.reason);
  }
  // at_point and after_event include same-event outcomes identically — do not imply mid-event precision.
  if (
    (storyTime.status === "resolved" || storyTime.status === "inherited" || storyTime.status === "multiple") &&
    (storyTime.boundary === "at_point" || storyTime.boundary === "after_event")
  ) {
    staleOrExcluded.push(
      "Boundary note: “at” and “after” this event treat outcomes tied to that same event the same for character and world state. Intra-event order is not resolved.",
    );
  }
  for (const character of characters) {
    if (character.conflicts) staleOrExcluded.push(`${character.title}: ${character.conflicts} state conflict(s) at this point.`);
    if (character.unplaced) staleOrExcluded.push(`${character.title}: ${character.unplaced} state change(s) could not be placed.`);
  }
  if (input.unsavedEditorText) {
    staleOrExcluded.push("Editor text on this page is unsaved and is not treated as a saved revision.");
  }

  const anchorLabel =
    storyTime.anchor && storyTime.storyEventId
      ? formatAnchorLabel(storyTime.anchor.relation, storyTime.eventTitle || storyTime.anchor.eventTitle)
      : null;

  return {
    focusRecordId: focus.recordId,
    mode,
    storyTime,
    anchorLabel,
    unsavedEditorText: input.unsavedEditorText === true,
    characters,
    world,
    revelations,
    retrieval: {
      cap,
      included,
      excludedByCap,
      nameSearchStoppedEarly: ordered.length >= 100,
      note:
        ordered.length >= 100
          ? "Candidate search stopped at a safety limit; this is not a total count of every dossier in the series."
          : `Character selection cap is ${cap}. Linked dossiers are preferred; name mentions fill remaining slots. Explicit Include moves a dossier into the capped set.`,
    },
    staleOrExcluded,
  };
}

/** Assistant-facing assembly that shares the same story-time resolver. */
export async function assembleWritingContextsForAssistant(
  db: DbOrTx,
  projectId: string,
  input: {
    focusRecordId?: string | null;
    mode?: WritingContextMode;
    allowFuturePlans?: boolean;
    characterRecordIds?: string[];
    limit?: number;
  },
) {
  return assembleCharacterWritingContexts(db, projectId, input);
}

export type { FocusManuscript };
