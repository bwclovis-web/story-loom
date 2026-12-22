/** Read-only calendar month and year views. Does not write dates or infer them from text. */

import {
  absoluteYear,
  calendarYearSlots,
  daysInAbsoluteYear,
  festivalsForStructuredDate,
  isCalendarLeapYear,
  weekdayForStructuredDate,
  structuredDateFromRow,
  structuredDateIsComplete,
  type CalendarDefs,
  type StructuredDateParts,
  type YearSlot,
} from "./calendarDate";

export type CalendarBrowseView = "year" | "month";
export type CalendarSlotKind = "month" | "intercalary";

export interface CalendarBrowseQuery {
  view?: string;
  era?: string;
  year?: string;
  slot?: string;
}

export interface CalendarBrowseSelection {
  view: CalendarBrowseView;
  eraId: string | null;
  year: number;
  absYear: number;
  slotKind: CalendarSlotKind;
  slotPosition: number;
}

export interface CalendarDayCell {
  day: number;
  weekday: string | null;
  festivals: string[];
}

export interface CalendarMonthGrid {
  kind: CalendarSlotKind;
  position: number;
  name: string;
  days: CalendarDayCell[];
  weekdayHeaders: string[];
  leadingBlanks: number;
  /** Named weekday count. 0 means list the days in order; do not invent a week. */
  columnCount: number;
}

export interface CalendarYearSlotView {
  kind: CalendarSlotKind;
  position: number;
  name: string;
  days: number;
  festivals: string[];
  slotKey: string;
}

export interface CalendarYearView {
  absYear: number;
  leap: boolean;
  dayCount: number;
  slots: CalendarYearSlotView[];
}

const MIN_YEAR = 1;
const MAX_YEAR = 999_999;

export function calendarSlotKey(kind: CalendarSlotKind, position: number): string {
  return `${kind}:${position}`;
}

export function defaultCalendarEraId(defs: CalendarDefs): string | null {
  const eras = [...defs.eras].sort((a, b) => a.position - b.position);
  return eras[0]?.id ?? null;
}

export function calendarEraYear(
  eraId: string | null,
  year: number,
  defs: CalendarDefs,
): number | null {
  return absoluteYear(
    { eraId, year, monthPosition: defs.months[0]?.position ?? 1, intercalaryPosition: null, day: 1 },
    defs.eras,
  );
}

function parseYear(raw: string | undefined): number {
  const value = Number.parseInt(raw ?? "", 10);
  if (!Number.isInteger(value) || value < MIN_YEAR || value > MAX_YEAR) return MIN_YEAR;
  return value;
}

function slotIdentity(slot: YearSlot): { kind: CalendarSlotKind; position: number; name: string; days: number } {
  if (slot.kind === "month") {
    return { kind: "month", position: slot.month.position, name: slot.month.name, days: slot.month.daysInMonth };
  }
  return { kind: "intercalary", position: slot.period.position, name: slot.period.name, days: slot.period.days };
}

function partsFor(
  selection: Pick<CalendarBrowseSelection, "eraId" | "year">,
  kind: CalendarSlotKind,
  position: number,
  day: number,
): StructuredDateParts {
  return {
    eraId: selection.eraId,
    year: selection.year,
    monthPosition: kind === "month" ? position : null,
    intercalaryPosition: kind === "intercalary" ? position : null,
    day,
  };
}

function orderedWeekdays(defs: CalendarDefs): string[] {
  return [...defs.weekdays].sort((a, b) => a.position - b.position).map((day) => day.name);
}

function festivalsInSlot(
  selection: Pick<CalendarBrowseSelection, "eraId" | "year">,
  kind: CalendarSlotKind,
  position: number,
  days: number,
  defs: CalendarDefs,
): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  for (let day = 1; day <= days; day += 1) {
    for (const name of festivalsForStructuredDate(partsFor(selection, kind, position, day), defs)) {
      if (seen.has(name)) continue;
      seen.add(name);
      names.push(name);
    }
  }
  return names;
}

export function parseCalendarBrowseQuery(
  query: CalendarBrowseQuery,
  defs: CalendarDefs,
): CalendarBrowseSelection | null {
  if (!defs.months.length) return null;
  const requestedEra = query.era?.trim() || "";
  const eraId =
    requestedEra && defs.eras.some((era) => era.id === requestedEra) ? requestedEra : defaultCalendarEraId(defs);
  const year = parseYear(query.year);
  const absYear = calendarEraYear(eraId, year, defs);
  if (absYear == null) return null;
  const slots = calendarYearSlots(absYear, defs);
  const first = slots[0];
  if (!first) return null;
  const fallback = slotIdentity(first);
  let slotKind = fallback.kind;
  let slotPosition = fallback.position;
  const requestedSlot = query.slot?.trim() || "";
  if (requestedSlot) {
    const [kindRaw, positionRaw] = requestedSlot.split(":");
    const position = Number.parseInt(positionRaw ?? "", 10);
    const match = slots.find((slot) => {
      const identity = slotIdentity(slot);
      return identity.kind === kindRaw && identity.position === position;
    });
    if (match) {
      const identity = slotIdentity(match);
      slotKind = identity.kind;
      slotPosition = identity.position;
    }
  }
  return {
    view: query.view === "month" ? "month" : "year",
    eraId,
    year,
    absYear,
    slotKind,
    slotPosition,
  };
}

export function buildCalendarYearView(
  selection: CalendarBrowseSelection,
  defs: CalendarDefs,
): CalendarYearView | null {
  const slots = calendarYearSlots(selection.absYear, defs);
  if (!slots.length) return null;
  return {
    absYear: selection.absYear,
    leap: isCalendarLeapYear(selection.absYear, defs.leap),
    dayCount: daysInAbsoluteYear(selection.absYear, defs),
    slots: slots.map((slot) => {
      const identity = slotIdentity(slot);
      return {
        kind: identity.kind,
        position: identity.position,
        name: identity.name,
        days: identity.days,
        festivals: festivalsInSlot(selection, identity.kind, identity.position, identity.days, defs),
        slotKey: calendarSlotKey(identity.kind, identity.position),
      };
    }),
  };
}

export function buildCalendarMonthGrid(
  selection: CalendarBrowseSelection,
  defs: CalendarDefs,
): CalendarMonthGrid | null {
  const slots = calendarYearSlots(selection.absYear, defs);
  const slot = slots.find((item) => {
    const identity = slotIdentity(item);
    return identity.kind === selection.slotKind && identity.position === selection.slotPosition;
  });
  if (!slot) return null;
  const identity = slotIdentity(slot);
  const weekdayHeaders = orderedWeekdays(defs);
  const days: CalendarDayCell[] = [];
  for (let day = 1; day <= identity.days; day += 1) {
    const parts = partsFor(selection, identity.kind, identity.position, day);
    days.push({
      day,
      weekday: weekdayForStructuredDate(parts, defs),
      festivals: festivalsForStructuredDate(parts, defs),
    });
  }
  let leadingBlanks = 0;
  if (weekdayHeaders.length && days[0]?.weekday) {
    const index = weekdayHeaders.indexOf(days[0].weekday);
    leadingBlanks = index >= 0 ? index : 0;
  }
  return {
    kind: identity.kind,
    position: identity.position,
    name: identity.name,
    days,
    weekdayHeaders,
    leadingBlanks,
    columnCount: weekdayHeaders.length,
  };
}

export function neighborCalendarSlot(
  selection: CalendarBrowseSelection,
  defs: CalendarDefs,
  direction: -1 | 1,
): { slotKind: CalendarSlotKind; slotPosition: number } | null {
  const slots = calendarYearSlots(selection.absYear, defs).map(slotIdentity);
  const index = slots.findIndex(
    (slot) => slot.kind === selection.slotKind && slot.position === selection.slotPosition,
  );
  if (index < 0) return null;
  const next = slots[index + direction];
  return next ? { slotKind: next.kind, slotPosition: next.position } : null;
}

export function neighborCalendarYear(selection: CalendarBrowseSelection, direction: -1 | 1): number | null {
  const year = selection.year + direction;
  if (year < MIN_YEAR || year > MAX_YEAR) return null;
  return year;
}

export function calendarBrowseHref(
  projectId: string,
  selection: Pick<CalendarBrowseSelection, "view" | "eraId" | "year" | "slotKind" | "slotPosition">,
): string {
  const params = new URLSearchParams();
  params.set("view", selection.view);
  if (selection.eraId) params.set("era", selection.eraId);
  params.set("year", String(selection.year));
  if (selection.view === "month") params.set("slot", calendarSlotKey(selection.slotKind, selection.slotPosition));
  return `/projects/${encodeURIComponent(projectId)}/world/calendar?${params.toString()}`;
}

export function calendarEraLabel(eraId: string | null, defs: CalendarDefs): string {
  if (!eraId) return "";
  const era = defs.eras.find((item) => item.id === eraId);
  if (!era) return "";
  return era.shortLabel.trim() || era.name.trim();
}

/** Existing story-event dates used for calendar browse. Incomplete dates stay off the view. */
export interface CalendarBrowseStoryEvent {
  id: string;
  title: string;
  planned: boolean;
  structEraId: string | null;
  structYear: number | null;
  structMonthPosition: number | null;
  structIntercalaryPosition: number | null;
  structDay: number | null;
}

export function calendarBrowseEventHref(projectId: string, eventId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/world/events?event=${encodeURIComponent(eventId)}`;
}

function eventFallsOnVisibleCalendar(
  event: CalendarBrowseStoryEvent,
  selection: Pick<CalendarBrowseSelection, "absYear" | "slotKind" | "slotPosition">,
  defs: CalendarDefs,
  day: number | null,
): boolean {
  const parts = structuredDateFromRow(event);
  if (!structuredDateIsComplete(parts, defs)) return false;
  const absYear = absoluteYear(parts, defs.eras);
  if (absYear == null || absYear !== selection.absYear) return false;
  if (selection.slotKind === "month") {
    if (parts.monthPosition !== selection.slotPosition || parts.intercalaryPosition != null) return false;
  } else if (parts.intercalaryPosition !== selection.slotPosition || parts.monthPosition != null) {
    return false;
  }
  if (day != null && parts.day !== day) return false;
  return true;
}

export function eventsOnCalendarDay(
  events: readonly CalendarBrowseStoryEvent[],
  selection: Pick<CalendarBrowseSelection, "absYear" | "slotKind" | "slotPosition">,
  day: number,
  defs: CalendarDefs,
): CalendarBrowseStoryEvent[] {
  return events.filter((event) => eventFallsOnVisibleCalendar(event, selection, defs, day));
}

export function eventsOnCalendarSlot(
  events: readonly CalendarBrowseStoryEvent[],
  selection: Pick<CalendarBrowseSelection, "absYear">,
  slot: { kind: CalendarSlotKind; position: number },
  defs: CalendarDefs,
): CalendarBrowseStoryEvent[] {
  return events.filter((event) =>
    eventFallsOnVisibleCalendar(
      event,
      { absYear: selection.absYear, slotKind: slot.kind, slotPosition: slot.position },
      defs,
      null,
    ),
  );
}
