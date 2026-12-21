/**
 * Read-only book Weave inspection: original plan, manuscript links, and
 * selected-draft evidence. This module does not write canon, prose, revisions,
 * protection, Weave rows, or story events.
 */

import { isRecordType, RECORD_TYPE_LABELS } from "@/domain/recordTypes";
import type { DbOrTx } from "@/server/db";
import { WEAVE } from "@/ui/labels";
import {
  assemblePlanProgressInspection,
  type PlanInspectionBeatInput,
  type PlanInspectionDraftSelection,
  type PlanInspectionEvidenceInput,
  type PlanInspectionLinkInput,
  type PlanProgressInspection,
} from "@/weave/planProgressInspection";

const MANUSCRIPT_TYPES = new Set(["manuscript_chapter", "manuscript_scene"]);

interface ManuscriptRow {
  id: string;
  title: string;
  type: string;
  draftId: string | null;
  trashedAt: Date | null;
}

function isLiveManuscript(record: { type: string; trashedAt: Date | null } | null | undefined): boolean {
  return Boolean(record && record.trashedAt === null && MANUSCRIPT_TYPES.has(record.type));
}

function linkFromRecord(recordId: string, record: ManuscriptRow | null): PlanInspectionLinkInput {
  if (!record || !isRecordType(record.type)) {
    return { recordId, title: "", typeLabel: "", draftId: record?.draftId ?? null, unavailable: true };
  }
  return {
    recordId,
    title: record.title,
    typeLabel: RECORD_TYPE_LABELS[record.type],
    draftId: record.draftId,
    unavailable: !isLiveManuscript(record),
  };
}

function draftScopeLabel(scope: string, drafts: Map<string, string>): string {
  if (scope === "all") return WEAVE.planInspectionScopeAll;
  if (scope === "unscoped") return WEAVE.planInspectionScopeUnscoped;
  return drafts.get(scope) ?? WEAVE.planInspectionScopeMissing;
}

function selectionFor(
  selectedDraftId: string | null,
  drafts: Array<{ id: string; label: string }>,
): PlanInspectionDraftSelection {
  if (selectedDraftId) {
    const match = drafts.find((draft) => draft.id === selectedDraftId);
    if (match) return { kind: "selected", id: match.id, label: match.label };
    return { kind: "missing", id: null, label: null };
  }
  if (drafts.length === 0) return { kind: "legacy", id: null, label: null };
  return { kind: "missing", id: null, label: null };
}

/**
 * Inspect one book's original plan against explicit manuscript links and
 * evidence on the selected Write draft. `selectedDraftId` null means the
 * legacy manuscript when the book has no drafts.
 */
export async function inspectWeavePlanProgress(
  db: DbOrTx,
  projectId: string,
  selectedDraftId: string | null,
): Promise<PlanProgressInspection> {
  const [drafts, grids, evidenceRows, setupRows, plannedEvents] = await Promise.all([
    db.manuscriptDraft.findMany({
      where: { projectId },
      select: { id: true, label: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    db.weaveGrid.findMany({
      where: { projectId, viewKind: "original" },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        title: true,
        beats: {
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: {
            id: true,
            title: true,
            manuscriptRecordId: true,
            manuscriptRecord: {
              select: { id: true, title: true, type: true, draftId: true, trashedAt: true },
            },
            manuscriptLinks: {
              orderBy: [{ position: "asc" }, { id: "asc" }],
              select: {
                id: true,
                recordId: true,
                position: true,
                record: { select: { id: true, title: true, type: true, draftId: true, trashedAt: true } },
              },
            },
          },
        },
      },
    }),
    db.storyEventEvidence.findMany({
      where: { projectId },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        sourceRecordId: true,
        revisionNumber: true,
        evidenceKind: true,
        needsRecheck: true,
        event: { select: { id: true, title: true, planned: true } },
        source: { select: { title: true, draftId: true, trashedAt: true } },
      },
    }),
    db.weaveSetupPayoff.findMany({
      where: { OR: [{ fromBeat: { projectId } }, { toBeat: { projectId } }] },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        fromBeat: {
          select: {
            title: true,
            project: { select: { title: true } },
          },
        },
        toBeat: {
          select: {
            title: true,
            project: { select: { title: true } },
            manuscriptRecord: { select: { type: true, trashedAt: true } },
            manuscriptLinks: { select: { record: { select: { type: true, trashedAt: true } } } },
          },
        },
      },
    }),
    db.storyEvent.findMany({
      where: { projectId, planned: true },
      orderBy: [{ title: "asc" }, { id: "asc" }],
      select: { id: true, title: true, draftScope: true, timeLabel: true },
    }),
  ]);

  const draftLabels = new Map(drafts.map((draft) => [draft.id, draft.label]));
  const originalBeats: PlanInspectionBeatInput[] = [];
  for (const grid of grids) {
    for (const beat of grid.beats) {
      const links: PlanInspectionLinkInput[] = [];
      const seen = new Set<string>();
      for (const row of beat.manuscriptLinks) {
        if (seen.has(row.recordId)) continue;
        seen.add(row.recordId);
        links.push(linkFromRecord(row.recordId, row.record));
      }
      if (beat.manuscriptRecordId && !seen.has(beat.manuscriptRecordId)) {
        links.unshift(linkFromRecord(beat.manuscriptRecordId, beat.manuscriptRecord));
      }
      originalBeats.push({
        id: beat.id,
        gridId: grid.id,
        gridTitle: grid.title,
        title: beat.title,
        links,
      });
    }
  }

  const evidence: PlanInspectionEvidenceInput[] = evidenceRows.map((row) => ({
    id: row.id,
    sourceRecordId: row.sourceRecordId,
    sourceTitle: row.source.title,
    sourceDraftId: row.source.draftId,
    sourceUnavailable: row.source.trashedAt !== null,
    revisionNumber: row.revisionNumber,
    evidenceKind: row.evidenceKind,
    needsRecheck: row.needsRecheck,
    eventId: row.event.id,
    eventTitle: row.event.title,
    eventPlanned: row.event.planned,
  }));

  return assemblePlanProgressInspection({
    projectId,
    selectedDraft: selectionFor(selectedDraftId, drafts),
    originalBeats,
    evidence,
    setupPayoffs: setupRows.map((row) => ({
      id: row.id,
      fromTitle: row.fromBeat.title,
      toTitle: row.toBeat.title,
      fromProjectTitle: row.fromBeat.project.title,
      toProjectTitle: row.toBeat.project.title,
      payoffHasLiveManuscriptLink:
        isLiveManuscript(row.toBeat.manuscriptRecord) ||
        row.toBeat.manuscriptLinks.some((link) => isLiveManuscript(link.record)),
    })),
    plannedEvents: plannedEvents.map((event) => ({
      id: event.id,
      title: event.title,
      draftScopeLabel: draftScopeLabel(event.draftScope, draftLabels),
      timeLabel: event.timeLabel,
    })),
  });
}
