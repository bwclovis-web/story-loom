import type { DateConflictWarning } from "@/world/storyEventDates";

export type TimelinePlannedFilter = "all" | "planned" | "established";
export type TimelineTimeFilter = "all" | "unknown" | "dated";

export interface TimelineListFilterEvent {
  id: string;
  planned: boolean;
  structuredTime: string | null;
  timeLabel: string;
  structEraId: string | null;
  linkFilterRecordIds: readonly string[];
  dateWarnings: readonly DateConflictWarning[];
}

export interface TimelineListFilters {
  planned: TimelinePlannedFilter;
  time: TimelineTimeFilter;
  eraId: string;
  linkRecordId: string;
}

export const DEFAULT_TIMELINE_LIST_FILTERS: TimelineListFilters = {
  planned: "all",
  time: "all",
  eraId: "all",
  linkRecordId: "all",
};

export function eventStoryTimeUnknown(event: Pick<TimelineListFilterEvent, "structuredTime" | "timeLabel">): boolean {
  return !event.structuredTime && !event.timeLabel.trim();
}

export function eventHasStoryTime(event: Pick<TimelineListFilterEvent, "structuredTime" | "timeLabel">): boolean {
  return Boolean(event.structuredTime || event.timeLabel.trim());
}

export function passesTimelineListFilters(event: TimelineListFilterEvent, filters: TimelineListFilters): boolean {
  if (filters.planned === "planned" && !event.planned) return false;
  if (filters.planned === "established" && event.planned) return false;
  if (filters.time === "unknown" && !eventStoryTimeUnknown(event)) return false;
  if (filters.time === "dated" && !eventHasStoryTime(event)) return false;
  if (filters.eraId !== "all" && event.structEraId !== filters.eraId) return false;
  if (filters.linkRecordId !== "all" && !event.linkFilterRecordIds.includes(filters.linkRecordId)) return false;
  return true;
}

export function filterTimelineListEvents<T extends TimelineListFilterEvent>(
  events: readonly T[],
  filters: TimelineListFilters,
): T[] {
  return events.filter((event) => passesTimelineListFilters(event, filters));
}

export function timelineListFiltersActive(filters: TimelineListFilters): boolean {
  return (
    filters.planned !== DEFAULT_TIMELINE_LIST_FILTERS.planned ||
    filters.time !== DEFAULT_TIMELINE_LIST_FILTERS.time ||
    filters.eraId !== DEFAULT_TIMELINE_LIST_FILTERS.eraId ||
    filters.linkRecordId !== DEFAULT_TIMELINE_LIST_FILTERS.linkRecordId
  );
}

/** Keep the selected event only while it remains in the filtered list. */
export function timelineListSelectionId(
  selectedId: string | null | undefined,
  filteredIds: readonly string[],
): string | null {
  if (selectedId && filteredIds.includes(selectedId)) return selectedId;
  return null;
}