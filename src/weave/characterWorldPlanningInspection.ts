/**
 * Read-only character and world planning inspection over published overlays.
 * This module does not read or write a database. It does not resolve variant
 * inheritance, filter by knowledge, or treat an approved series plan as
 * established character state.
 */

import type {
  ArcMovement,
  BookState,
  CharacterDevelopment,
  DevelopmentArc,
  MilestoneLink,
  MilestoneStatus,
  SeriesDevelopmentPlan,
  StateChange,
} from "@/domain/characterDevelopment";
import type { AuthorityStatus } from "@/domain/statuses";
import type { WorldFieldHistoryChange, WorldProfile, WorldProfileFieldValue } from "@/domain/worldProfile";
import { visibleWorldFieldHistory } from "@/domain/worldProfileHistory";

export const SERIES_PLAN_INTENTION_KEYS = [
  "overallArc",
  "initialEmotionalState",
  "longTermGoals",
  "persistentInternalConflict",
  "majorTransformations",
  "intendedFinalState",
  "unresolvedThreads",
] as const;

export type SeriesPlanIntentionKey = (typeof SERIES_PLAN_INTENTION_KEYS)[number];

export const BOOK_PLAN_INTENTION_KEYS = [
  "externalGoal",
  "internalNeed",
  "activeMisbelief",
  "turningPoints",
  "relationshipChanges",
  "emotionalSetbacks",
  "transformativeEvents",
  "carryForwardConsequences",
  "openingNote",
  "closingNote",
] as const;

export type BookPlanIntentionKey = (typeof BOOK_PLAN_INTENTION_KEYS)[number];

export interface PlanningBeatRef {
  id: string;
  title: string;
  gridId: string;
  gridTitle: string;
  projectId: string;
  projectTitle: string;
}

export interface PlanningCharacterInput {
  id: string;
  title: string;
  homeProjectId: string;
  profile: CharacterDevelopment;
}

export interface PlanningWorldRecordInput {
  id: string;
  title: string;
  type: string;
  typeLabel: string;
  homeProjectId: string;
  profile: WorldProfile | null;
}

export interface PlanningEventInput {
  id: string;
  title: string;
}

export interface PlanningBookInput {
  projectId: string;
  title: string;
}

export interface CharacterWorldPlanningInput {
  projectId: string;
  characters: readonly PlanningCharacterInput[];
  omittedVariantCount: number;
  beats: readonly PlanningBeatRef[];
  worldRecords: readonly PlanningWorldRecordInput[];
  plannedEvents: readonly PlanningEventInput[];
  books?: readonly PlanningBookInput[];
}

export interface IntentionText {
  key: string;
  text: string;
}

export interface MilestoneBeatLink {
  weaveBeatId: string;
  beatTitle: string;
  gridId: string;
  gridTitle: string;
  projectId: string;
  href: string;
  unresolved: boolean;
}

export interface MilestoneInspection {
  id: string;
  title: string;
  summary: string;
  status: MilestoneStatus;
  intention: boolean;
  bookProjectId: string | null;
  beat: MilestoneBeatLink | null;
}

export interface ArcInspection {
  id: string;
  title: string;
  description: string;
  approval: AuthorityStatus;
  movement: ArcMovement;
  scope: "series" | "book";
  bookProjectId: string | null;
  intention: true;
  milestones: MilestoneInspection[];
}

export interface BookStateInspection {
  projectId: string;
  title: string | null;
  intention: true;
  fields: IntentionText[];
}

export interface PlannedStateInspection {
  id: string;
  facet: string;
  text: string;
  approval: AuthorityStatus;
  intention: true;
  bookProjectId: string | null;
}

export interface UnplannedStateInspection {
  id: string;
  facet: string;
  text: string;
  approval: AuthorityStatus;
}

export interface CharacterPlanInspection {
  id: string;
  title: string;
  homeProjectId: string;
  href: string;
  seriesPlan: {
    approval: AuthorityStatus;
    intention: true;
    fields: IntentionText[];
  };
  arcs: ArcInspection[];
  bookStates: BookStateInspection[];
  plannedState: PlannedStateInspection[];
  realizedState: UnplannedStateInspection[];
  otherUnplannedState: UnplannedStateInspection[];
}

export interface BeatMilestoneInspection {
  milestoneId: string;
  milestoneTitle: string;
  characterId: string;
  characterTitle: string;
  characterHref: string;
  status: MilestoneStatus;
  intention: boolean;
}

export interface BeatInspection {
  id: string;
  title: string;
  gridId: string;
  gridTitle: string;
  projectId: string;
  href: string;
  milestones: BeatMilestoneInspection[];
}

export interface WorldHistoryInspection {
  id: string;
  fieldPath: string;
  planned: boolean;
  approval: AuthorityStatus;
  realized: boolean;
  valueText: string;
  note: string;
}

export interface WorldRecordInspection {
  id: string;
  title: string;
  type: string;
  typeLabel: string;
  href: string;
  plannedHistory: WorldHistoryInspection[];
  realizedHistory: WorldHistoryInspection[];
}

export interface CharacterWorldPlanningInspection {
  projectId: string;
  omittedVariantCount: number;
  characters: CharacterPlanInspection[];
  beats: BeatInspection[];
  worldRecords: WorldRecordInspection[];
  plannedEvents: PlanningEventInput[];
}

function encode(value: string): string {
  return encodeURIComponent(value);
}

export function characterPlanHref(homeProjectId: string, characterId: string): string {
  return `/projects/${encode(homeProjectId)}/records/${encode(characterId)}#character-development`;
}

export function worldRecordHref(viewingProjectId: string, recordId: string): string {
  return `/projects/${encode(viewingProjectId)}/records/${encode(recordId)}`;
}

export function beatHref(projectId: string, gridId: string, beatId: string): string {
  return `/projects/${encode(projectId)}/plan/weave/${encode(gridId)}#beat-${encode(beatId)}`;
}

export function milestoneAnchor(milestoneId: string): string {
  return `milestone-${milestoneId}`;
}

function filled(text: string): boolean {
  return text.trim().length > 0;
}

function seriesPlanFields(plan: SeriesDevelopmentPlan): IntentionText[] {
  return SERIES_PLAN_INTENTION_KEYS.flatMap((key) => (filled(plan[key]) ? [{ key, text: plan[key] }] : []));
}

function bookPlanFields(book: BookState): IntentionText[] {
  return BOOK_PLAN_INTENTION_KEYS.flatMap((key) => (filled(book[key]) ? [{ key, text: book[key] }] : []));
}

function milestoneIsIntention(status: MilestoneStatus): boolean {
  return status === "planned" || status === "ai_suggested";
}

function historyValueText(value: WorldProfileFieldValue): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === "string" ? item : item.line))
      .filter((item) => item.trim())
      .join("; ");
  }
  if ("recordId" in value) return value.recordId;
  if ("amount" in value) return `${value.amount}${value.unit ? ` ${value.unit}` : ""}`;
  if ("freeText" in value && value.freeText) return value.freeText;
  return "";
}

function historySuperseded(history: readonly WorldFieldHistoryChange[], changeId: string): boolean {
  return history.some((change) => change.supersedesId === changeId && change.approval === "approved" && !change.planned);
}

function historyView(change: WorldFieldHistoryChange, history: readonly WorldFieldHistoryChange[]): WorldHistoryInspection {
  const realized = change.approval === "approved" && !change.planned && !historySuperseded(history, change.id);
  return {
    id: change.id,
    fieldPath: change.fieldPath,
    planned: change.planned,
    approval: change.approval,
    realized,
    valueText: historyValueText(change.value),
    note: change.note,
  };
}

function beatLink(beatId: string, beats: ReadonlyMap<string, PlanningBeatRef>): MilestoneBeatLink {
  const beat = beats.get(beatId);
  if (!beat) {
    return {
      weaveBeatId: beatId,
      beatTitle: "",
      gridId: "",
      gridTitle: "",
      projectId: "",
      href: "",
      unresolved: true,
    };
  }
  return {
    weaveBeatId: beat.id,
    beatTitle: beat.title,
    gridId: beat.gridId,
    gridTitle: beat.gridTitle,
    projectId: beat.projectId,
    href: beatHref(beat.projectId, beat.gridId, beat.id),
    unresolved: false,
  };
}

function inspectMilestone(milestone: MilestoneLink, beats: ReadonlyMap<string, PlanningBeatRef>): MilestoneInspection {
  return {
    id: milestone.id,
    title: milestone.title,
    summary: milestone.summary,
    status: milestone.status,
    intention: milestoneIsIntention(milestone.status),
    bookProjectId: milestone.bookProjectId,
    beat: milestone.weaveBeatId ? beatLink(milestone.weaveBeatId, beats) : null,
  };
}

function inspectArc(arc: DevelopmentArc, beats: ReadonlyMap<string, PlanningBeatRef>): ArcInspection {
  return {
    id: arc.id,
    title: arc.title,
    description: arc.description,
    approval: arc.approval,
    movement: arc.movement,
    scope: arc.scope,
    bookProjectId: arc.bookProjectId,
    intention: true,
    milestones: arc.milestones.map((milestone) => inspectMilestone(milestone, beats)),
  };
}

function inspectState(change: StateChange): PlannedStateInspection {
  return {
    id: change.id,
    facet: change.facet,
    text: change.presence === "unknown" ? "" : change.text,
    approval: change.approval,
    intention: true,
    bookProjectId: change.bookProjectId,
  };
}

function inspectUnplannedState(change: StateChange): UnplannedStateInspection {
  return {
    id: change.id,
    facet: change.facet,
    text: change.presence === "unknown" ? "" : change.text,
    approval: change.approval,
  };
}

function stateChangeIsSuperseded(changes: readonly StateChange[], changeId: string): boolean {
  return changes.some(
    (change) => change.supersedesId === changeId && change.approval === "approved" && !change.planned,
  );
}

function stateChangeIsRealized(change: StateChange, changes: readonly StateChange[]): boolean {
  return (
    !change.planned &&
    change.approval === "approved" &&
    !stateChangeIsSuperseded(changes, change.id)
  );
}

function storedBookTitle(
  projectId: string,
  books: ReadonlyMap<string, string>,
): string | null {
  const title = books.get(projectId)?.trim();
  return title ? title : null;
}

export function assembleCharacterWorldPlanningInspection(
  input: CharacterWorldPlanningInput,
): CharacterWorldPlanningInspection {
  const beatsById = new Map(input.beats.map((beat) => [beat.id, beat]));
  const bookTitles = new Map(
    (input.books ?? []).flatMap((book) => {
      const title = book.title.trim();
      return title ? [[book.projectId, title] as const] : [];
    }),
  );
  const characters: CharacterPlanInspection[] = input.characters
    .filter((character) => character.profile.variant == null)
    .map((character) => {
      const unplanned = character.profile.stateChanges.filter((change) => !change.planned);
      return {
        id: character.id,
        title: character.title,
        homeProjectId: character.homeProjectId,
        href: characterPlanHref(character.homeProjectId, character.id),
        seriesPlan: {
          approval: character.profile.seriesPlan.approval,
          intention: true,
          fields: seriesPlanFields(character.profile.seriesPlan),
        },
        arcs: character.profile.arcs.map((arc) => inspectArc(arc, beatsById)),
        bookStates: character.profile.bookStates.map((book) => ({
          projectId: book.projectId,
          title: storedBookTitle(book.projectId, bookTitles),
          intention: true as const,
          fields: bookPlanFields(book),
        })),
        plannedState: character.profile.stateChanges.filter((change) => change.planned).map(inspectState),
        realizedState: unplanned
          .filter((change) => stateChangeIsRealized(change, character.profile.stateChanges))
          .map(inspectUnplannedState),
        otherUnplannedState: unplanned
          .filter((change) => !stateChangeIsRealized(change, character.profile.stateChanges))
          .map(inspectUnplannedState),
      };
    });

  const milestonesByBeat = new Map<string, BeatMilestoneInspection[]>();
  for (const character of characters) {
    for (const arc of character.arcs) {
      for (const milestone of arc.milestones) {
        if (!milestone.beat || milestone.beat.unresolved) continue;
        const list = milestonesByBeat.get(milestone.beat.weaveBeatId) ?? [];
        list.push({
          milestoneId: milestone.id,
          milestoneTitle: milestone.title,
          characterId: character.id,
          characterTitle: character.title,
          characterHref: character.href,
          status: milestone.status,
          intention: milestone.intention,
        });
        milestonesByBeat.set(milestone.beat.weaveBeatId, list);
      }
    }
  }

  const beats: BeatInspection[] = input.beats.map((beat) => ({
    id: beat.id,
    title: beat.title,
    gridId: beat.gridId,
    gridTitle: beat.gridTitle,
    projectId: beat.projectId,
    href: beatHref(beat.projectId, beat.gridId, beat.id),
    milestones: milestonesByBeat.get(beat.id) ?? [],
  }));

  const worldRecords: WorldRecordInspection[] = input.worldRecords.map((record) => {
    const history = record.profile ? visibleWorldFieldHistory(record.profile, input.projectId) : [];
    const views = history.map((change) => historyView(change, history));
    return {
      id: record.id,
      title: record.title,
      type: record.type,
      typeLabel: record.typeLabel,
      href: worldRecordHref(input.projectId, record.id),
      plannedHistory: views.filter((change) => change.planned),
      realizedHistory: views.filter((change) => change.realized),
    };
  });

  return {
    projectId: input.projectId,
    omittedVariantCount: input.omittedVariantCount,
    characters,
    beats,
    worldRecords,
    plannedEvents: input.plannedEvents.map((event) => ({ id: event.id, title: event.title })),
  };
}

export function beatsWithLinkedMilestones(
  inspection: CharacterWorldPlanningInspection,
  beatIds: ReadonlySet<string>,
): BeatInspection[] {
  return inspection.beats.filter((beat) => beatIds.has(beat.id) && beat.milestones.length > 0);
}
