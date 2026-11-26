/**
 * Explicit story-time for a chapter or scene.
 * Distinct from manuscript order, reader revelation, and character knowledge.
 */

export const STORY_TIME_RELATIONS = ["at", "before", "after"] as const;
export type StoryTimeRelation = (typeof STORY_TIME_RELATIONS)[number];

export function isStoryTimeRelation(value: unknown): value is StoryTimeRelation {
  return typeof value === "string" && (STORY_TIME_RELATIONS as readonly string[]).includes(value);
}

/** How an applicable anchor was obtained for the open manuscript focus. */
export type StoryTimeOrigin = "scene" | "chapter" | "none" | "multiple" | "reference";

export type StoryTimeStatus = "resolved" | "unresolved" | "multiple" | "inherited" | "unavailable";

export interface StoryTimeAnchorView {
  id: string;
  manuscriptRecordId: string;
  relation: StoryTimeRelation;
  storyEventId: string | null;
  eventTitle: string;
  eventTitleSnapshot: string;
  eventAvailable: boolean;
  revision: number;
  updatedAt: string;
}

export interface StoryTimeSceneChoice {
  id: string;
  title: string;
  anchorLabel: string;
}

export interface ApplicableStoryTime {
  status: StoryTimeStatus;
  /** Plain-language reason when unresolved, multiple, or unavailable. */
  reason: string;
  origin: StoryTimeOrigin;
  /** True when a scene is using its chapter's anchor. */
  inherited: boolean;
  /** Chapter anchor is a reference point, not proof every passage occurs then. */
  chapterIsReference: boolean;
  anchor: StoryTimeAnchorView | null;
  /** Narrative boundary for Living Profile / world history resolution. */
  boundary: "at_point" | "before_event" | "after_event" | null;
  storyEventId: string | null;
  eventTitle: string | null;
  sceneChoices: StoryTimeSceneChoice[];
}

export function relationToBoundary(relation: StoryTimeRelation): "at_point" | "before_event" | "after_event" {
  if (relation === "before") return "before_event";
  if (relation === "after") return "after_event";
  return "at_point";
}

export function formatAnchorLabel(relation: StoryTimeRelation, eventTitle: string): string {
  const title = eventTitle.trim() || "an event";
  if (relation === "before") return `Immediately before “${title}”`;
  if (relation === "after") return `Immediately after “${title}”`;
  return `At “${title}”`;
}

export function emptyApplicableStoryTime(reason: string): ApplicableStoryTime {
  return {
    status: "unresolved",
    reason,
    origin: "none",
    inherited: false,
    chapterIsReference: false,
    anchor: null,
    boundary: null,
    storyEventId: null,
    eventTitle: null,
    sceneChoices: [],
  };
}
