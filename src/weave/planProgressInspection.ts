/**
 * Read-only comparison of an original Weave plan, explicit manuscript links,
 * and selected-draft evidence. This module does not read or write a database.
 * It does not infer manuscript order, series order, story chronology,
 * knowledge chronology, or planned revelation from one another.
 */

import { isEvidenceKind, EVIDENCE_KIND_LABELS } from "@/world/establishedFacts";

export type PlanInspectionDraftKind = "legacy" | "selected" | "missing";

export interface PlanInspectionDraftSelection {
  kind: PlanInspectionDraftKind;
  /** Set when kind is "selected". */
  id: string | null;
  /** Stored draft label when kind is "selected". */
  label: string | null;
}

export interface PlanInspectionLinkInput {
  recordId: string;
  title: string;
  typeLabel: string;
  draftId: string | null;
  unavailable: boolean;
}

export interface PlanInspectionBeatInput {
  id: string;
  gridId: string;
  gridTitle: string;
  title: string;
  /** Explicit primary and extra manuscript links, already in stored link order. */
  links: readonly PlanInspectionLinkInput[];
}

export interface PlanInspectionEvidenceInput {
  id: string;
  sourceRecordId: string;
  sourceTitle: string;
  sourceDraftId: string | null;
  sourceUnavailable: boolean;
  revisionNumber: number;
  evidenceKind: string;
  needsRecheck: boolean;
  eventId: string;
  eventTitle: string;
  eventPlanned: boolean;
}

export interface PlanInspectionSetupInput {
  id: string;
  fromTitle: string;
  toTitle: string;
  fromProjectTitle: string;
  toProjectTitle: string;
  /** True when the payoff beat has a live chapter or scene link. */
  payoffHasLiveManuscriptLink: boolean;
}

export interface PlanInspectionEventInput {
  id: string;
  title: string;
  draftScopeLabel: string;
  /** Author-written time text. Empty means not recorded. Never used for sorting. */
  timeLabel: string;
}

export interface PlanInspectionInput {
  projectId: string;
  selectedDraft: PlanInspectionDraftSelection;
  /** Original-plan beats in stored plan order. */
  originalBeats: readonly PlanInspectionBeatInput[];
  /** Pinned passages in stored order. Passage text is not an input. */
  evidence: readonly PlanInspectionEvidenceInput[];
  /** Setup→payoff rows that touch this book, in stored order. */
  setupPayoffs: readonly PlanInspectionSetupInput[];
  /** Planned events only, in the caller's non-chronological order. */
  plannedEvents: readonly PlanInspectionEventInput[];
}

export interface PlanInspectionLinkView {
  recordId: string;
  title: string;
  typeLabel: string;
  unavailable: boolean;
  onSelectedDraft: boolean;
}

export interface PlanInspectionEvidenceView {
  id: string;
  sourceRecordId: string;
  sourceTitle: string;
  revisionNumber: number;
  evidenceKindLabel: string;
  needsRecheck: boolean;
  unavailable: boolean;
  eventId: string;
  eventTitle: string;
  eventPlanned: boolean;
}

export interface PlanInspectionBeatView {
  id: string;
  gridId: string;
  gridTitle: string;
  title: string;
  mapped: boolean;
  links: PlanInspectionLinkView[];
  evidence: PlanInspectionEvidenceView[];
}

export interface PlanProgressInspection {
  projectId: string;
  selectedDraft: PlanInspectionDraftSelection;
  progress: {
    mappedBeatCount: number;
    liveManuscriptLinkCount: number;
    unmappedBeatCount: number;
    openSetupPayoffCount: number;
    plannedEventCount: number;
  };
  originalBeats: PlanInspectionBeatView[];
  unmappedBeats: Array<{ id: string; title: string; gridTitle: string }>;
  unlinkedEvidence: PlanInspectionEvidenceView[];
  /** Pinned passages whose source is not the selected draft. */
  otherDraftEvidenceCount: number;
  /** Pinned passages withheld because no draft is selected. */
  heldEvidenceCount: number;
  openSetupPayoffs: Array<{
    id: string;
    fromTitle: string;
    toTitle: string;
    fromProjectTitle: string;
    toProjectTitle: string;
    crossBook: boolean;
  }>;
  plannedEvents: PlanInspectionEventInput[];
}

function onSelectedDraft(draftId: string | null, selection: PlanInspectionDraftSelection): boolean {
  if (selection.kind === "legacy") return draftId === null;
  if (selection.kind === "selected") return draftId === selection.id;
  return false;
}

function evidenceView(row: PlanInspectionEvidenceInput): PlanInspectionEvidenceView {
  return {
    id: row.id,
    sourceRecordId: row.sourceRecordId,
    sourceTitle: row.sourceTitle,
    revisionNumber: row.revisionNumber,
    evidenceKindLabel: isEvidenceKind(row.evidenceKind) ? EVIDENCE_KIND_LABELS[row.evidenceKind] : "Saved evidence",
    needsRecheck: row.needsRecheck,
    unavailable: row.sourceUnavailable,
    eventId: row.eventId,
    eventTitle: row.eventTitle,
    eventPlanned: row.eventPlanned,
  };
}

export function assemblePlanProgressInspection(input: PlanInspectionInput): PlanProgressInspection {
  const selection = input.selectedDraft;
  const beats: PlanInspectionBeatView[] = input.originalBeats.map((beat) => {
    const seen = new Set<string>();
    const links: PlanInspectionLinkView[] = [];
    for (const link of beat.links) {
      if (seen.has(link.recordId)) continue;
      seen.add(link.recordId);
      links.push({
        recordId: link.recordId,
        title: link.title,
        typeLabel: link.typeLabel,
        unavailable: link.unavailable,
        onSelectedDraft: onSelectedDraft(link.draftId, selection),
      });
    }
    return {
      id: beat.id,
      gridId: beat.gridId,
      gridTitle: beat.gridTitle,
      title: beat.title,
      mapped: links.some((link) => !link.unavailable),
      links,
      evidence: [],
    };
  });

  const linksByRecord = new Map<string, PlanInspectionBeatView[]>();
  for (const beat of beats) {
    for (const link of beat.links) {
      const list = linksByRecord.get(link.recordId) ?? [];
      list.push(beat);
      linksByRecord.set(link.recordId, list);
    }
  }

  const unlinkedEvidence: PlanInspectionEvidenceView[] = [];
  let otherDraftEvidenceCount = 0;
  let heldEvidenceCount = 0;
  for (const row of input.evidence) {
    const selected = onSelectedDraft(row.sourceDraftId, selection);
    if (!selected) {
      if (selection.kind === "missing") heldEvidenceCount += 1;
      else otherDraftEvidenceCount += 1;
      continue;
    }
    const view = evidenceView(row);
    const owners = linksByRecord.get(row.sourceRecordId) ?? [];
    if (owners.length === 0) {
      unlinkedEvidence.push(view);
      continue;
    }
    for (const beat of owners) beat.evidence.push(view);
  }

  const unmappedBeats = beats.flatMap((beat) =>
    beat.mapped ? [] : [{ id: beat.id, title: beat.title, gridTitle: beat.gridTitle }],
  );
  const openSetupPayoffs = input.setupPayoffs.flatMap((link) => {
    if (link.payoffHasLiveManuscriptLink) return [];
    return [
      {
        id: link.id,
        fromTitle: link.fromTitle,
        toTitle: link.toTitle,
        fromProjectTitle: link.fromProjectTitle,
        toProjectTitle: link.toProjectTitle,
        crossBook: link.fromProjectTitle !== link.toProjectTitle,
      },
    ];
  });

  return {
    projectId: input.projectId,
    selectedDraft: selection,
    progress: {
      mappedBeatCount: beats.filter((beat) => beat.mapped).length,
      liveManuscriptLinkCount: beats.reduce((sum, beat) => sum + beat.links.filter((link) => !link.unavailable).length, 0),
      unmappedBeatCount: unmappedBeats.length,
      openSetupPayoffCount: openSetupPayoffs.length,
      plannedEventCount: input.plannedEvents.length,
    },
    originalBeats: beats,
    unmappedBeats,
    unlinkedEvidence,
    otherDraftEvidenceCount,
    heldEvidenceCount,
    openSetupPayoffs,
    plannedEvents: input.plannedEvents.map((event) => ({ ...event })),
  };
}
