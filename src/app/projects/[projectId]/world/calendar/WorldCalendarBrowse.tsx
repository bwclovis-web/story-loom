"use client";

import { Button, ButtonLink } from "@/components/ui/Atoms/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Select";
import { TextField } from "@/components/ui/TextField";
import type { WorldCalendarView } from "@/server/services/worldCalendarService";
import { WORLD } from "@/ui/labels";
import type { CalendarDefs } from "@/world/calendarDate";
import {
  buildCalendarMonthGrid,
  buildCalendarYearView,
  calendarBrowseEventHref,
  calendarBrowseHref,
  calendarEraLabel,
  eventsOnCalendarDay,
  eventsOnCalendarSlot,
  neighborCalendarSlot,
  neighborCalendarYear,
  type CalendarBrowseSelection,
  type CalendarBrowseStoryEvent,
} from "@/world/calendarView";

function yearCaption(selection: CalendarBrowseSelection, defs: CalendarDefs): string {
  const era = calendarEraLabel(selection.eraId, defs);
  return era ? `${selection.year} ${era}` : String(selection.year);
}

export function WorldCalendarBrowse({
  projectId,
  calendar,
  defs,
  selection,
  events = [],
}: {
  projectId: string;
  calendar: WorldCalendarView | null;
  defs: CalendarDefs;
  selection: CalendarBrowseSelection | null;
  events?: readonly CalendarBrowseStoryEvent[];
}) {
  if (!calendar || !selection) {
    return (
      <section className="calendar-browse stack" aria-labelledby="calendar-browse-heading">
        <h2 id="calendar-browse-heading">{WORLD.worldCalendarBrowse}</h2>
        <EmptyState>{WORLD.worldCalendarBrowseEmpty}</EmptyState>
      </section>
    );
  }

  const yearView = buildCalendarYearView(selection, defs);
  const monthGrid = selection.view === "month" ? buildCalendarMonthGrid(selection, defs) : null;
  const previousYear = neighborCalendarYear(selection, -1);
  const nextYear = neighborCalendarYear(selection, 1);
  const previousSlot = neighborCalendarSlot(selection, defs, -1);
  const nextSlot = neighborCalendarSlot(selection, defs, 1);
  const caption = yearCaption(selection, defs);

  return (
    <section className="calendar-browse stack" aria-labelledby="calendar-browse-heading">
      <h2 id="calendar-browse-heading">{WORLD.worldCalendarBrowse}</h2>
      <p className="small muted">{WORLD.worldCalendarBrowseLead}</p>

      <div className="calendar-browse-switch" role="group" aria-label={WORLD.worldCalendarBrowseView}>
        <ButtonLink
          href={calendarBrowseHref(projectId, { ...selection, view: "year" })}
          variant={selection.view === "year" ? "primary" : "secondary"}
          size="sm"
          aria-current={selection.view === "year" ? "page" : undefined}
        >
          {WORLD.worldCalendarYearView}
        </ButtonLink>
        <ButtonLink
          href={calendarBrowseHref(projectId, { ...selection, view: "month" })}
          variant={selection.view === "month" ? "primary" : "secondary"}
          size="sm"
          aria-current={selection.view === "month" ? "page" : undefined}
        >
          {WORLD.worldCalendarMonthView}
        </ButtonLink>
      </div>

      <form className="calendar-browse-controls" method="get">
        <input type="hidden" name="view" value={selection.view} />
        {selection.view === "month" ? (
          <input type="hidden" name="slot" value={`${selection.slotKind}:${selection.slotPosition}`} />
        ) : null}
        {defs.eras.length ? (
          <Select name="era" label={WORLD.structuredDateEra} defaultValue={selection.eraId ?? ""}>
            {defs.eras
              .slice()
              .sort((a, b) => a.position - b.position)
              .map((era) => (
                <option key={era.id} value={era.id}>
                  {era.shortLabel.trim() || era.name}
                </option>
              ))}
          </Select>
        ) : null}
        <TextField
          name="year"
          label={WORLD.structuredDateYear}
          type="number"
          min={1}
          max={999999}
          defaultValue={String(selection.year)}
        />
        <Button type="submit" variant="secondary" size="sm">
          {WORLD.worldCalendarShowView}
        </Button>
      </form>

      <div className="calendar-browse-nav">
        {previousYear ? (
          <ButtonLink
            href={calendarBrowseHref(projectId, { ...selection, year: previousYear })}
            variant="secondary"
            size="sm"
          >
            {WORLD.worldCalendarPreviousYear}
          </ButtonLink>
        ) : null}
        {nextYear ? (
          <ButtonLink
            href={calendarBrowseHref(projectId, { ...selection, year: nextYear })}
            variant="secondary"
            size="sm"
          >
            {WORLD.worldCalendarNextYear}
          </ButtonLink>
        ) : null}
      </div>

      {selection.view === "year" && yearView ? (
        <div className="calendar-year-view">
          <h3>
            {WORLD.worldCalendarYearView}: {caption}
          </h3>
          <p className="small muted">
            {yearView.leap ? WORLD.worldCalendarLeapYear : WORLD.worldCalendarStandardYear}
            {" · "}
            {WORLD.worldCalendarYearDays(yearView.dayCount)}
          </p>
          <ol className="calendar-year-slots">
            {yearView.slots.map((slot) => (
              <li key={slot.slotKey}>
                <ButtonLink
                  href={calendarBrowseHref(projectId, {
                    ...selection,
                    view: "month",
                    slotKind: slot.kind,
                    slotPosition: slot.position,
                  })}
                  variant="secondary"
                  size="sm"
                >
                  {slot.name}
                </ButtonLink>
                <span className="small muted">
                  {WORLD.worldCalendarSlotDays(slot.days)}
                  {slot.kind === "intercalary" ? ` · ${WORLD.structuredDateIntercalaryGroup}` : ""}
                  {slot.festivals.length ? ` · ${slot.festivals.join(", ")}` : ""}
                </span>
                <CalendarBrowseEventList
                  projectId={projectId}
                  events={eventsOnCalendarSlot(events, selection, slot, defs)}
                />
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {selection.view === "month" && monthGrid ? (
        <div className="calendar-month-view">
          <div className="calendar-browse-nav">
            {previousSlot ? (
              <ButtonLink
                href={calendarBrowseHref(projectId, {
                  ...selection,
                  slotKind: previousSlot.slotKind,
                  slotPosition: previousSlot.slotPosition,
                })}
                variant="secondary"
                size="sm"
              >
                {WORLD.worldCalendarPreviousSlot}
              </ButtonLink>
            ) : null}
            {nextSlot ? (
              <ButtonLink
                href={calendarBrowseHref(projectId, {
                  ...selection,
                  slotKind: nextSlot.slotKind,
                  slotPosition: nextSlot.slotPosition,
                })}
                variant="secondary"
                size="sm"
              >
                {WORLD.worldCalendarNextSlot}
              </ButtonLink>
            ) : null}
          </div>
          <h3>
            {monthGrid.name} {caption}
          </h3>
          {monthGrid.kind === "intercalary" ? (
            <p className="small muted">{WORLD.structuredDateIntercalaryGroup}</p>
          ) : null}
          {monthGrid.columnCount > 0 ? (
            <table className="calendar-month-grid">
              <caption className="visually-hidden">
                {monthGrid.name} {caption}
              </caption>
              <thead>
                <tr>
                  {monthGrid.weekdayHeaders.map((name) => (
                    <th key={name} scope="col">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {chunkMonthDays(monthGrid.days, monthGrid.leadingBlanks, monthGrid.columnCount).map((row, rowIndex) => (
                  <tr key={`row-${rowIndex}`}>
                    {row.map((cell, cellIndex) =>
                      cell ? (
                        <td key={`${monthGrid.position}-${cell.day}`}>
                          <span className="calendar-month-day">{cell.day}</span>
                          {cell.festivals.length ? (
                            <span className="calendar-month-festival">{cell.festivals.join(", ")}</span>
                          ) : null}
                          <CalendarBrowseEventList
                            projectId={projectId}
                            events={eventsOnCalendarDay(events, selection, cell.day, defs)}
                          />
                        </td>
                      ) : (
                        <td key={`blank-${rowIndex}-${cellIndex}`} className="calendar-month-blank" />
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <ol className="calendar-month-list">
              {monthGrid.days.map((cell) => (
                <li key={`${monthGrid.position}-${cell.day}`}>
                  <span className="calendar-month-day">{cell.day}</span>
                  {cell.festivals.length ? (
                    <span className="calendar-month-festival">{cell.festivals.join(", ")}</span>
                  ) : null}
                  <CalendarBrowseEventList
                    projectId={projectId}
                    events={eventsOnCalendarDay(events, selection, cell.day, defs)}
                  />
                </li>
              ))}
            </ol>
          )}
        </div>
      ) : null}
    </section>
  );
}

function CalendarBrowseEventList({
  projectId,
  events,
}: {
  projectId: string;
  events: readonly CalendarBrowseStoryEvent[];
}) {
  if (!events.length) return null;
  return (
    <ul className="calendar-browse-events" aria-label={WORLD.worldCalendarBrowseEvents}>
      {events.map((event) => (
        <li key={event.id}>
          <ButtonLink href={calendarBrowseEventHref(projectId, event.id)} variant="secondary" size="sm">
            {event.planned ? `${WORLD.plannedEvent} · ${event.title}` : event.title}
          </ButtonLink>
        </li>
      ))}
    </ul>
  );
}

function chunkMonthDays<T>(days: readonly T[], leadingBlanks: number, width: number): Array<Array<T | null>> {
  if (width < 1) return [];
  const cells: Array<T | null> = [...Array.from({ length: leadingBlanks }, () => null), ...days];
  const rows: Array<Array<T | null>> = [];
  for (let index = 0; index < cells.length; index += width) {
    const row = cells.slice(index, index + width);
    while (row.length < width) row.push(null);
    rows.push(row);
  }
  return rows;
}
