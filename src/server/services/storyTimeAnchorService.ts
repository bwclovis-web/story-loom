import "server-only";
import {
  emptyApplicableStoryTime,
  formatAnchorLabel,
  isStoryTimeRelation,
  relationToBoundary,
  type ApplicableStoryTime,
  type StoryTimeAnchorView,
  type StoryTimeRelation,
  type StoryTimeSceneChoice,
} from "@/domain/storyTimeAnchor";
import { newId } from "@/domain/ids";
import { errorIssue } from "@/domain/issues";
import type { Db, DbOrTx } from "../db";
import { writeAudit } from "./auditService";
import { MutationRejectedError } from "./errors";
import { LIVE_RECORD } from "./trashFilters";

const UI_ACTOR = "author";

function rejected(message: string, recordId?: string, code: "INVALID_CHANGE" | "STALE_REVISION" | "RECORD_NOT_FOUND" = "INVALID_CHANGE") {
  return new MutationRejectedError([errorIssue(code, message, recordId ? { recordId } : {})]);
}

/** True when the ManuscriptStoryAnchor table has not been migrated yet. */
function isMissingAnchorTable(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2021"
  );
}

function toView(row: {
  id: string;
  manuscriptRecordId: string;
  relation: string;
  storyEventId: string | null;
  eventTitleSnapshot: string;
  revision: number;
  updatedAt: Date;
  storyEvent: { id: string; title: string } | null;
}): StoryTimeAnchorView {
  const relation = isStoryTimeRelation(row.relation) ? row.relation : "at";
  const eventAvailable = !!row.storyEvent;
  const eventTitle = row.storyEvent?.title?.trim() || row.eventTitleSnapshot.trim() || "";
  return {
    id: row.id,
    manuscriptRecordId: row.manuscriptRecordId,
    relation,
    storyEventId: row.storyEventId,
    eventTitle,
    eventTitleSnapshot: row.eventTitleSnapshot,
    eventAvailable,
    revision: row.revision,
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function requireManuscript(tx: DbOrTx, projectId: string, manuscriptRecordId: string) {
  const row = await tx.record.findFirst({
    where: { id: manuscriptRecordId, projectId, ...LIVE_RECORD },
    select: { id: true, type: true, title: true, parentRecordId: true, currentRevision: true },
  });
  if (!row || (row.type !== "manuscript_chapter" && row.type !== "manuscript_scene")) {
    throw rejected("Choose a chapter or scene in this project.", manuscriptRecordId, "RECORD_NOT_FOUND");
  }
  return row;
}

export async function getAnchor(
  db: DbOrTx,
  projectId: string,
  manuscriptRecordId: string,
): Promise<StoryTimeAnchorView | null> {
  try {
    const row = await db.manuscriptStoryAnchor.findFirst({
      where: { projectId, manuscriptRecordId },
      include: { storyEvent: { select: { id: true, title: true } } },
    });
    return row ? toView(row) : null;
  } catch (error) {
    if (isMissingAnchorTable(error)) return null;
    throw error;
  }
}

export async function listAnchorsForRecords(
  db: DbOrTx,
  projectId: string,
  manuscriptRecordIds: readonly string[],
): Promise<Map<string, StoryTimeAnchorView>> {
  if (!manuscriptRecordIds.length) return new Map();
  try {
    const rows = await db.manuscriptStoryAnchor.findMany({
      where: { projectId, manuscriptRecordId: { in: [...manuscriptRecordIds] } },
      include: { storyEvent: { select: { id: true, title: true } } },
    });
    return new Map(rows.map((row) => [row.manuscriptRecordId, toView(row)]));
  } catch (error) {
    if (isMissingAnchorTable(error)) return new Map();
    throw error;
  }
}

/**
 * Set or replace the explicit story-time anchor. Does not rewrite prose.
 * Checks manuscript currentRevision and the anchor row revision for concurrency.
 */
export async function setAnchor(
  db: Db,
  projectId: string,
  manuscriptRecordId: string,
  input: {
    relation: StoryTimeRelation;
    storyEventId: string;
    expectedAnchorRevision: number | null;
    expectedRecordRevision: number;
  },
): Promise<StoryTimeAnchorView> {
  if (!isStoryTimeRelation(input.relation)) {
    throw rejected("Choose at, before, or after an event.", manuscriptRecordId);
  }
  return db.$transaction(async (tx) => {
    const manuscript = await requireManuscript(tx, projectId, manuscriptRecordId);
    if (manuscript.currentRevision !== input.expectedRecordRevision) {
      throw rejected(
        "This chapter or scene changed since you opened the anchor editor. Refresh and try again.",
        manuscriptRecordId,
        "STALE_REVISION",
      );
    }
    const event = await tx.storyEvent.findFirst({
      where: { id: input.storyEventId, projectId },
      select: { id: true, title: true },
    });
    if (!event) throw rejected("That story event was not found.", manuscriptRecordId, "RECORD_NOT_FOUND");

    const existing = await tx.manuscriptStoryAnchor.findUnique({
      where: { manuscriptRecordId },
      include: { storyEvent: { select: { id: true, title: true } } },
    });
    if (existing) {
      if (input.expectedAnchorRevision === null || existing.revision !== input.expectedAnchorRevision) {
        throw rejected(
          "The story-time anchor changed since you loaded it. Refresh and try again.",
          manuscriptRecordId,
          "STALE_REVISION",
        );
      }
      const updated = await tx.manuscriptStoryAnchor.update({
        where: { id: existing.id },
        data: {
          relation: input.relation,
          storyEventId: event.id,
          eventTitleSnapshot: event.title,
          revision: { increment: 1 },
        },
        include: { storyEvent: { select: { id: true, title: true } } },
      });
      await writeAudit(tx, {
        projectId,
        action: "story_time_anchor.set",
        actor: UI_ACTOR,
        summary: `Set story-time for “${manuscript.title}”: ${formatAnchorLabel(input.relation, event.title)}`,
        details: {
          manuscriptRecordId,
          relation: input.relation,
          storyEventId: event.id,
          previousRevision: existing.revision,
          revision: updated.revision,
        },
      });
      return toView(updated);
    }

    if (input.expectedAnchorRevision !== null) {
      throw rejected(
        "The story-time anchor changed since you loaded it. Refresh and try again.",
        manuscriptRecordId,
        "STALE_REVISION",
      );
    }
    const created = await tx.manuscriptStoryAnchor.create({
      data: {
        id: newId("sta"),
        projectId,
        manuscriptRecordId,
        relation: input.relation,
        storyEventId: event.id,
        eventTitleSnapshot: event.title,
        revision: 0,
      },
      include: { storyEvent: { select: { id: true, title: true } } },
    });
    await writeAudit(tx, {
      projectId,
      action: "story_time_anchor.set",
      actor: UI_ACTOR,
      summary: `Set story-time for “${manuscript.title}”: ${formatAnchorLabel(input.relation, event.title)}`,
      details: {
        manuscriptRecordId,
        relation: input.relation,
        storyEventId: event.id,
        revision: created.revision,
      },
    });
    return toView(created);
  });
}

export async function clearAnchor(
  db: Db,
  projectId: string,
  manuscriptRecordId: string,
  input: { expectedAnchorRevision: number; expectedRecordRevision: number },
): Promise<void> {
  await db.$transaction(async (tx) => {
    const manuscript = await requireManuscript(tx, projectId, manuscriptRecordId);
    if (manuscript.currentRevision !== input.expectedRecordRevision) {
      throw rejected(
        "This chapter or scene changed since you opened the anchor editor. Refresh and try again.",
        manuscriptRecordId,
        "STALE_REVISION",
      );
    }
    const existing = await tx.manuscriptStoryAnchor.findUnique({ where: { manuscriptRecordId } });
    if (!existing) return;
    if (existing.revision !== input.expectedAnchorRevision) {
      throw rejected(
        "The story-time anchor changed since you loaded it. Refresh and try again.",
        manuscriptRecordId,
        "STALE_REVISION",
      );
    }
    await tx.manuscriptStoryAnchor.delete({ where: { id: existing.id } });
    await writeAudit(tx, {
      projectId,
      action: "story_time_anchor.clear",
      actor: UI_ACTOR,
      summary: `Cleared story-time for “${manuscript.title}”`,
      details: {
        manuscriptRecordId,
        previousStoryEventId: existing.storyEventId,
        previousRelation: existing.relation,
        eventTitleSnapshot: existing.eventTitleSnapshot,
      },
    });
  });
}

function fromAnchor(anchor: StoryTimeAnchorView, opts: {
  origin: ApplicableStoryTime["origin"];
  inherited: boolean;
  chapterIsReference: boolean;
}): ApplicableStoryTime {
  if (!anchor.eventAvailable || !anchor.storyEventId) {
    return {
      status: "unavailable",
      reason: anchor.eventTitleSnapshot
        ? `The anchored event “${anchor.eventTitleSnapshot}” is no longer available. Set a new story-time or clear the anchor.`
        : "The anchored event is no longer available. Set a new story-time or clear the anchor.",
      origin: opts.origin,
      inherited: opts.inherited,
      chapterIsReference: opts.chapterIsReference,
      anchor,
      boundary: null,
      storyEventId: null,
      eventTitle: anchor.eventTitleSnapshot || null,
      sceneChoices: [],
    };
  }
  return {
    status: opts.inherited ? "inherited" : "resolved",
    reason: opts.chapterIsReference
      ? "Chapter story-time is a reference point for this page, not proof that every passage occurs then."
      : opts.inherited
        ? "Inherited from the chapter. Override on this scene for a flashback or different time."
        : "",
    origin: opts.origin,
    inherited: opts.inherited,
    chapterIsReference: opts.chapterIsReference,
    anchor,
    boundary: relationToBoundary(anchor.relation),
    storyEventId: anchor.storyEventId,
    eventTitle: anchor.eventTitle,
    sceneChoices: [],
  };
}

/**
 * Resolve the applicable story-time for an open chapter or scene.
 * Never uses revelation links or manuscript order as chronology.
 */
export async function resolveApplicableStoryTime(
  db: DbOrTx,
  projectId: string,
  focus: { recordId: string; type: string; parentRecordId: string | null; title?: string },
): Promise<ApplicableStoryTime> {
  if (focus.type !== "manuscript_chapter" && focus.type !== "manuscript_scene") {
    return emptyApplicableStoryTime("Story-time applies to chapters and scenes only.");
  }

  const chapterId =
    focus.type === "manuscript_chapter" ? focus.recordId : focus.parentRecordId;
  const sceneId = focus.type === "manuscript_scene" ? focus.recordId : null;

  if (sceneId) {
    const own = await getAnchor(db, projectId, sceneId);
    if (own) return fromAnchor(own, { origin: "scene", inherited: false, chapterIsReference: false });
    if (chapterId) {
      const chapter = await getAnchor(db, projectId, chapterId);
      if (chapter) {
        return fromAnchor(chapter, { origin: "chapter", inherited: true, chapterIsReference: false });
      }
    }
    return emptyApplicableStoryTime(
      "Time unresolved. This scene has no story-time anchor, and its chapter has none to inherit.",
    );
  }

  // Chapter focus: detect conflicting scene anchors.
  const scenes = await db.record.findMany({
    where: { projectId, parentRecordId: focus.recordId, type: "manuscript_scene", ...LIVE_RECORD },
    select: { id: true, title: true },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
  });
  const sceneIds = scenes.map((s) => s.id);
  const anchors = await listAnchorsForRecords(
    db,
    projectId,
    [focus.recordId, ...sceneIds].filter((id): id is string => typeof id === "string" && id.length > 0),
  );
  const chapterAnchor = anchors.get(focus.recordId) ?? null;

  const sceneChoices: StoryTimeSceneChoice[] = [];
  const sceneKeys = new Set<string>();
  const chapterKey = chapterAnchor
    ? `${chapterAnchor.relation}:${chapterAnchor.storyEventId ?? `snap:${chapterAnchor.eventTitleSnapshot}`}`
    : null;
  for (const scene of scenes) {
    const anchor = anchors.get(scene.id);
    if (!anchor) continue;
    const label = anchor.eventAvailable
      ? formatAnchorLabel(anchor.relation, anchor.eventTitle)
      : `Unavailable (${anchor.eventTitleSnapshot || "event"})`;
    sceneChoices.push({ id: scene.id, title: scene.title, anchorLabel: label });
    sceneKeys.add(`${anchor.relation}:${anchor.storyEventId ?? `snap:${anchor.eventTitleSnapshot}`}`);
  }

  const differsFromChapter =
    !!chapterKey && [...sceneKeys].some((key) => key !== chapterKey);
  const scenesDisagree = sceneKeys.size > 1;
  const scenesOnlyWithoutChapter = !chapterAnchor && sceneChoices.length > 0;

  if (differsFromChapter || scenesDisagree || scenesOnlyWithoutChapter) {
    return {
      status: "multiple",
      reason: scenesOnlyWithoutChapter
        ? "Multiple story points. Scenes carry story-time but this chapter has no reference point. Open a scene or set a chapter story-time."
        : "Multiple story points. This chapter’s scenes use different story-times. Choose a scene, or treat the chapter anchor as a reference point only — not proof every passage occurs then.",
      origin: "multiple",
      inherited: false,
      chapterIsReference: !!chapterAnchor,
      anchor: chapterAnchor,
      boundary: chapterAnchor?.eventAvailable ? relationToBoundary(chapterAnchor.relation) : null,
      storyEventId: chapterAnchor?.eventAvailable ? chapterAnchor.storyEventId : null,
      eventTitle: chapterAnchor?.eventAvailable ? chapterAnchor.eventTitle : chapterAnchor?.eventTitleSnapshot ?? null,
      sceneChoices,
    };
  }

  if (chapterAnchor) {
    const resolved = fromAnchor(chapterAnchor, {
      origin: "reference",
      inherited: false,
      chapterIsReference: true,
    });
    return { ...resolved, sceneChoices };
  }

  return emptyApplicableStoryTime(
    scenes.length
      ? "Time unresolved. Set a story-time on this chapter or on a scene."
      : "Time unresolved. Set a story-time for this chapter (no scene records required).",
  );
}

export async function listStoryEventsForAnchorPicker(
  db: DbOrTx,
  projectId: string,
): Promise<Array<{ id: string; title: string; timeLabel: string; planned: boolean }>> {
  const rows = await db.storyEvent.findMany({
    where: { projectId },
    select: { id: true, title: true, timeLabel: true, planned: true, createdAt: true },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    timeLabel: row.timeLabel,
    planned: row.planned,
  }));
}
