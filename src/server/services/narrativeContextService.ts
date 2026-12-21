import { compareBookOrder } from "@/domain/bookOrder";
import {
  readCharacterDevelopment,
  type CharacterDevelopment,
  type KnowledgeItem,
  type NarrativePoint,
  type ResolvedState,
} from "@/domain/characterDevelopment";
import { parseJsonObject } from "@/domain/json";
import {
  assembleNarrativeContext,
  resolveCharacterStateForContext,
  resolveHolderKnowledgeForContext,
  resolveReaderKnowledgeForContext,
  resolveWorldFieldsForContext,
  type IdentityMode,
  type NarrativeContext,
  type NarrativeOperation,
  type NarrativePerspective,
  type OwnershipAvailabilityValue,
  type PresentationCutoffValue,
} from "@/domain/narrativeContext";
import { readWorldProfile, type WorldProfile } from "@/domain/worldProfile";
import type { ResolvedWorldFields } from "@/domain/worldProfileHistory";
import type { ApplicableStoryTime } from "@/domain/storyTimeAnchor";
import type { OrderEdge } from "@/world/storyOrder";
import type { DbOrTx } from "../db";
import { resolveProfileForConsumers } from "./characterInheritanceService";
import { loadFocusManuscript, narrativePointForManuscript } from "./characterWritingContextService";
import { getManuscriptDraft, listManuscriptDrafts } from "./draftService";
import { resolveAvailableImage } from "./imageService";
import { listSeriesBookProjects } from "./projectService";
import { getRevision } from "./recordService";
import { resolveAvailableReference } from "./seriesBibleService";
import { LIVE_PROJECT, LIVE_RECORD } from "./trashFilters";

/*
 * Shared narrative-context read resolver. Assembles existing inputs.
 * Does not write canon, knowledge, chronology, or persistence.
 * Does not apply series-order fallback as knowledge chronology.
 * Focus stays on the viewing project. Reader knowledge follows presentation cutoff.
 */

export interface ResolveNarrativeContextInput {
  projectId: string;
  draftId?: string | null;
  revision?: number | null;
  focusRecordId?: string | null;
  characterRecordId?: string | null;
  povCharacterRecordId?: string | null;
  worldRecordId?: string | null;
  recordIds?: readonly string[];
  imageIds?: readonly string[];
  selectedRecordIds?: readonly string[];
  pinnedRecordIds?: readonly string[];
  perspective?: NarrativePerspective;
  operation?: NarrativeOperation;
  explicitHistoryId?: string | null;
}

export interface ResolvedNarrativeContext {
  context: NarrativeContext;
  characterProfile: CharacterDevelopment | null;
  characterState: ResolvedState | null;
  characterKnowledge: KnowledgeItem[];
  readerKnowledge: KnowledgeItem[];
  worldProfile: WorldProfile | null;
  worldFields: ResolvedWorldFields | null;
  storyTime: ApplicableStoryTime | null;
}

export async function resolveNarrativeContext(
  db: DbOrTx,
  input: ResolveNarrativeContextInput,
): Promise<ResolvedNarrativeContext> {
  const project = await db.project.findFirst({
    where: { id: input.projectId, ...LIVE_PROJECT },
    select: { id: true, workspaceId: true },
  });
  const siblings = project ? await listSeriesBookProjects(db, input.projectId) : [];
  const siblingProjectIds = siblings.length ? siblings.map((book) => book.id) : project ? [project.id] : [];

  const drafts = project ? await listManuscriptDrafts(db, input.projectId) : [];
  const selectedDraftId = input.draftId ?? null;
  const selectedDraft = selectedDraftId && project ? await getManuscriptDraft(db, input.projectId, selectedDraftId) : null;

  // Focus stays on the viewing book. Sibling manuscripts are not this book's story-time.
  const focus = project ? await loadFocusManuscript(db, input.projectId, input.focusRecordId) : null;
  const manuscript = project
    ? await narrativePointForManuscript(db, input.projectId, focus)
    : {
        point: { bookProjectId: input.projectId, storyEventId: null, sequence: null } satisfies NarrativePoint,
        edges: [] as OrderEdge[],
        bookIds: [input.projectId],
        storyTime: null,
      };

  const pinTarget = revisionPinTarget({
    revision: input.revision ?? null,
    focusRecordId: focus?.recordId ?? null,
    characterRecordId: input.characterRecordId ?? null,
    worldRecordId: input.worldRecordId ?? null,
  });
  const pinned = pinTarget.unmatched
    ? { pinned: false, recordId: null, fields: null, authorityStatus: null }
    : await pinRequestedRevision(db, pinTarget.recordId, input.revision ?? null);

  const focusRow =
    focus && project
      ? await db.record.findFirst({
          where: { id: focus.recordId, projectId: input.projectId, ...LIVE_RECORD },
          select: { currentRevision: true, draftId: true, authorityStatus: true, protected: true, position: true },
        })
      : null;

  const presentation = project
    ? await resolvePresentationCutoff(db, input.projectId, {
        draftId: selectedDraftId,
        hasDrafts: drafts.length > 0,
        focus,
      })
    : null;

  const recordIds = uniqueIds([
    ...(input.recordIds ?? []),
    input.characterRecordId,
    input.povCharacterRecordId,
    input.worldRecordId,
    input.focusRecordId,
  ]);
  const availableRecords: OwnershipAvailabilityValue["records"] = [];
  for (const recordId of recordIds) {
    const available = project ? await resolveAvailableReference(db, input.projectId, recordId) : null;
    availableRecords.push({
      recordId,
      available: Boolean(available),
      isShared: available?.isShared === true,
      homeProjectId: available?.record.projectId ?? null,
    });
  }
  const availableImages: OwnershipAvailabilityValue["images"] = [];
  for (const imageId of input.imageIds ?? []) {
    const available = project ? await resolveAvailableImage(db, input.projectId, imageId) : null;
    availableImages.push({
      imageId,
      available: Boolean(available),
      isShared: available?.isShared === true,
    });
  }

  const characterAvailable = input.characterRecordId
    ? availableRecords.find((row) => row.recordId === input.characterRecordId)?.available === true
    : null;
  const povAvailable = input.povCharacterRecordId
    ? availableRecords.find((row) => row.recordId === input.povCharacterRecordId)?.available === true
    : null;

  const revisionBlocksReads = input.revision != null && pinned.pinned !== true;

  let characterProfile: CharacterDevelopment | null = null;
  let identityMode: IdentityMode = "ordinary";
  let planApproved = false;
  let authorityPlanned = false;
  if (!revisionBlocksReads && input.characterRecordId && characterAvailable && project) {
    const available = await resolveAvailableReference(db, input.projectId, input.characterRecordId);
    if (available?.record.type === "character_dossier") {
      const fields =
        pinned.pinned && pinned.recordId === available.record.id && pinned.fields
          ? pinned.fields
          : available.record.fields;
      const stored = readCharacterDevelopment(fields);
      identityMode = stored.profile.variant?.foundationRecordId ? "variant-in-view" : "ordinary";
      const inherited = await resolveProfileForConsumers(
        db,
        available.record.projectId,
        available.record.id,
        stored.profile,
        available.record.title,
        available.record.protected,
      );
      // Slice 1 does not apply withSeriesBookOrderFallback. Series order is not knowledge chronology.
      characterProfile = inherited.profile;
      planApproved = inherited.profile.seriesPlan.approval === "approved";
      authorityPlanned = overlayHasPlannedDevelopment(inherited.profile);
    }
  }

  let worldProfile: WorldProfile | null = null;
  if (!revisionBlocksReads && input.worldRecordId && project) {
    const available = await resolveAvailableReference(db, input.projectId, input.worldRecordId);
    if (available) {
      const fields =
        pinned.pinned && pinned.recordId === available.record.id && pinned.fields
          ? pinned.fields
          : available.record.fields;
      worldProfile = readWorldProfile(fields).profile;
    }
  }

  const authorityRecordId = input.characterRecordId ?? input.worldRecordId ?? input.focusRecordId ?? null;
  let authorityApproval: string | null = focusRow?.authorityStatus ?? null;
  let authorityProtected: boolean | null = focusRow?.protected ?? null;
  if (authorityRecordId && project) {
    const available = await resolveAvailableReference(db, input.projectId, authorityRecordId);
    if (available) {
      authorityApproval =
        pinned.pinned && pinned.recordId === available.record.id && pinned.authorityStatus
          ? pinned.authorityStatus
          : available.record.authorityStatus;
      authorityProtected = available.record.protected;
    } else {
      authorityApproval = null;
      authorityProtected = null;
    }
  }

  if (!authorityPlanned && manuscript.point.storyEventId) {
    const event = await db.storyEvent.findFirst({
      where: { id: manuscript.point.storyEventId },
      select: { planned: true },
    });
    authorityPlanned = event?.planned === true;
  }

  const context = assembleNarrativeContext({
    projectId: input.projectId,
    workspaceId: project?.workspaceId ?? null,
    siblingProjectIds,
    availableRecords,
    availableImages,
    selectedDraftId,
    draftExists: selectedDraftId ? Boolean(selectedDraft) : null,
    projectHasDrafts: drafts.length > 0,
    focusRecordId: focus?.recordId ?? null,
    focusRevision: focusRow?.currentRevision ?? null,
    requestedRevision: input.revision ?? null,
    revisionPinned: input.revision == null ? null : pinned.pinned,
    explicitHistoryId: input.explicitHistoryId ?? null,
    point: manuscript.point,
    edges: manuscript.edges,
    storyTime: manuscript.storyTime,
    storyTimeStatus: manuscript.storyTime?.status ?? null,
    presentation,
    characterRecordId: input.characterRecordId ?? null,
    characterAvailable,
    povCharacterRecordId: input.povCharacterRecordId ?? null,
    povAvailable,
    perspective: input.perspective,
    identityMode,
    authorityRecordId,
    authorityApproval,
    authorityPlanned,
    authorityProtected,
    planApproved,
    operation: input.operation,
    selectedRecordIds: input.selectedRecordIds,
    pinnedRecordIds: input.pinnedRecordIds,
  });

  const characterState =
    characterProfile && !revisionBlocksReads ? resolveCharacterStateForContext(characterProfile, context) : null;
  const characterKnowledge =
    characterProfile && !revisionBlocksReads
      ? resolveHolderKnowledgeForContext(characterProfile, context, ["character", "both"])
      : [];
  const revealedEventIds =
    project && presentation?.presentedRecordIds.length
      ? await revealedEventsAtCutoff(db, input.projectId, presentation.presentedRecordIds)
      : [];
  const readerKnowledge =
    characterProfile && !revisionBlocksReads
      ? resolveReaderKnowledgeForContext(characterProfile, context, revealedEventIds)
      : [];
  const worldFields =
    worldProfile && project && !revisionBlocksReads
      ? resolveWorldFieldsForContext(worldProfile, context, input.projectId)
      : null;

  return {
    context,
    characterProfile: revisionBlocksReads ? null : characterProfile,
    characterState,
    characterKnowledge,
    readerKnowledge,
    worldProfile: revisionBlocksReads ? null : worldProfile,
    worldFields,
    storyTime: manuscript.storyTime,
  };
}

async function pinRequestedRevision(
  db: DbOrTx,
  recordId: string | null,
  revision: number | null,
): Promise<{
  pinned: boolean;
  recordId: string | null;
  fields: ReturnType<typeof parseJsonObject> | null;
  authorityStatus: string | null;
}> {
  if (revision == null) {
    return { pinned: false, recordId, fields: null, authorityStatus: null };
  }
  if (!recordId) {
    return { pinned: false, recordId: null, fields: null, authorityStatus: null };
  }
  const row = await getRevision(db, recordId, revision);
  if (!row) {
    return { pinned: false, recordId, fields: null, authorityStatus: null };
  }
  return {
    pinned: true,
    recordId,
    fields: row.fields,
    authorityStatus: row.authorityStatus,
  };
}

async function resolvePresentationCutoff(
  db: DbOrTx,
  projectId: string,
  input: {
    draftId: string | null;
    hasDrafts: boolean;
    focus: { recordId: string; type: string; parentRecordId: string | null; draftId: string | null; projectId: string } | null;
  },
): Promise<PresentationCutoffValue | null> {
  if (input.hasDrafts && !input.draftId) return null;
  if (!input.focus) return null;
  if (input.focus.projectId !== projectId) return null;
  if (input.draftId && input.focus.draftId && input.focus.draftId !== input.draftId) return null;

  const chapterId =
    input.focus.type === "manuscript_chapter"
      ? input.focus.recordId
      : input.focus.type === "manuscript_scene"
        ? input.focus.parentRecordId
        : input.focus.parentRecordId;
  const sceneId = input.focus.type === "manuscript_scene" ? input.focus.recordId : null;
  if (!chapterId) return null;

  const draftFilter = input.draftId ? { draftId: input.draftId } : { draftId: null };
  const chapters = await db.record.findMany({
    where: { projectId, type: "manuscript_chapter", ...LIVE_RECORD, ...draftFilter },
    select: { id: true, position: true, createdAt: true },
  });
  const orderedChapters = [...chapters].sort((left, right) =>
    compareBookOrder(
      { id: left.id, position: left.position, createdAt: left.createdAt.toISOString() },
      { id: right.id, position: right.position, createdAt: right.createdAt.toISOString() },
    ),
  );
  const chapter = orderedChapters.find((row) => row.id === chapterId) ?? null;
  if (!chapter) return null;
  const chapterIndex = orderedChapters.findIndex((row) => row.id === chapter.id);

  const scenes = await db.record.findMany({
    where: {
      projectId,
      type: "manuscript_scene",
      parentRecordId: { in: orderedChapters.map((row) => row.id) },
      ...LIVE_RECORD,
      ...draftFilter,
    },
    select: { id: true, parentRecordId: true, position: true, createdAt: true },
  });
  const scenesByChapter = new Map<string, typeof scenes>();
  for (const scene of scenes) {
    if (!scene.parentRecordId) continue;
    const list = scenesByChapter.get(scene.parentRecordId) ?? [];
    list.push(scene);
    scenesByChapter.set(scene.parentRecordId, list);
  }

  const walk: string[] = [];
  for (const orderedChapter of orderedChapters) {
    walk.push(orderedChapter.id);
    const chapterScenes = [...(scenesByChapter.get(orderedChapter.id) ?? [])].sort((left, right) =>
      compareBookOrder(
        { id: left.id, position: left.position, createdAt: left.createdAt.toISOString() },
        { id: right.id, position: right.position, createdAt: right.createdAt.toISOString() },
      ),
    );
    for (const scene of chapterScenes) walk.push(scene.id);
  }

  let scenePosition: number | null = null;
  let sceneIndex: number | null = null;
  const chapterScenes = [...(scenesByChapter.get(chapterId) ?? [])].sort((left, right) =>
    compareBookOrder(
      { id: left.id, position: left.position, createdAt: left.createdAt.toISOString() },
      { id: right.id, position: right.position, createdAt: right.createdAt.toISOString() },
    ),
  );
  // Chapter focus includes that chapter and its scenes. Scene focus stops at the scene.
  let cutoffId = chapterId;
  if (sceneId) {
    const scene = chapterScenes.find((row) => row.id === sceneId) ?? null;
    if (!scene) return null;
    scenePosition = scene.position;
    sceneIndex = chapterScenes.findIndex((row) => row.id === scene.id);
    cutoffId = sceneId;
  } else if (chapterScenes.length) {
    cutoffId = chapterScenes[chapterScenes.length - 1]!.id;
  }
  const presentationIndex = walk.findIndex((id) => id === cutoffId);
  if (presentationIndex < 0) return null;

  return {
    draftId: input.draftId,
    chapterRecordId: chapterId,
    sceneRecordId: sceneId,
    chapterPosition: chapter.position,
    scenePosition,
    chapterIndex,
    sceneIndex,
    presentationIndex,
    presentedRecordIds: walk.slice(0, presentationIndex + 1),
  };
}

async function revealedEventsAtCutoff(
  db: DbOrTx,
  projectId: string,
  presentedRecordIds: readonly string[],
): Promise<string[]> {
  if (!presentedRecordIds.length) return [];
  const rows = await db.storyEventScene.findMany({
    where: { projectId, manuscriptRecordId: { in: [...presentedRecordIds] } },
    select: { eventId: true },
  });
  return [...new Set(rows.map((row) => row.eventId))];
}

function seriesPlanHasContent(profile: CharacterDevelopment): boolean {
  const plan = profile.seriesPlan;
  return [
    plan.overallArc,
    plan.initialEmotionalState,
    plan.longTermGoals,
    plan.persistentInternalConflict,
    plan.majorTransformations,
    plan.intendedFinalState,
    plan.unresolvedThreads,
  ].some((value) => value.trim().length > 0);
}

/** Planned overlay items stay planned. Record approval is not realization. */
function overlayHasPlannedDevelopment(profile: CharacterDevelopment): boolean {
  if (profile.seriesPlan.approval === "approved" || seriesPlanHasContent(profile)) return true;
  if (profile.knowledge.some((item) => item.planned)) return true;
  if (profile.stateChanges.some((item) => item.planned)) return true;
  if (profile.arcs.some((arc) => arc.approval !== "approved" || arc.milestones.some((milestone) => milestone.status === "planned" || milestone.status === "ai_suggested"))) {
    return true;
  }
  return profile.bookStates.some(
    (book) => book.openingApproval !== "approved" || book.closingApproval !== "approved",
  );
}

/**
 * One revision input pins only the matching focused record.
 * A manuscript revision is not applied to a dossier, or a dossier revision to a manuscript.
 */
function revisionPinTarget(input: {
  revision: number | null;
  focusRecordId: string | null;
  characterRecordId: string | null;
  worldRecordId: string | null;
}): { recordId: string | null; unmatched: boolean } {
  if (input.revision == null) return { recordId: null, unmatched: false };
  const overlayIds = uniqueIds([input.characterRecordId, input.worldRecordId]);
  if (input.focusRecordId && overlayIds.length) return { recordId: null, unmatched: true };
  if (overlayIds.length > 1) return { recordId: null, unmatched: true };
  if (overlayIds.length === 1) return { recordId: overlayIds[0]!, unmatched: false };
  if (input.focusRecordId) return { recordId: input.focusRecordId, unmatched: false };
  return { recordId: null, unmatched: true };
}

function uniqueIds(ids: Array<string | null | undefined>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

export type { NarrativeContext };
