import { WORLD } from "@/ui/labels";
import type { DateConflictWarning } from "@/world/storyEventDates";
import type { TimelineBoard, TimelineWarning } from "@/world/timelineBoard";

export function timelineWarningText(warning: TimelineWarning): string {
  if (warning.kind === "same_date") return WORLD.timelineSameDate(warning.character, warning.places.join(", "));
  if (warning.kind === "reveal_order") return WORLD.timelineRevealOrder(warning.laterTitle, warning.earlierTitle);
  return WORLD.timelineBeforeBirth(warning.character, warning.birthTitle);
}

export function timelineWarningKey(warning: TimelineWarning): string {
  if (warning.kind === "same_date") return `date:${warning.eventId}:${warning.character}:${warning.places.join("|")}`;
  if (warning.kind === "reveal_order") return `reveal:${warning.earlierEventId}:${warning.laterEventId}`;
  return `birth:${warning.eventId}:${warning.character}:${warning.birthTitle}`;
}

export function timelineWarningKindLabel(warning: TimelineWarning): string {
  if (warning.kind === "same_date") return WORLD.timelineAdvisorySameDate;
  if (warning.kind === "reveal_order") return WORLD.timelineAdvisoryRevealOrder;
  return WORLD.timelineAdvisoryBeforeBirth;
}

export function eventIdsForTimelineWarning(warning: TimelineWarning): string[] {
  if (warning.kind === "same_date" || warning.kind === "before_birth") return [warning.eventId];
  return [warning.earlierEventId, warning.laterEventId];
}

export function filterTimelineBoard(board: TimelineBoard, visibleEventIds: ReadonlySet<string>): TimelineBoard {
  return {
    ...board,
    marks: board.marks.filter((mark) => visibleEventIds.has(mark.eventId)),
    warnings: board.warnings.filter((warning) =>
      eventIdsForTimelineWarning(warning).every((id) => visibleEventIds.has(id)),
    ),
  };
}

export interface TimelineEventAdvisory {
  eventId: string;
  boardWarnings: TimelineWarning[];
  dateWarnings: DateConflictWarning[];
}

export function advisoriesForEvent(
  eventId: string,
  boardWarnings: readonly TimelineWarning[],
  dateWarnings: readonly DateConflictWarning[],
): TimelineEventAdvisory {
  return {
    eventId,
    boardWarnings: boardWarnings.filter((warning) => eventIdsForTimelineWarning(warning).includes(eventId)),
    dateWarnings: [...dateWarnings],
  };
}

export function advisoryCount(advisory: TimelineEventAdvisory): number {
  return advisory.boardWarnings.length + advisory.dateWarnings.length;
}

export function hasAdvisories(advisory: TimelineEventAdvisory): boolean {
  return advisoryCount(advisory) > 0;
}