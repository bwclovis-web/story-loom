import { newId, type IdPrefix } from "@/domain/ids";
import { errorIssue } from "@/domain/issues";
import { sha256, stableStringify } from "@/domain/json";
import {
  dateSortKey,
  emptyCalendarDefs,
  structuredDateFromRow,
  structuredDateIsComplete,
  structuredDateIsEmpty,
  type CalendarDefs,
  type IntercalaryLeapMode,
} from "@/world/calendarDate";
import type { Db, DbOrTx } from "../db";
import { writeAudit } from "./auditService";
import { MutationRejectedError, NotFoundError } from "./errors";

const UI_ACTOR = "author";
const TITLE_MAX = 120;
const NAME_MAX = 80;
const SHORT_MAX = 20;
const MAX_MONTHS = 24;
const MAX_ERAS = 32;
const MAX_WEEKDAYS = 31;
const MAX_INTERCALARIES = 24;
const MAX_FESTIVALS = 32;

export interface WorldCalendarMonthView {
  id: string;
  position: number;
  name: string;
  daysInMonth: number;
}

export interface WorldCalendarEraView {
  id: string;
  position: number;
  name: string;
  shortLabel: string;
  yearOffset: number;
  countsDown: boolean;
}

export interface WorldCalendarWeekdayView {
  id: string;
  position: number;
  name: string;
}

export interface WorldCalendarIntercalaryView {
  id: string;
  position: number;
  name: string;
  days: number;
  afterMonthPosition: number;
  leapMode: IntercalaryLeapMode;
}

export interface WorldCalendarFestivalView {
  id: string;
  position: number;
  name: string;
  startMonthPosition: number;
  startDay: number;
  endMonthPosition: number;
  endDay: number;
}

export interface WorldCalendarView {
  id: string;
  projectId: string;
  title: string;
  revision: number;
  leapEveryYears: number | null;
  leapSkipYears: number | null;
  leapIncludeYears: number | null;
  leapOffset: number;
  weekStartOffset: number;
  months: WorldCalendarMonthView[];
  eras: WorldCalendarEraView[];
  weekdays: WorldCalendarWeekdayView[];
  intercalaries: WorldCalendarIntercalaryView[];
  festivals: WorldCalendarFestivalView[];
}

export interface SaveWorldCalendarInput {
  title: string;
  expectedRevision: number;
  leapEveryYears?: number | null;
  leapSkipYears?: number | null;
  leapIncludeYears?: number | null;
  leapOffset?: number;
  weekStartOffset?: number;
  months: { id?: string; position: number; name: string; daysInMonth: number }[];
  eras: {
    id?: string;
    position: number;
    name: string;
    shortLabel?: string;
    yearOffset?: number;
    countsDown?: boolean;
  }[];
  weekdays?: { position: number; name: string }[];
  intercalaries?: {
    id?: string;
    position: number;
    name: string;
    days: number;
    afterMonthPosition: number;
    leapMode?: IntercalaryLeapMode;
  }[];
  festivals?: {
    position: number;
    name: string;
    startMonthPosition: number;
    startDay: number;
    endMonthPosition: number;
    endDay: number;
  }[];
  /** Required when the save would clear structured dates the new calendar cannot represent. */
  confirmClearInvalidDates?: boolean;
  /** Token from `previewWorldCalendarSave`. When present, a stale preview is refused. */
  previewToken?: string;
}

export interface WorldCalendarSaveDateImpact {
  eventId: string;
  title: string;
}

export interface WorldCalendarSavePreview {
  expectedRevision: number;
  previewToken: string;
  keptCount: number;
  invalidDates: WorldCalendarSaveDateImpact[];
}

function rejected(message: string): MutationRejectedError {
  return new MutationRejectedError([errorIssue("INVALID_CHANGE", message)]);
}

function stale(): MutationRejectedError {
  return new MutationRejectedError([
    errorIssue("STALE_REVISION", "The calendar was saved again after you started. The change was not applied."),
  ]);
}

function cleanTitle(title: string): string {
  const value = title.trim();
  if (value.length > TITLE_MAX) throw rejected("Calendar title is too long.");
  return value;
}

function cleanName(name: string, label = "name"): string {
  const value = name.trim();
  if (!value || value.length > NAME_MAX) throw rejected(`Each ${label} needs a name up to 80 characters.`);
  return value;
}

function cleanShort(short: string | undefined): string {
  const value = (short ?? "").trim();
  if (value.length > SHORT_MAX) throw rejected("Era abbreviations can be up to 20 characters.");
  return value;
}

function parseDays(days: number, label = "month"): number {
  if (!Number.isInteger(days) || days < 1 || days > 100) throw rejected(`Each ${label} must have between 1 and 100 days.`);
  return days;
}

function parseIntercalaryDays(days: number): number {
  if (!Number.isInteger(days) || days < 1 || days > 30) {
    throw rejected("Each intercalary period must have between 1 and 30 days.");
  }
  return days;
}

function parseYearOffset(offset: number | undefined): number {
  const value = offset ?? 0;
  if (!Number.isInteger(value) || value < -1_000_000 || value > 1_000_000) {
    throw rejected("Era year offset must be a whole number.");
  }
  return value;
}

function parseOptionalPositive(value: number | null | undefined, label: string): number | null {
  if (value == null || value === 0) return null;
  if (!Number.isInteger(value) || value < 1 || value > 10_000) {
    throw rejected(`${label} must be a whole number from 1 to 10000, or empty.`);
  }
  return value;
}

function parseLeapOffset(value: number | undefined): number {
  const offset = value ?? 0;
  if (!Number.isInteger(offset) || offset < -1_000_000 || offset > 1_000_000) {
    throw rejected("Leap year offset must be a whole number.");
  }
  return offset;
}

function parseWeekStartOffset(value: number | undefined, weekdayCount: number): number {
  const offset = value ?? 0;
  if (!Number.isInteger(offset) || offset < 0) throw rejected("Week start must be a whole number.");
  if (weekdayCount === 0) return 0;
  if (offset >= weekdayCount) throw rejected("Week start must be within the weekday list.");
  return offset;
}

function parseLeapMode(mode: string | undefined): IntercalaryLeapMode {
  const value = (mode ?? "always").trim();
  if (value === "always" || value === "leap_only" || value === "non_leap_only") return value;
  throw rejected("Choose always, leap years only, or non-leap years only for intercalary days.");
}

function normalizeMonths(
  input: SaveWorldCalendarInput["months"],
): { id?: string; position: number; name: string; daysInMonth: number }[] {
  if (!input.length) throw rejected("Add at least one month.");
  if (input.length > MAX_MONTHS) throw rejected(`A calendar can have up to ${MAX_MONTHS} months.`);
  const positions = new Set<number>();
  return input
    .map((row) => {
      if (!Number.isInteger(row.position) || row.position < 1 || row.position > MAX_MONTHS) {
        throw rejected("Month positions must be whole numbers starting at 1.");
      }
      if (positions.has(row.position)) throw rejected("Each month needs a unique position.");
      positions.add(row.position);
      const id = (row.id ?? "").trim();
      return {
        ...(id ? { id } : {}),
        position: row.position,
        name: cleanName(row.name, "month"),
        daysInMonth: parseDays(row.daysInMonth),
      };
    })
    .sort((a, b) => a.position - b.position);
}

function normalizeEras(input: SaveWorldCalendarInput["eras"]): {
  id?: string;
  position: number;
  name: string;
  shortLabel: string;
  yearOffset: number;
  countsDown: boolean;
}[] {
  if (input.length > MAX_ERAS) throw rejected(`A calendar can have up to ${MAX_ERAS} eras.`);
  const positions = new Set<number>();
  return input
    .map((row) => {
      if (!Number.isInteger(row.position) || row.position < 1 || row.position > MAX_ERAS) {
        throw rejected("Era positions must be whole numbers starting at 1.");
      }
      if (positions.has(row.position)) throw rejected("Each era needs a unique position.");
      positions.add(row.position);
      const id = (row.id ?? "").trim();
      return {
        ...(id ? { id } : {}),
        position: row.position,
        name: cleanName(row.name, "era"),
        shortLabel: cleanShort(row.shortLabel),
        yearOffset: parseYearOffset(row.yearOffset),
        countsDown: Boolean(row.countsDown),
      };
    })
    .sort((a, b) => a.position - b.position);
}

function normalizeWeekdays(
  input: NonNullable<SaveWorldCalendarInput["weekdays"]>,
): { position: number; name: string }[] {
  if (input.length > MAX_WEEKDAYS) throw rejected(`A calendar can have up to ${MAX_WEEKDAYS} weekdays.`);
  const positions = new Set<number>();
  return input
    .map((row) => {
      if (!Number.isInteger(row.position) || row.position < 1 || row.position > MAX_WEEKDAYS) {
        throw rejected("Weekday positions must be whole numbers starting at 1.");
      }
      if (positions.has(row.position)) throw rejected("Each weekday needs a unique position.");
      positions.add(row.position);
      return { position: row.position, name: cleanName(row.name, "weekday") };
    })
    .sort((a, b) => a.position - b.position);
}

function normalizeIntercalaries(
  input: NonNullable<SaveWorldCalendarInput["intercalaries"]>,
  monthPositions: Set<number>,
): {
  id?: string;
  position: number;
  name: string;
  days: number;
  afterMonthPosition: number;
  leapMode: IntercalaryLeapMode;
}[] {
  if (input.length > MAX_INTERCALARIES) {
    throw rejected(`A calendar can have up to ${MAX_INTERCALARIES} intercalary periods.`);
  }
  const positions = new Set<number>();
  return input
    .map((row) => {
      if (!Number.isInteger(row.position) || row.position < 1 || row.position > MAX_INTERCALARIES) {
        throw rejected("Intercalary positions must be whole numbers starting at 1.");
      }
      if (positions.has(row.position)) throw rejected("Each intercalary period needs a unique position.");
      positions.add(row.position);
      if (!Number.isInteger(row.afterMonthPosition) || row.afterMonthPosition < 0) {
        throw rejected("Choose where each intercalary period sits in the year.");
      }
      if (row.afterMonthPosition > 0 && !monthPositions.has(row.afterMonthPosition)) {
        throw rejected("Intercalary periods must sit before the first month or after a defined month.");
      }
      const id = (row.id ?? "").trim();
      return {
        ...(id ? { id } : {}),
        position: row.position,
        name: cleanName(row.name, "intercalary period"),
        days: parseIntercalaryDays(row.days),
        afterMonthPosition: row.afterMonthPosition,
        leapMode: parseLeapMode(row.leapMode),
      };
    })
    .sort((a, b) => a.position - b.position);
}

function normalizeFestivals(
  input: NonNullable<SaveWorldCalendarInput["festivals"]>,
  months: { position: number; daysInMonth: number }[],
): {
  position: number;
  name: string;
  startMonthPosition: number;
  startDay: number;
  endMonthPosition: number;
  endDay: number;
}[] {
  if (input.length > MAX_FESTIVALS) throw rejected(`A calendar can have up to ${MAX_FESTIVALS} festival periods.`);
  const byPos = new Map(months.map((month) => [month.position, month]));
  const positions = new Set<number>();
  return input
    .map((row) => {
      if (!Number.isInteger(row.position) || row.position < 1 || row.position > MAX_FESTIVALS) {
        throw rejected("Festival positions must be whole numbers starting at 1.");
      }
      if (positions.has(row.position)) throw rejected("Each festival needs a unique position.");
      positions.add(row.position);
      const startMonth = byPos.get(row.startMonthPosition);
      const endMonth = byPos.get(row.endMonthPosition);
      if (!startMonth || !endMonth) throw rejected("Festival start and end must use months from the calendar.");
      if (!Number.isInteger(row.startDay) || row.startDay < 1 || row.startDay > startMonth.daysInMonth) {
        throw rejected(`Festival start day must be between 1 and ${startMonth.daysInMonth}.`);
      }
      if (!Number.isInteger(row.endDay) || row.endDay < 1 || row.endDay > endMonth.daysInMonth) {
        throw rejected(`Festival end day must be between 1 and ${endMonth.daysInMonth}.`);
      }
      return {
        position: row.position,
        name: cleanName(row.name, "festival"),
        startMonthPosition: row.startMonthPosition,
        startDay: row.startDay,
        endMonthPosition: row.endMonthPosition,
        endDay: row.endDay,
      };
    })
    .sort((a, b) => a.position - b.position);
}

function toView(calendar: {
  id: string;
  projectId: string;
  title: string;
  revision: number;
  leapEveryYears?: number | null;
  leapSkipYears?: number | null;
  leapIncludeYears?: number | null;
  leapOffset?: number;
  weekStartOffset?: number;
  months: { id: string; position: number; name: string; daysInMonth: number }[];
  eras: {
    id: string;
    position: number;
    name: string;
    shortLabel: string;
    yearOffset: number;
    countsDown?: boolean;
  }[];
  weekdays?: { id: string; position: number; name: string }[];
  intercalaries?: {
    id: string;
    position: number;
    name: string;
    days: number;
    afterMonthPosition: number;
    leapMode: string;
  }[];
  festivals?: {
    id: string;
    position: number;
    name: string;
    startMonthPosition: number;
    startDay: number;
    endMonthPosition: number;
    endDay: number;
  }[];
}): WorldCalendarView {
  return {
    id: calendar.id,
    projectId: calendar.projectId,
    title: calendar.title,
    revision: calendar.revision,
    leapEveryYears: calendar.leapEveryYears ?? null,
    leapSkipYears: calendar.leapSkipYears ?? null,
    leapIncludeYears: calendar.leapIncludeYears ?? null,
    leapOffset: calendar.leapOffset ?? 0,
    weekStartOffset: calendar.weekStartOffset ?? 0,
    months: calendar.months
      .map((row) => ({
        id: row.id,
        position: row.position,
        name: row.name,
        daysInMonth: row.daysInMonth,
      }))
      .sort((a, b) => a.position - b.position),
    eras: calendar.eras
      .map((row) => ({
        id: row.id,
        position: row.position,
        name: row.name,
        shortLabel: row.shortLabel,
        yearOffset: row.yearOffset,
        countsDown: Boolean(row.countsDown),
      }))
      .sort((a, b) => a.position - b.position),
    weekdays: (calendar.weekdays ?? [])
      .map((row) => ({ id: row.id, position: row.position, name: row.name }))
      .sort((a, b) => a.position - b.position),
    intercalaries: (calendar.intercalaries ?? [])
      .map((row) => ({
        id: row.id,
        position: row.position,
        name: row.name,
        days: row.days,
        afterMonthPosition: row.afterMonthPosition,
        leapMode: parseLeapMode(row.leapMode),
      }))
      .sort((a, b) => a.position - b.position),
    festivals: (calendar.festivals ?? [])
      .map((row) => ({
        id: row.id,
        position: row.position,
        name: row.name,
        startMonthPosition: row.startMonthPosition,
        startDay: row.startDay,
        endMonthPosition: row.endMonthPosition,
        endDay: row.endDay,
      }))
      .sort((a, b) => a.position - b.position),
  };
}

export async function loadWorldCalendar(db: DbOrTx, projectId: string): Promise<WorldCalendarView | null> {
  if (!("worldCalendar" in db)) return null;
  try {
    const row = await db.worldCalendar.findFirst({
      where: { projectId },
      include: {
        months: { orderBy: { position: "asc" } },
        eras: { orderBy: { position: "asc" } },
        weekdays: { orderBy: { position: "asc" } },
        intercalaries: { orderBy: { position: "asc" } },
        festivals: { orderBy: { position: "asc" } },
      },
    });
    return row ? toView(row) : null;
  } catch {
    try {
      const row = await db.worldCalendar.findFirst({
        where: { projectId },
        include: {
          months: { orderBy: { position: "asc" } },
          eras: { orderBy: { position: "asc" } },
        },
      });
      return row ? toView(row) : null;
    } catch {
      return null;
    }
  }
}

export function calendarDefs(calendar: WorldCalendarView | null): CalendarDefs {
  if (!calendar) return emptyCalendarDefs();
  return {
    months: calendar.months.map((month) => ({
      position: month.position,
      name: month.name,
      daysInMonth: month.daysInMonth,
    })),
    eras: calendar.eras.map((era) => ({
      id: era.id,
      position: era.position,
      name: era.name,
      shortLabel: era.shortLabel,
      yearOffset: era.yearOffset,
      countsDown: era.countsDown,
    })),
    weekdays: calendar.weekdays.map((day) => ({ position: day.position, name: day.name })),
    intercalaries: calendar.intercalaries.map((period) => ({
      position: period.position,
      name: period.name,
      days: period.days,
      afterMonthPosition: period.afterMonthPosition,
      leapMode: period.leapMode,
    })),
    festivals: calendar.festivals.map((festival) => ({
      position: festival.position,
      name: festival.name,
      startMonthPosition: festival.startMonthPosition,
      startDay: festival.startDay,
      endMonthPosition: festival.endMonthPosition,
      endDay: festival.endDay,
    })),
    leap: {
      everyYears: calendar.leapEveryYears,
      skipYears: calendar.leapSkipYears,
      includeYears: calendar.leapIncludeYears,
      offset: calendar.leapOffset,
    },
    weekStartOffset: calendar.weekStartOffset,
  };
}

interface NormalizedCalendarSave {
  title: string;
  months: { id?: string; position: number; name: string; daysInMonth: number }[];
  eras: {
    id?: string;
    position: number;
    name: string;
    shortLabel: string;
    yearOffset: number;
    countsDown: boolean;
  }[];
  weekdays: { position: number; name: string }[];
  intercalaries: {
    id?: string;
    position: number;
    name: string;
    days: number;
    afterMonthPosition: number;
    leapMode: IntercalaryLeapMode;
  }[];
  festivals: {
    position: number;
    name: string;
    startMonthPosition: number;
    startDay: number;
    endMonthPosition: number;
    endDay: number;
  }[];
  leapEveryYears: number | null;
  leapSkipYears: number | null;
  leapIncludeYears: number | null;
  leapOffset: number;
  weekStartOffset: number;
}

interface ResolvedEra {
  id: string;
  position: number;
  name: string;
  shortLabel: string;
  yearOffset: number;
  countsDown: boolean;
  keep: boolean;
}

interface ResolvedPositionedRow {
  id: string;
  position: number;
  previousPosition: number | null;
  keep: boolean;
}

interface StructuredDateRemap {
  eventId: string;
  monthPosition: number | null;
  intercalaryPosition: number | null;
}

function normalizeCalendarSave(input: SaveWorldCalendarInput): NormalizedCalendarSave {
  const title = cleanTitle(input.title);
  const months = normalizeMonths(input.months);
  const eras = normalizeEras(input.eras);
  const weekdays = normalizeWeekdays(input.weekdays ?? []);
  const monthPositions = new Set(months.map((month) => month.position));
  const intercalaries = normalizeIntercalaries(input.intercalaries ?? [], monthPositions);
  const festivals = normalizeFestivals(input.festivals ?? [], months);
  const leapEveryYears = parseOptionalPositive(input.leapEveryYears ?? null, "Leap every N years");
  const leapSkipYears = parseOptionalPositive(input.leapSkipYears ?? null, "Skip leap every M years");
  const leapIncludeYears = parseOptionalPositive(input.leapIncludeYears ?? null, "Restore leap every R years");
  if (leapSkipYears != null && leapEveryYears == null) {
    throw rejected("Set a leap interval before adding a skip rule.");
  }
  if (leapIncludeYears != null && leapSkipYears == null) {
    throw rejected("Set a skip rule before adding a restore rule.");
  }
  return {
    title,
    months,
    eras,
    weekdays,
    intercalaries,
    festivals,
    leapEveryYears,
    leapSkipYears,
    leapIncludeYears,
    leapOffset: parseLeapOffset(input.leapOffset),
    weekStartOffset: parseWeekStartOffset(input.weekStartOffset, weekdays.length),
  };
}

function resolveSavedEras(
  existing: { id: string; position: number; name: string }[],
  incoming: NormalizedCalendarSave["eras"],
): ResolvedEra[] {
  const unused = new Map(existing.map((era) => [era.id, era]));
  return incoming.map((era) => {
    if (era.id && unused.has(era.id)) {
      unused.delete(era.id);
      return { ...era, id: era.id, keep: true };
    }
    if (!era.id) {
      const match = existing.find(
        (row) => unused.has(row.id) && row.position === era.position && row.name === era.name,
      );
      if (match) {
        unused.delete(match.id);
        return { ...era, id: match.id, keep: true };
      }
    }
    return { ...era, id: newId("wcra"), keep: false };
  });
}

function resolveSavedPositionedRows(
  existing: { id: string; position: number; name: string }[],
  incoming: { id?: string; position: number; name: string }[],
  idPrefix: IdPrefix,
): ResolvedPositionedRow[] {
  const unused = new Map(existing.map((row) => [row.id, row]));
  const resolved: Array<ResolvedPositionedRow | null> = incoming.map(() => null);
  incoming.forEach((row, index) => {
    if (!row.id || !unused.has(row.id)) return;
    const match = unused.get(row.id)!;
    unused.delete(row.id);
    resolved[index] = { id: match.id, position: row.position, previousPosition: match.position, keep: true };
  });
  const unmatchedIdless = incoming
    .map((row, index) => ({ row, index }))
    .filter((item) => resolved[item.index] == null && !item.row.id);
  const incomingNameCounts = new Map<string, number>();
  for (const item of unmatchedIdless) {
    incomingNameCounts.set(item.row.name, (incomingNameCounts.get(item.row.name) ?? 0) + 1);
  }
  for (const item of unmatchedIdless) {
    const unusedSameName = [...unused.values()].filter((row) => row.name === item.row.name);
    if (unusedSameName.length !== 1 || (incomingNameCounts.get(item.row.name) ?? 0) !== 1) continue;
    const match = unusedSameName[0]!;
    unused.delete(match.id);
    resolved[item.index] = {
      id: match.id,
      position: item.row.position,
      previousPosition: match.position,
      keep: true,
    };
  }
  return incoming.map((row, index) => {
    return (
      resolved[index] ?? {
        id: newId(idPrefix),
        position: row.position,
        previousPosition: null,
        keep: false,
      }
    );
  });
}

function positionRemap(rows: ResolvedPositionedRow[]): Map<number, number> {
  const remap = new Map<number, number>();
  for (const row of rows) {
    if (row.previousPosition != null) remap.set(row.previousPosition, row.position);
  }
  return remap;
}

function defsFromNormalized(normalized: NormalizedCalendarSave, eras: ResolvedEra[]): CalendarDefs {
  return {
    months: normalized.months,
    eras: eras.map((era) => ({
      id: era.id,
      position: era.position,
      name: era.name,
      shortLabel: era.shortLabel,
      yearOffset: era.yearOffset,
      countsDown: era.countsDown,
    })),
    weekdays: normalized.weekdays,
    intercalaries: normalized.intercalaries,
    festivals: normalized.festivals,
    leap: {
      everyYears: normalized.leapEveryYears,
      skipYears: normalized.leapSkipYears,
      includeYears: normalized.leapIncludeYears,
      offset: normalized.leapOffset,
    },
    weekStartOffset: normalized.weekStartOffset,
  };
}

function previewTokenFor(
  projectId: string,
  expectedRevision: number,
  normalized: NormalizedCalendarSave,
  eras: ResolvedEra[],
  months: ResolvedPositionedRow[],
  intercalaries: ResolvedPositionedRow[],
  remaps: StructuredDateRemap[],
  invalidDates: WorldCalendarSaveDateImpact[],
  keptCount: number,
): string {
  return sha256(
    stableStringify({
      projectId,
      expectedRevision,
      title: normalized.title,
      months: months.map((month) => ({
        id: month.keep ? month.id : `new:${month.position}`,
        position: month.position,
        previousPosition: month.previousPosition,
      })),
      eras: eras.map((era) => ({
        id: era.keep ? era.id : `new:${era.position}`,
        position: era.position,
        name: era.name,
        shortLabel: era.shortLabel,
        yearOffset: era.yearOffset,
        countsDown: era.countsDown,
      })),
      weekdays: normalized.weekdays,
      intercalaries: intercalaries.map((period) => ({
        id: period.keep ? period.id : `new:${period.position}`,
        position: period.position,
        previousPosition: period.previousPosition,
      })),
      festivals: normalized.festivals,
      leapEveryYears: normalized.leapEveryYears,
      leapSkipYears: normalized.leapSkipYears,
      leapIncludeYears: normalized.leapIncludeYears,
      leapOffset: normalized.leapOffset,
      weekStartOffset: normalized.weekStartOffset,
      keptCount,
      remaps,
      invalidEventIds: invalidDates.map((row) => row.eventId),
    }),
  );
}

async function loadCalendarSaveContext(db: DbOrTx, projectId: string, expectedRevision: number) {
  const project = await db.project.findFirst({ where: { id: projectId, trashedAt: null }, select: { id: true } });
  if (!project) throw new NotFoundError(`Project ${projectId} not found`);
  const existing = await db.worldCalendar.findFirst({
    where: { projectId },
    select: {
      id: true,
      revision: true,
      eras: { select: { id: true, position: true, name: true }, orderBy: { position: "asc" } },
      months: { select: { id: true, position: true, name: true }, orderBy: { position: "asc" } },
      intercalaries: { select: { id: true, position: true, name: true }, orderBy: { position: "asc" } },
    },
  });
  if (existing) {
    if (existing.revision !== expectedRevision) throw stale();
  } else if (expectedRevision !== 0) {
    throw stale();
  }
  return existing;
}

async function classifyStructuredDates(
  db: DbOrTx,
  projectId: string,
  defs: CalendarDefs,
  monthRemap: Map<number, number>,
  intercalaryRemap: Map<number, number>,
): Promise<{
  keptCount: number;
  invalidDates: WorldCalendarSaveDateImpact[];
  remaps: StructuredDateRemap[];
}> {
  const events = await db.storyEvent.findMany({
    where: { projectId },
    select: {
      id: true,
      title: true,
      structEraId: true,
      structYear: true,
      structMonthPosition: true,
      structIntercalaryPosition: true,
      structDay: true,
    },
    orderBy: [{ title: "asc" }, { id: "asc" }],
  });
  const invalidDates: WorldCalendarSaveDateImpact[] = [];
  const remaps: StructuredDateRemap[] = [];
  let keptCount = 0;
  for (const event of events) {
    const parts = structuredDateFromRow(event);
    if (structuredDateIsEmpty(parts)) continue;
    let monthPosition = parts.monthPosition;
    let intercalaryPosition = parts.intercalaryPosition;
    if (monthPosition != null) {
      const mapped = monthRemap.get(monthPosition);
      if (mapped == null) {
        invalidDates.push({ eventId: event.id, title: event.title });
        continue;
      }
      monthPosition = mapped;
    }
    if (intercalaryPosition != null) {
      const mapped = intercalaryRemap.get(intercalaryPosition);
      if (mapped == null) {
        invalidDates.push({ eventId: event.id, title: event.title });
        continue;
      }
      intercalaryPosition = mapped;
    }
    const remapped = { ...parts, monthPosition, intercalaryPosition };
    if (structuredDateIsComplete(remapped, defs)) {
      keptCount += 1;
      if (monthPosition !== parts.monthPosition || intercalaryPosition !== parts.intercalaryPosition) {
        remaps.push({ eventId: event.id, monthPosition, intercalaryPosition });
      }
      continue;
    }
    invalidDates.push({ eventId: event.id, title: event.title });
  }
  return { keptCount, invalidDates, remaps };
}

async function buildCalendarSavePreview(
  db: DbOrTx,
  projectId: string,
  input: SaveWorldCalendarInput,
): Promise<{
  preview: WorldCalendarSavePreview;
  normalized: NormalizedCalendarSave;
  eras: ResolvedEra[];
  months: ResolvedPositionedRow[];
  intercalaries: ResolvedPositionedRow[];
  remaps: StructuredDateRemap[];
  existing: { id: string; revision: number } | null;
}> {
  const normalized = normalizeCalendarSave(input);
  const existing = await loadCalendarSaveContext(db, projectId, input.expectedRevision);
  const eras = resolveSavedEras(existing?.eras ?? [], normalized.eras);
  const months = resolveSavedPositionedRows(existing?.months ?? [], normalized.months, "wcmo");
  const intercalaries = resolveSavedPositionedRows(
    existing?.intercalaries ?? [],
    normalized.intercalaries,
    "wcin",
  );
  const classified = await classifyStructuredDates(
    db,
    projectId,
    defsFromNormalized(normalized, eras),
    positionRemap(months),
    positionRemap(intercalaries),
  );
  const preview: WorldCalendarSavePreview = {
    expectedRevision: input.expectedRevision,
    previewToken: previewTokenFor(
      projectId,
      input.expectedRevision,
      normalized,
      eras,
      months,
      intercalaries,
      classified.remaps,
      classified.invalidDates,
      classified.keptCount,
    ),
    keptCount: classified.keptCount,
    invalidDates: classified.invalidDates,
  };
  return { preview, normalized, eras, months, intercalaries, remaps: classified.remaps, existing };
}

/** Read-only preview of a calendar save. Writes nothing. */
export async function previewWorldCalendarSave(
  db: Db,
  projectId: string,
  input: SaveWorldCalendarInput,
): Promise<WorldCalendarSavePreview> {
  const { preview } = await buildCalendarSavePreview(db, projectId, input);
  return preview;
}

async function parkEraPositions(tx: DbOrTx, calendarId: string): Promise<void> {
  const existing = await tx.worldCalendarEra.findMany({
    where: { calendarId },
    select: { id: true },
    orderBy: { position: "asc" },
  });
  for (let index = 0; index < existing.length; index++) {
    await tx.worldCalendarEra.update({
      where: { id: existing[index]!.id },
      data: { position: 1000 + index + 1 },
    });
  }
}

async function parkMonthPositions(tx: DbOrTx, calendarId: string): Promise<void> {
  const existing = await tx.worldCalendarMonth.findMany({
    where: { calendarId },
    select: { id: true },
    orderBy: { position: "asc" },
  });
  for (let index = 0; index < existing.length; index++) {
    await tx.worldCalendarMonth.update({
      where: { id: existing[index]!.id },
      data: { position: 1000 + index + 1 },
    });
  }
}

async function parkIntercalaryPositions(tx: DbOrTx, calendarId: string): Promise<void> {
  const existing = await tx.worldCalendarIntercalary.findMany({
    where: { calendarId },
    select: { id: true },
    orderBy: { position: "asc" },
  });
  for (let index = 0; index < existing.length; index++) {
    await tx.worldCalendarIntercalary.update({
      where: { id: existing[index]!.id },
      data: { position: 1000 + index + 1 },
    });
  }
}

async function replacePositionedRows(
  tx: DbOrTx,
  calendarId: string,
  projectId: string,
  months: ResolvedPositionedRow[],
  normalizedMonths: NormalizedCalendarSave["months"],
  intercalaries: ResolvedPositionedRow[],
  normalizedIntercalaries: NormalizedCalendarSave["intercalaries"],
): Promise<void> {
  await parkMonthPositions(tx, calendarId);
  await parkIntercalaryPositions(tx, calendarId);
  const keptMonthIds = new Set(months.filter((row) => row.keep).map((row) => row.id));
  const currentMonths = await tx.worldCalendarMonth.findMany({ where: { calendarId }, select: { id: true } });
  for (const month of currentMonths) {
    if (!keptMonthIds.has(month.id)) await tx.worldCalendarMonth.delete({ where: { id: month.id } });
  }
  for (let index = 0; index < months.length; index++) {
    const resolved = months[index]!;
    const month = normalizedMonths[index]!;
    if (resolved.keep) {
      await tx.worldCalendarMonth.update({
        where: { id: resolved.id },
        data: { position: month.position, name: month.name, daysInMonth: month.daysInMonth },
      });
    } else {
      await tx.worldCalendarMonth.create({
        data: {
          id: resolved.id,
          calendarId,
          projectId,
          position: month.position,
          name: month.name,
          daysInMonth: month.daysInMonth,
        },
      });
    }
  }
  const keptIntercalaryIds = new Set(intercalaries.filter((row) => row.keep).map((row) => row.id));
  const currentIntercalaries = await tx.worldCalendarIntercalary.findMany({
    where: { calendarId },
    select: { id: true },
  });
  for (const period of currentIntercalaries) {
    if (!keptIntercalaryIds.has(period.id)) await tx.worldCalendarIntercalary.delete({ where: { id: period.id } });
  }
  for (let index = 0; index < intercalaries.length; index++) {
    const resolved = intercalaries[index]!;
    const period = normalizedIntercalaries[index]!;
    if (resolved.keep) {
      await tx.worldCalendarIntercalary.update({
        where: { id: resolved.id },
        data: {
          position: period.position,
          name: period.name,
          days: period.days,
          afterMonthPosition: period.afterMonthPosition,
          leapMode: period.leapMode,
        },
      });
    } else {
      await tx.worldCalendarIntercalary.create({
        data: {
          id: resolved.id,
          calendarId,
          projectId,
          position: period.position,
          name: period.name,
          days: period.days,
          afterMonthPosition: period.afterMonthPosition,
          leapMode: period.leapMode,
        },
      });
    }
  }
}

export async function saveWorldCalendar(db: Db, projectId: string, input: SaveWorldCalendarInput): Promise<WorldCalendarView> {
  return db.$transaction(async (tx) => {
    const { preview, normalized, eras, months: resolvedMonths, intercalaries: resolvedIntercalaries, remaps, existing } =
      await buildCalendarSavePreview(tx, projectId, input);
    if (input.previewToken && input.previewToken !== preview.previewToken) {
      throw rejected("Preview the calendar save again. The calendar or the structured dates changed.");
    }
    if (preview.invalidDates.length && input.confirmClearInvalidDates !== true) {
      throw rejected(
        `This calendar save would clear structured dates on ${preview.invalidDates.length} story event${
          preview.invalidDates.length === 1 ? "" : "s"
        }. Preview the save and confirm before those dates are cleared.`,
      );
    }
    const {
      title,
      months,
      weekdays,
      intercalaries,
      festivals,
      leapEveryYears,
      leapSkipYears,
      leapIncludeYears,
      leapOffset,
      weekStartOffset,
    } = normalized;
    const calendarId = existing
      ? existing.id
      : (
          await tx.worldCalendar.create({
            data: {
              id: newId("wcal"),
              projectId,
              title,
              revision: 0,
              leapEveryYears,
              leapSkipYears,
              leapIncludeYears,
              leapOffset,
              weekStartOffset,
            },
            select: { id: true },
          })
        ).id;
    if (preview.invalidDates.length) {
      await tx.storyEvent.updateMany({
        where: { projectId, id: { in: preview.invalidDates.map((row) => row.eventId) } },
        data: {
          structEraId: null,
          structYear: null,
          structMonthPosition: null,
          structIntercalaryPosition: null,
          structDay: null,
        },
      });
    }
    for (const remap of remaps) {
      await tx.storyEvent.update({
        where: { id: remap.eventId },
        data: {
          structMonthPosition: remap.monthPosition,
          structIntercalaryPosition: remap.intercalaryPosition,
        },
      });
    }
    if (existing) {
      await tx.worldCalendarWeekday.deleteMany({ where: { calendarId } });
      await tx.worldCalendarFestival.deleteMany({ where: { calendarId } });
      await replacePositionedRows(
        tx,
        calendarId,
        projectId,
        resolvedMonths,
        months,
        resolvedIntercalaries,
        intercalaries,
      );
      await parkEraPositions(tx, calendarId);
      const keptIds = new Set(eras.filter((era) => era.keep).map((era) => era.id));
      const currentEras = await tx.worldCalendarEra.findMany({ where: { calendarId }, select: { id: true } });
      for (const era of currentEras) {
        if (!keptIds.has(era.id)) await tx.worldCalendarEra.delete({ where: { id: era.id } });
      }
      for (const era of eras) {
        if (era.keep) {
          await tx.worldCalendarEra.update({
            where: { id: era.id },
            data: {
              position: era.position,
              name: era.name,
              shortLabel: era.shortLabel,
              yearOffset: era.yearOffset,
              countsDown: era.countsDown,
            },
          });
        } else {
          await tx.worldCalendarEra.create({
            data: {
              id: era.id,
              calendarId,
              projectId,
              position: era.position,
              name: era.name,
              shortLabel: era.shortLabel,
              yearOffset: era.yearOffset,
              countsDown: era.countsDown,
            },
          });
        }
      }
      await tx.worldCalendar.update({
        where: { id: calendarId },
        data: {
          title,
          leapEveryYears,
          leapSkipYears,
          leapIncludeYears,
          leapOffset,
          weekStartOffset,
          revision: { increment: 1 },
        },
      });
    } else {
      await tx.worldCalendar.update({
        where: { id: calendarId },
        data: { title, leapEveryYears, leapSkipYears, leapIncludeYears, leapOffset, weekStartOffset },
      });
      if (eras.length) {
        await tx.worldCalendarEra.createMany({
          data: eras.map((era) => ({
            id: era.id,
            calendarId,
            projectId,
            position: era.position,
            name: era.name,
            shortLabel: era.shortLabel,
            yearOffset: era.yearOffset,
            countsDown: era.countsDown,
          })),
        });
      }
      await tx.worldCalendarMonth.createMany({
        data: months.map((month, index) => ({
          id: resolvedMonths[index]!.id,
          calendarId,
          projectId,
          position: month.position,
          name: month.name,
          daysInMonth: month.daysInMonth,
        })),
      });
      if (intercalaries.length) {
        await tx.worldCalendarIntercalary.createMany({
          data: intercalaries.map((period, index) => ({
            id: resolvedIntercalaries[index]!.id,
            calendarId,
            projectId,
            position: period.position,
            name: period.name,
            days: period.days,
            afterMonthPosition: period.afterMonthPosition,
            leapMode: period.leapMode,
          })),
        });
      }
    }
    if (weekdays.length) {
      await tx.worldCalendarWeekday.createMany({
        data: weekdays.map((day) => ({
          id: newId("wcwk"),
          calendarId,
          projectId,
          position: day.position,
          name: day.name,
        })),
      });
    }
    if (festivals.length) {
      await tx.worldCalendarFestival.createMany({
        data: festivals.map((festival) => ({
          id: newId("wcfv"),
          calendarId,
          projectId,
          position: festival.position,
          name: festival.name,
          startMonthPosition: festival.startMonthPosition,
          startDay: festival.startDay,
          endMonthPosition: festival.endMonthPosition,
          endDay: festival.endDay,
        })),
      });
    }
    await writeAudit(tx, {
      projectId,
      action: "world_calendar.save",
      actor: UI_ACTOR,
      summary: existing ? "Updated the in-world calendar" : "Created the in-world calendar",
      details: {
        monthCount: months.length,
        eraCount: eras.length,
        weekdayCount: weekdays.length,
        intercalaryCount: intercalaries.length,
        festivalCount: festivals.length,
        keptStructuredDateCount: preview.keptCount,
        clearedStructuredDateCount: preview.invalidDates.length,
      },
    });
    const saved = await tx.worldCalendar.findFirstOrThrow({
      where: { projectId },
      include: {
        months: { orderBy: { position: "asc" } },
        eras: { orderBy: { position: "asc" } },
        weekdays: { orderBy: { position: "asc" } },
        intercalaries: { orderBy: { position: "asc" } },
        festivals: { orderBy: { position: "asc" } },
      },
    });
    return toView(saved);
  });
}

export interface ParsedStructuredDateInput {
  eraId: string | null;
  year: number | null;
  monthPosition: number | null;
  intercalaryPosition?: number | null;
  day: number | null;
}

export function parseStructuredDateInput(
  calendar: WorldCalendarView | null,
  input: {
    useStructured?: boolean;
    eraId?: string;
    year?: string;
    monthPosition?: string;
    day?: string;
    structYear?: string;
    structMonth?: string;
    structIntercalary?: string;
    structSlot?: string;
    structDay?: string;
  },
): ParsedStructuredDateInput {
  const eraRaw = (input.eraId ?? "").trim();
  const yearRaw = (input.structYear ?? input.year ?? "").trim();
  const slotRaw = (input.structSlot ?? "").trim();
  const monthRaw = (input.structMonth ?? input.monthPosition ?? "").trim();
  const intercalaryRaw = (input.structIntercalary ?? "").trim();
  const dayRaw = (input.structDay ?? input.day ?? "").trim();
  let monthPosition: number | null = null;
  let intercalaryPosition: number | null = null;
  if (slotRaw.startsWith("m:")) {
    monthPosition = Number(slotRaw.slice(2));
  } else if (slotRaw.startsWith("i:")) {
    intercalaryPosition = Number(slotRaw.slice(2));
  } else {
    if (monthRaw) monthPosition = Number(monthRaw);
    if (intercalaryRaw) intercalaryPosition = Number(intercalaryRaw);
  }
  const allEmpty =
    !eraRaw && !yearRaw && !dayRaw && monthPosition == null && intercalaryPosition == null && !slotRaw;
  if (input.useStructured === false || (input.useStructured !== true && allEmpty)) {
    return { eraId: null, year: null, monthPosition: null, intercalaryPosition: null, day: null };
  }
  if (!calendar?.months.length) throw rejected("Define the project calendar before setting structured dates.");
  if (allEmpty) return { eraId: null, year: null, monthPosition: null, intercalaryPosition: null, day: null };
  const year = yearRaw ? Number(yearRaw) : null;
  const day = dayRaw ? Number(dayRaw) : null;
  if (year == null || day == null) {
    throw rejected("Structured dates need year and day, or leave them all empty.");
  }
  if (!Number.isInteger(year) || year < 1 || year > 999_999) throw rejected("Year must be a whole number.");
  if (!Number.isInteger(day) || day < 1) throw rejected("Day must be a whole number.");
  if ((monthPosition == null) === (intercalaryPosition == null)) {
    throw rejected("Choose either a month or an intercalary period.");
  }
  let eraId: string | null = null;
  if (eraRaw) {
    const era = calendar.eras.find((item) => item.id === eraRaw);
    if (!era) throw rejected("Choose an era from the calendar.");
    eraId = era.id;
  }
  const defs = calendarDefs(calendar);
  const parts = { eraId, year, monthPosition, intercalaryPosition, day };
  if (dateSortKey(parts, defs) == null) {
    if (intercalaryPosition != null) {
      const period = calendar.intercalaries.find((item) => item.position === intercalaryPosition);
      if (!period) throw rejected("Choose an intercalary period from the calendar.");
      if (day > period.days) throw rejected(`That intercalary period has only ${period.days} days.`);
      throw rejected("That intercalary day is not used in the chosen year (check leap rules).");
    }
    throw rejected("Choose a valid month and day from the calendar.");
  }
  return parts;
}
