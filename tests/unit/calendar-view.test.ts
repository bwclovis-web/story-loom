import { describe, expect, it } from "vitest";
import { emptyCalendarDefs, type CalendarDefs } from "@/world/calendarDate";
import {
  buildCalendarMonthGrid,
  buildCalendarYearView,
  calendarBrowseEventHref,
  calendarBrowseHref,
  eventsOnCalendarDay,
  eventsOnCalendarSlot,
  neighborCalendarSlot,
  neighborCalendarYear,
  parseCalendarBrowseQuery,
  type CalendarBrowseStoryEvent,
} from "@/world/calendarView";

const months = [
  { position: 1, name: "Frost", daysInMonth: 30 },
  { position: 2, name: "Bloom", daysInMonth: 30 },
];

function defs(partial: Partial<CalendarDefs> = {}): CalendarDefs {
  return {
    ...emptyCalendarDefs(),
    months,
    eras: [{ id: "era_av", position: 1, name: "After Vale", shortLabel: "AV", yearOffset: 1000, countsDown: false }],
    ...partial,
  };
}

describe("calendarView", () => {
  it("builds a year view from calendarYearSlots without inventing months", () => {
    const calendar = defs({
      intercalaries: [{ position: 1, name: "Midwinter", days: 2, afterMonthPosition: 1, leapMode: "always" }],
      festivals: [
        {
          position: 1,
          name: "Lantern",
          startMonthPosition: 1,
          startDay: 2,
          endMonthPosition: 1,
          endDay: 4,
        },
      ],
    });
    const selection = parseCalendarBrowseQuery({ year: "5", era: "era_av" }, calendar);
    expect(selection).not.toBeNull();
    const year = buildCalendarYearView(selection!, calendar);
    expect(year?.slots.map((slot) => slot.name)).toEqual(["Frost", "Midwinter", "Bloom"]);
    expect(year?.slots[0]?.festivals).toEqual(["Lantern"]);
    expect(year?.dayCount).toBe(62);
    expect(year?.leap).toBe(false);
  });

  it("omits leap-only intercalary days in a non-leap year", () => {
    const calendar = defs({
      eras: [],
      leap: { everyYears: 4, skipYears: null, includeYears: null, offset: 0 },
      intercalaries: [{ position: 1, name: "Leapfeast", days: 1, afterMonthPosition: 2, leapMode: "leap_only" }],
    });
    const ordinary = parseCalendarBrowseQuery({ year: "1" }, calendar);
    const leap = parseCalendarBrowseQuery({ year: "4" }, calendar);
    expect(buildCalendarYearView(ordinary!, calendar)?.slots.map((slot) => slot.name)).toEqual(["Frost", "Bloom"]);
    expect(buildCalendarYearView(leap!, calendar)?.slots.map((slot) => slot.name)).toEqual(["Frost", "Bloom", "Leapfeast"]);
    expect(buildCalendarYearView(leap!, calendar)?.leap).toBe(true);
  });

  it("builds a month grid with weekdays and festival labels", () => {
    const calendar = defs({
      weekdays: [
        { position: 1, name: "Oneday" },
        { position: 2, name: "Twoday" },
        { position: 3, name: "Threeday" },
      ],
      festivals: [
        {
          position: 1,
          name: "Lantern",
          startMonthPosition: 1,
          startDay: 1,
          endMonthPosition: 1,
          endDay: 1,
        },
      ],
    });
    const selection = parseCalendarBrowseQuery(
      { view: "month", year: "1", era: "era_av", slot: "month:1" },
      calendar,
    );
    const grid = buildCalendarMonthGrid(selection!, calendar);
    expect(grid?.name).toBe("Frost");
    expect(grid?.days).toHaveLength(30);
    expect(grid?.days[0]).toMatchObject({ day: 1, weekday: "Oneday", festivals: ["Lantern"] });
    expect(grid?.weekdayHeaders).toEqual(["Oneday", "Twoday", "Threeday"]);
    expect(grid?.leadingBlanks).toBe(0);
    expect(grid?.columnCount).toBe(3);
  });

  it("lists month days without inventing a seven-day week when no weekdays are named", () => {
    const calendar = defs();
    const selection = parseCalendarBrowseQuery(
      { view: "month", year: "1", era: "era_av", slot: "month:1" },
      calendar,
    );
    const grid = buildCalendarMonthGrid(selection!, calendar);
    expect(grid?.days).toHaveLength(30);
    expect(grid?.days.every((day) => day.weekday == null)).toBe(true);
    expect(grid?.weekdayHeaders).toEqual([]);
    expect(grid?.leadingBlanks).toBe(0);
    expect(grid?.columnCount).toBe(0);
  });

  it("aligns the month grid to weekStartOffset from the saved calendar", () => {
    const calendar = defs({
      eras: [],
      weekdays: [
        { position: 1, name: "Oneday" },
        { position: 2, name: "Twoday" },
        { position: 3, name: "Threeday" },
      ],
      weekStartOffset: 1,
    });
    const selection = parseCalendarBrowseQuery({ view: "month", year: "1", slot: "month:1" }, calendar);
    const grid = buildCalendarMonthGrid(selection!, calendar);
    expect(grid?.days[0]).toMatchObject({ day: 1, weekday: "Twoday" });
    expect(grid?.weekdayHeaders).toEqual(["Oneday", "Twoday", "Threeday"]);
    expect(grid?.leadingBlanks).toBe(1);
    expect(grid?.columnCount).toBe(3);
  });

  it("keeps countdown-era years on the selected era and does not infer a date from text", () => {
    const calendar = defs({
      eras: [
        { id: "era_bf", position: 1, name: "Before Founding", shortLabel: "BF", yearOffset: 0, countsDown: true },
        { id: "era_af", position: 2, name: "After Founding", shortLabel: "AF", yearOffset: 1, countsDown: false },
      ],
    });
    const selection = parseCalendarBrowseQuery({ view: "month", era: "era_bf", year: "2", slot: "month:1" }, calendar);
    expect(selection?.absYear).toBe(-1);
    const grid = buildCalendarMonthGrid(selection!, calendar);
    expect(grid?.days[0]?.day).toBe(1);
    expect(parseCalendarBrowseQuery({ year: "late spring" }, calendar)?.year).toBe(1);
  });

  it("moves between slots and years without wrapping past year 1", () => {
    const calendar = defs({
      intercalaries: [{ position: 1, name: "Midwinter", days: 2, afterMonthPosition: 1, leapMode: "always" }],
    });
    const selection = parseCalendarBrowseQuery({ view: "month", year: "1", slot: "month:1" }, calendar)!;
    expect(neighborCalendarSlot(selection, calendar, 1)).toEqual({ slotKind: "intercalary", slotPosition: 1 });
    expect(neighborCalendarYear(selection, -1)).toBeNull();
    expect(neighborCalendarYear(selection, 1)).toBe(2);
    expect(calendarBrowseHref("prj_invented", { ...selection, view: "year" })).toContain("view=year");
  });

  it("returns no view when the calendar has no months", () => {
    expect(parseCalendarBrowseQuery({}, emptyCalendarDefs())).toBeNull();
  });

  it("lists only complete structured dates on the matching day or slot", () => {
    const calendar = defs({
      intercalaries: [{ position: 1, name: "Midwinter", days: 2, afterMonthPosition: 1, leapMode: "always" }],
    });
    const selection = parseCalendarBrowseQuery(
      { view: "month", year: "5", era: "era_av", slot: "month:1" },
      calendar,
    )!;
    const events: CalendarBrowseStoryEvent[] = [
      {
        id: "dated",
        title: "Harbor oath",
        planned: false,
        structEraId: "era_av",
        structYear: 5,
        structMonthPosition: 1,
        structIntercalaryPosition: null,
        structDay: 3,
      },
      {
        id: "other-day",
        title: "Later tide",
        planned: true,
        structEraId: "era_av",
        structYear: 5,
        structMonthPosition: 1,
        structIntercalaryPosition: null,
        structDay: 4,
      },
      {
        id: "incomplete",
        title: "Unknown day",
        planned: false,
        structEraId: "era_av",
        structYear: 5,
        structMonthPosition: 1,
        structIntercalaryPosition: null,
        structDay: null,
      },
      {
        id: "text-only",
        title: "Late spring",
        planned: false,
        structEraId: null,
        structYear: null,
        structMonthPosition: null,
        structIntercalaryPosition: null,
        structDay: null,
      },
      {
        id: "intercalary",
        title: "Midwinter watch",
        planned: false,
        structEraId: "era_av",
        structYear: 5,
        structMonthPosition: null,
        structIntercalaryPosition: 1,
        structDay: 1,
      },
    ];
    expect(eventsOnCalendarDay(events, selection, 3, calendar).map((event) => event.id)).toEqual(["dated"]);
    expect(eventsOnCalendarDay(events, selection, 4, calendar).map((event) => event.id)).toEqual(["other-day"]);
    expect(eventsOnCalendarSlot(events, selection, { kind: "month", position: 1 }, calendar).map((event) => event.id)).toEqual([
      "dated",
      "other-day",
    ]);
    expect(
      eventsOnCalendarSlot(events, selection, { kind: "intercalary", position: 1 }, calendar).map((event) => event.id),
    ).toEqual(["intercalary"]);
    expect(calendarBrowseEventHref("prj_invented", "dated")).toBe(
      "/projects/prj_invented/world/events?event=dated",
    );
  });
});
