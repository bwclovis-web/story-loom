import { describe, expect, it } from "vitest";
import {
  DEFAULT_TIMELINE_LIST_FILTERS,
  eventStoryTimeUnknown,
  filterTimelineListEvents,
  passesTimelineListFilters,
  timelineListSelectionId,
} from "@/world/timelineEventFilters";

const base = {
  id: "e1",
  planned: false,
  structuredTime: null as string | null,
  timeLabel: "",
  structEraId: null as string | null,
  linkFilterRecordIds: [] as string[],
  dateWarnings: [],
};

describe("timeline list filters", () => {
  it("treats unknown time as missing structured and free-text time", () => {
    expect(eventStoryTimeUnknown({ structuredTime: null, timeLabel: "" })).toBe(true);
    expect(eventStoryTimeUnknown({ structuredTime: null, timeLabel: "late spring" })).toBe(false);
    expect(eventStoryTimeUnknown({ structuredTime: "Year 1", timeLabel: "" })).toBe(false);
  });

  it("filters planned, time, era, and linked records", () => {
    const events = [
      { ...base, id: "planned", planned: true },
      { ...base, id: "unknown", timeLabel: "" },
      { ...base, id: "era-a", structEraId: "era-a", structuredTime: "1 AF" },
      { ...base, id: "mara", linkFilterRecordIds: ["mara"] },
    ];
    expect(filterTimelineListEvents(events, { ...DEFAULT_TIMELINE_LIST_FILTERS, planned: "planned" }).map((e) => e.id)).toEqual([
      "planned",
    ]);
    expect(filterTimelineListEvents(events, { ...DEFAULT_TIMELINE_LIST_FILTERS, time: "unknown" }).map((e) => e.id)).toEqual([
      "planned",
      "unknown",
      "mara",
    ]);
    expect(
      filterTimelineListEvents(events, { ...DEFAULT_TIMELINE_LIST_FILTERS, eraId: "era-a" }).map((e) => e.id),
    ).toEqual(["era-a"]);
    expect(
      filterTimelineListEvents(events, { ...DEFAULT_TIMELINE_LIST_FILTERS, linkRecordId: "mara" }).map((e) => e.id),
    ).toEqual(["mara"]);
    expect(passesTimelineListFilters({ ...base, planned: true }, { ...DEFAULT_TIMELINE_LIST_FILTERS, planned: "established" })).toBe(
      false,
    );
  });

  it("clears a selected event that the list filters hide", () => {
    expect(timelineListSelectionId("planned", ["unknown", "mara"])).toBeNull();
    expect(timelineListSelectionId("mara", ["unknown", "mara"])).toBe("mara");
    expect(timelineListSelectionId("mara", [])).toBeNull();
    expect(timelineListSelectionId(null, ["mara"])).toBeNull();
  });
});