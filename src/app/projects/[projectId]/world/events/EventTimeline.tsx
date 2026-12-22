"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState, useTransition, type KeyboardEvent } from "react";
import { IssueList } from "@/components/IssueList";
import { TimelineBoard } from "@/components/world/TimelineBoard";
import { ContextRail, ContextRailToggle, useContextRail } from "@/components/shell/ContextRail";
import { CloseIcon } from "@/components/shell/icons";
import { IconButton } from "@/components/ui/IconButton";
import { Banner } from "@/components/ui/Banner";
import { Button, ButtonLink } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { ManuscriptRecordLinks, PinnedEvidenceLinks } from "@/components/writing/ManuscriptTargetLinks";
import type { Issue } from "@/domain/issues";
import type { StoryEventDetail, StoryMapChoice, StoryTimeline } from "@/server/services/storyEventService";
import { WORLD, WRITE } from "@/ui/labels";
import {
  advisoriesForEvent,
  advisoryCount,
  filterTimelineBoard,
  hasAdvisories,
  timelineWarningKey,
  timelineWarningKindLabel,
  timelineWarningText,
} from "@/world/timelineAdvisory";
import { canvasReturnPath } from "@/world/canvasReturn";
import { mapListHandlesKey } from "@/world/mapKeyboard";
import {
  DEFAULT_TIMELINE_LIST_FILTERS,
  filterTimelineListEvents,
  timelineListFiltersActive,
  timelineListSelectionId,
  type TimelineListFilters,
} from "@/world/timelineEventFilters";
import {
  addStoryEventEvidenceAction,
  createStoryEventAction,
  linkStoryEventLocationAction,
  linkStoryEventSceneAction,
  orderStoryEventsAction,
  removeStoryEventEvidenceAction,
  removeStoryEventOrderAction,
  unlinkStoryEventLocationAction,
  unlinkStoryEventSceneAction,
  updateStoryEventAction,
} from "./actions";

export function EventTimeline({ projectId, timeline }: { projectId: string; timeline: StoryTimeline }) {
  const router = useRouter();
  const rail = useContextRail();
  const listId = useId();
  const railId = useId();
  const titleId = useId();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [listFilters, setListFilters] = useState<TimelineListFilters>(DEFAULT_TIMELINE_LIST_FILTERS);
  const [pending, startTransition] = useTransition();
  const selected = timeline.selected;
  const base = `/projects/${encodeURIComponent(projectId)}/world/events`;
  const filteredEvents = useMemo(
    () => filterTimelineListEvents(timeline.events, listFilters),
    [timeline.events, listFilters],
  );
  const visibleEventIds = useMemo(() => new Set(filteredEvents.map((event) => event.id)), [filteredEvents]);
  const visibleSelectedId = timelineListSelectionId(
    selected?.id ?? null,
    filteredEvents.map((event) => event.id),
  );
  const visibleSelected = selected && selected.id === visibleSelectedId ? selected : null;
  const board = useMemo(() => filterTimelineBoard(timeline.board, visibleEventIds), [timeline.board, visibleEventIds]);
  const advisoryTotal = useMemo(() => {
    const keys = new Set<string>();
    let count = 0;
    for (const warning of board.warnings) {
      const key = JSON.stringify(warning);
      if (!keys.has(key)) {
        keys.add(key);
        count += 1;
      }
    }
    for (const event of filteredEvents) {
      count += event.dateWarnings.length;
    }
    return count;
  }, [board.warnings, filteredEvents]);
  const filtersActive = timelineListFiltersActive(listFilters);

  const openEvent = (eventId: string) => {
    const draft = timeline.draft === "all" ? "" : `&draft=${encodeURIComponent(timeline.draft)}`;
    router.push(`${base}?event=${encodeURIComponent(eventId)}${draft}`);
    if (!rail.visible) rail.toggle();
  };

  const onListKey = (event: KeyboardEvent<HTMLUListElement>) => {
    if (!mapListHandlesKey(event.target, event.currentTarget)) return;
    const index = filteredEvents.findIndex((item) => item.id === visibleSelectedId);
    const move = (next: number) => {
      const item = filteredEvents[next];
      if (!item) return;
      event.preventDefault();
      openEvent(item.id);
    };
    if (event.key === "ArrowDown") move(Math.min(filteredEvents.length - 1, index < 0 ? 0 : index + 1));
    if (event.key === "ArrowUp") move(Math.max(0, index < 0 ? 0 : index - 1));
    if (event.key === "Home") move(0);
    if (event.key === "End") move(filteredEvents.length - 1);
    if (event.key === "Enter" && index >= 0) {
      event.preventDefault();
      openEvent(filteredEvents[index]!.id);
    }
  };

  return (
    <div className="write-layout reference-write-layout board-layout">
      <div className="write-main board-main">
        <div className="doc-toolbar world-surface-toolbar">
          <label className="world-toolbar-field">
            {WORLD.sceneDraftFilter}
            <select
              value={timeline.draft}
              onChange={(event) => {
                const draft = event.target.value;
                const query = new URLSearchParams();
                if (draft !== "all") query.set("draft", draft);
                if (visibleSelected) query.set("event", visibleSelected.id);
                const text = query.toString();
                router.push(text ? `${base}?${text}` : base);
              }}
            >
              <option value="all">{WORLD.allDrafts}</option>
              <option value="unscoped">{WORLD.unscopedDraft}</option>
              {timeline.drafts.map((draft) => (
                <option key={draft.id} value={draft.id}>
                  {draft.title}
                </option>
              ))}
            </select>
          </label>
          <label className="world-toolbar-field">
            {WORLD.timelineFilterPlanned}
            <select
              value={listFilters.planned}
              onChange={(event) => setListFilters((current) => ({ ...current, planned: event.target.value as TimelineListFilters["planned"] }))}
            >
              <option value="all">{WORLD.timelineFilterPlannedAll}</option>
              <option value="planned">{WORLD.timelineFilterPlannedOnly}</option>
              <option value="established">{WORLD.timelineFilterEstablishedOnly}</option>
            </select>
          </label>
          <label className="world-toolbar-field">
            {WORLD.timelineFilterTime}
            <select
              value={listFilters.time}
              onChange={(event) => setListFilters((current) => ({ ...current, time: event.target.value as TimelineListFilters["time"] }))}
            >
              <option value="all">{WORLD.timelineFilterTimeAll}</option>
              <option value="unknown">{WORLD.timelineFilterTimeUnknown}</option>
              <option value="dated">{WORLD.timelineFilterTimeDated}</option>
            </select>
          </label>
          {timeline.calendar?.eras.length ? (
            <label className="world-toolbar-field">
              {WORLD.timelineFilterEra}
              <select
                value={listFilters.eraId}
                onChange={(event) => setListFilters((current) => ({ ...current, eraId: event.target.value }))}
              >
                <option value="all">{WORLD.timelineFilterEraAll}</option>
                {timeline.calendar.eras.map((era) => (
                  <option key={era.id} value={era.id}>
                    {era.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {timeline.filterLinks.length ? (
            <label className="world-toolbar-field">
              {WORLD.timelineFilterLinked}
              <select
                value={listFilters.linkRecordId}
                onChange={(event) => setListFilters((current) => ({ ...current, linkRecordId: event.target.value }))}
              >
                <option value="all">{WORLD.timelineFilterLinkedAll}</option>
                {timeline.filterLinks.map((link) => (
                  <option key={link.id} value={link.id}>
                    {link.kind === "character"
                      ? WORLD.timelineFilterLinkedCharacter(link.title)
                      : WORLD.timelineFilterLinkedPlace(link.title)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {filtersActive ? (
            <Button type="button" variant="secondary" size="sm" onClick={() => setListFilters(DEFAULT_TIMELINE_LIST_FILTERS)}>
              {WORLD.timelineFilterClear}
            </Button>
          ) : null}
          <ButtonLink variant="secondary" size="sm" href={`${base.replace("/events", "/calendar")}`}>
            {WORLD.worldCalendarOpen}
          </ButtonLink>
          <div className="doc-toolbar-end">
            <ContextRailToggle rail={rail} controls={railId} />
          </div>
        </div>
        {filtersActive && timeline.events.length > 0 ? (
          <p className="small muted" style={{ margin: 0 }}>
            {WORLD.timelineFilterSummary(filteredEvents.length, timeline.events.length)}
          </p>
        ) : null}
        <p className="small muted" style={{ margin: 0 }}>{WORLD.storyEventNote}</p>
        <Banner tone="info" title={WORLD.timelineOrdersHeading}>
          <p className="small">{WORLD.timelineOrdersNote}</p>
        </Banner>
        <IssueList issues={issues} />
        <details className="overflow-disclosure world-new-event">
          <summary>{WORLD.newEvent}</summary>
        <CreateEvent
          pending={pending}
          drafts={timeline.drafts}
          calendar={timeline.calendar}
          onCreate={(input) =>
            startTransition(async () => {
              const result = await createStoryEventAction(projectId, input);
              if (!result.ok) {
                setIssues(result.issues);
                return;
              }
              setIssues([]);
              openEvent(result.id);
              router.refresh();
            })
          }
        />
        </details>
        {advisoryTotal > 0 ? (
          <Banner tone="warn" title={WORLD.timelineWarnings}>
            <p className="small">{WORLD.timelineAdvisorySummary(advisoryTotal)}</p>
          </Banner>
        ) : null}
        {filteredEvents.length > 0 ? (
          <TimelineBoard board={board} selectedId={visibleSelectedId} onSelect={openEvent} />
        ) : null}
        {timeline.events.length === 0 ? (
          <p className="muted">{WORLD.noStoryEvents}</p>
        ) : filteredEvents.length === 0 ? (
          <p className="muted">{WORLD.timelineFilterEmpty}</p>
        ) : (
          <ul className="map-pin-list" role="listbox" aria-labelledby={listId} tabIndex={0} onKeyDown={onListKey}>
            <li className="sr-only" id={listId}>
              {WORLD.storyTimeline}
            </li>
            {filteredEvents.map((event) => {
              const advisory = advisoriesForEvent(event.id, board.warnings, event.dateWarnings);
              const notes = advisoryCount(advisory);
              return (
                <li key={event.id} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={visibleSelectedId === event.id}
                    className={`map-pin-list-item${visibleSelectedId === event.id ? " selected" : ""}`}
                    onClick={() => openEvent(event.id)}
                  >
                    <span>
                      {event.title}
                      {notes > 0 ? (
                        <span className="small muted"> · {WORLD.timelineEventAdvisoryCount(notes)}</span>
                      ) : null}
                    </span>
                    <span className="small muted">
                      {event.planned ? `${WORLD.plannedEvent} · ` : ""}
                      {event.structuredTime || event.timeLabel || WORLD.timeUnknown}
                      {` · ${event.draftLabel}`}
                    </span>
                  </button>
                  {hasAdvisories(advisory) ? (
                    <ul className="timeline-event-advisories small muted">
                      {advisory.boardWarnings.map((warning) => (
                        <li key={timelineWarningKey(warning)}>
                          <strong>{timelineWarningKindLabel(warning)}</strong>: {timelineWarningText(warning)}
                        </li>
                      ))}
                      {advisory.dateWarnings.map((warning) => (
                        <li key={warning.otherEventId}>
                          <strong>{WORLD.timelineAdvisoryDateOrder}</strong>: {warning.message}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <ContextRail id={railId} labelledBy={titleId} rail={rail}>
        <div className="context-head">
          <h2 id={titleId}>{WORLD.storyEventRail}</h2>
          {!rail.wide ? (
            <IconButton tip="none" aria-label={WRITE.hideContext} onClick={rail.close}>
              <CloseIcon />
            </IconButton>
          ) : null}
        </div>
        <div className="context-body">
          {!visibleSelected ? (
            <p className="muted">
              {selected && filtersActive ? WORLD.timelineFilterHiddenSelection : WORLD.noStoryEvents}
            </p>
          ) : (
            <EventRail
              projectId={projectId}
              event={visibleSelected}
              timeline={timeline}
              pending={pending}
              onIssues={setIssues}
              onDone={() => {
                setIssues([]);
                router.refresh();
              }}
              startTransition={startTransition}
            />
          )}
        </div>
      </ContextRail>
    </div>
  );
}

function CreateEvent({
  drafts,
  calendar,
  pending,
  onCreate,
}: {
  drafts: StoryTimeline["drafts"];
  calendar: StoryTimeline["calendar"];
  pending: boolean;
  onCreate: (input: {
    title: string;
    summary: string;
    timeLabel: string;
    planned: boolean;
    draftScope: string;
    useStructured?: boolean;
    eraId?: string;
    structYear?: string;
    structSlot?: string;
    structDay?: string;
  }) => void;
}) {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [timeLabel, setTimeLabel] = useState("");
  const [planned, setPlanned] = useState(false);
  const [draftScope, setDraftScope] = useState("all");
  const [useStructured, setUseStructured] = useState(false);
  const [eraId, setEraId] = useState("");
  const [structYear, setStructYear] = useState("");
  const [structSlot, setStructSlot] = useState("");
  const [structDay, setStructDay] = useState("");
  return (
    <form
      className="stack panel"
      onSubmit={(event) => {
        event.preventDefault();
        onCreate({
          title,
          summary,
          timeLabel,
          planned,
          draftScope,
          useStructured,
          eraId,
          structYear,
          structSlot,
          structDay,
        });
        setTitle("");
        setSummary("");
        setTimeLabel("");
        setPlanned(false);
        setUseStructured(false);
        setEraId("");
        setStructYear("");
        setStructSlot("");
        setStructDay("");
      }}
    >
      <h3>{WORLD.newEvent}</h3>
      <label>
        {WORLD.storyEventTitle}
        <input value={title} required maxLength={200} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <label>
        {WORLD.storyEventSummary}
        <textarea value={summary} maxLength={4000} rows={3} onChange={(event) => setSummary(event.target.value)} />
      </label>
      <label>
        {WORLD.storyEventTime}
        <input value={timeLabel} maxLength={200} placeholder={WORLD.timeUnknown} onChange={(event) => setTimeLabel(event.target.value)} />
      </label>
      <StructuredDateFields
        calendar={calendar}
        useStructured={useStructured}
        onUseStructured={setUseStructured}
        eraId={eraId}
        onEraId={setEraId}
        structYear={structYear}
        onStructYear={setStructYear}
        structSlot={structSlot}
        onStructSlot={setStructSlot}
        structDay={structDay}
        onStructDay={setStructDay}
      />
      <Checkbox
        className="scene-location-check"
        checked={planned}
        onChange={(event) => setPlanned(event.target.checked)}
        label={WORLD.storyEventPlanned}
      />
      <DraftSelect drafts={drafts} value={draftScope} onChange={setDraftScope} />
      <Button type="submit" size="sm" disabled={pending}>
        {WORLD.newEvent}
      </Button>
    </form>
  );
}

function slotValue(monthPosition: number | null, intercalaryPosition: number | null): string {
  if (intercalaryPosition != null) return `i:${intercalaryPosition}`;
  if (monthPosition != null) return `m:${monthPosition}`;
  return "";
}

function StructuredDateFields({
  calendar,
  useStructured,
  onUseStructured,
  eraId,
  onEraId,
  structYear,
  onStructYear,
  structSlot,
  onStructSlot,
  structDay,
  onStructDay,
  festivals,
}: {
  calendar: StoryTimeline["calendar"];
  useStructured: boolean;
  onUseStructured: (value: boolean) => void;
  eraId: string;
  onEraId: (value: string) => void;
  structYear: string;
  onStructYear: (value: string) => void;
  structSlot: string;
  onStructSlot: (value: string) => void;
  structDay: string;
  onStructDay: (value: string) => void;
  festivals?: string[];
}) {
  if (!calendar?.months.length) return null;
  return (
    <fieldset className="stack">
      <legend>{WORLD.structuredDate}</legend>
      <Checkbox
        className="scene-location-check"
        checked={useStructured}
        onChange={(event) => onUseStructured(event.target.checked)}
        label={WORLD.structuredDateUse}
      />
      {useStructured ? (
        <>
          <p className="small muted">{WORLD.structuredDateOptional}</p>
          <div className="row">
            <label>
              {WORLD.structuredDateDay}
              <input value={structDay} inputMode="numeric" onChange={(event) => onStructDay(event.target.value)} />
            </label>
            <label>
              {WORLD.structuredDateSlot}
              <select value={structSlot} onChange={(event) => onStructSlot(event.target.value)}>
                <option value="">—</option>
                <optgroup label={WORLD.structuredDateMonth}>
                  {calendar.months.map((month) => (
                    <option key={month.id} value={`m:${month.position}`}>
                      {month.name}
                    </option>
                  ))}
                </optgroup>
                {calendar.intercalaries.length ? (
                  <optgroup label={WORLD.structuredDateIntercalaryGroup}>
                    {calendar.intercalaries.map((period) => (
                      <option key={period.id} value={`i:${period.position}`}>
                        {period.name}
                      </option>
                    ))}
                  </optgroup>
                ) : null}
              </select>
            </label>
            <label>
              {WORLD.structuredDateYear}
              <input value={structYear} inputMode="numeric" onChange={(event) => onStructYear(event.target.value)} />
            </label>
          </div>
          {calendar.eras.length ? (
            <label>
              {WORLD.structuredDateEra}
              <select value={eraId} onChange={(event) => onEraId(event.target.value)}>
                <option value="">—</option>
                {calendar.eras.map((era) => (
                  <option key={era.id} value={era.id}>
                    {era.name}
                    {era.countsDown ? " ↓" : ""}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {festivals?.length ? (
            <p className="small muted">
              {WORLD.structuredDateFestivals}: {festivals.join(", ")}
            </p>
          ) : null}
        </>
      ) : null}
    </fieldset>
  );
}

function DraftSelect({ drafts, value, onChange }: { drafts: StoryTimeline["drafts"]; value: string; onChange: (value: string) => void }) {
  return (
    <label>
      {WORLD.storyEventDraft}
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="all">{WORLD.allDrafts}</option>
        <option value="unscoped">{WORLD.unscopedDraft}</option>
        {drafts.map((draft) => (
          <option key={draft.id} value={draft.id}>
            {draft.title}
          </option>
        ))}
      </select>
    </label>
  );
}

function EventRail({
  projectId,
  event,
  timeline,
  pending,
  onIssues,
  onDone,
  startTransition,
}: {
  projectId: string;
  event: StoryEventDetail;
  timeline: StoryTimeline;
  pending: boolean;
  onIssues: (issues: Issue[]) => void;
  onDone: () => void;
  startTransition: (callback: () => void) => void;
}) {
  const [title, setTitle] = useState(event.title);
  const [summary, setSummary] = useState(event.summary);
  const [timeLabel, setTimeLabel] = useState(event.timeLabel);
  const [planned, setPlanned] = useState(event.planned);
  const [draftScope, setDraftScope] = useState(event.draftScope);
  const [locationId, setLocationId] = useState("");
  const [sceneId, setSceneId] = useState("");
  const [otherId, setOtherId] = useState("");
  const [direction, setDirection] = useState<"before" | "after">("before");
  const [sourceId, setSourceId] = useState("");
  const [passageStart, setPassageStart] = useState("0");
  const [passageEnd, setPassageEnd] = useState("");
  const [useStructured, setUseStructured] = useState(Boolean(event.structuredDate.formatted));
  const [eraId, setEraId] = useState(event.structuredDate.eraId ?? "");
  const [structYear, setStructYear] = useState(event.structuredDate.year != null ? String(event.structuredDate.year) : "");
  const [structSlot, setStructSlot] = useState(
    slotValue(event.structuredDate.monthPosition, event.structuredDate.intercalaryPosition),
  );
  const [structDay, setStructDay] = useState(event.structuredDate.day != null ? String(event.structuredDate.day) : "");

  useEffect(() => {
    setTitle(event.title);
    setSummary(event.summary);
    setTimeLabel(event.timeLabel);
    setPlanned(event.planned);
    setDraftScope(event.draftScope);
    setUseStructured(Boolean(event.structuredDate.formatted));
    setEraId(event.structuredDate.eraId ?? "");
    setStructYear(event.structuredDate.year != null ? String(event.structuredDate.year) : "");
    setStructSlot(slotValue(event.structuredDate.monthPosition, event.structuredDate.intercalaryPosition));
    setStructDay(event.structuredDate.day != null ? String(event.structuredDate.day) : "");
  }, [event.id, event.revision, event.title, event.summary, event.timeLabel, event.planned, event.draftScope, event.structuredDate]);

  const run = (work: () => Promise<{ ok: true } | { ok: false; issues: Issue[] }>) => {
    startTransition(async () => {
      const result = await work();
      if (!result.ok) {
        onIssues(result.issues);
        return;
      }
      onDone();
    });
  };

  return (
    <div className="stack">
      {event.dateWarnings.length ? (
        <Banner tone="warn" title={WORLD.dateConflictWarning}>
          <ul>
            {event.dateWarnings.map((warning) => (
              <li key={warning.otherEventId}>{warning.message}</li>
            ))}
          </ul>
        </Banner>
      ) : null}
      <form
        className="stack"
        onSubmit={(submit) => {
          submit.preventDefault();
          run(() =>
            updateStoryEventAction(projectId, event.id, {
              title,
              summary,
              timeLabel,
              planned,
              draftScope,
              expectedRevision: event.revision,
              useStructured,
              eraId,
              structYear,
              structSlot,
              structDay,
            }),
          );
        }}
      >
        {planned ? <p className="small">{WORLD.plannedEvent}</p> : null}
        <section className="stack">
          <h3>{WORLD.timelineOccurrence}</h3>
          <p className="small muted">{WORLD.timelineOccurrenceNote}</p>
          <p className="small muted">
            {event.structuredDate.formatted || (timeLabel.trim() ? timeLabel : WORLD.timeUnknown)}
            {event.structuredDate.festivals.length
              ? ` · ${WORLD.structuredDateFestivals}: ${event.structuredDate.festivals.join(", ")}`
              : ""}
          </p>
        </section>
        <label>
          {WORLD.storyEventTitle}
          <input value={title} required maxLength={200} onChange={(input) => setTitle(input.target.value)} />
        </label>
        <label>
          {WORLD.storyEventSummary}
          <textarea value={summary} maxLength={4000} rows={4} onChange={(input) => setSummary(input.target.value)} />
        </label>
        <label>
          {WORLD.storyEventTime}
          <input value={timeLabel} maxLength={200} placeholder={WORLD.timeUnknown} onChange={(input) => setTimeLabel(input.target.value)} />
        </label>
        <StructuredDateFields
          calendar={timeline.calendar}
          useStructured={useStructured}
          onUseStructured={setUseStructured}
          eraId={eraId}
          onEraId={setEraId}
          structYear={structYear}
          onStructYear={setStructYear}
          structSlot={structSlot}
          onStructSlot={setStructSlot}
          structDay={structDay}
          onStructDay={setStructDay}
          festivals={event.structuredDate.festivals}
        />
        <Checkbox
          className="scene-location-check"
          checked={planned}
          onChange={(input) => setPlanned(input.target.checked)}
          label={WORLD.storyEventPlanned}
        />
        <DraftSelect drafts={timeline.drafts} value={draftScope} onChange={setDraftScope} />
        <Button type="submit" size="sm" disabled={pending}>
          {WORLD.saveEvent}
        </Button>
      </form>

      <section className="stack">
        <h3>{WORLD.eventLocations}</h3>
        <ul className="context-list">
          {event.locations.map((location) => (
            <li key={location.id}>
              <span className="context-item-title">{location.title}</span>
              {location.unavailable ? <span className="small muted">{WORLD.pinUnavailable}</span> : null}
              <ShowOnMap maps={location.maps} projectId={projectId} />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={pending}
                onClick={() => run(() => unlinkStoryEventLocationAction(projectId, event.id, location.id, event.revision))}
              >
                {WORLD.removeEventLocation}
              </Button>
            </li>
          ))}
        </ul>
        <form
          className="stack"
          onSubmit={(submit) => {
            submit.preventDefault();
            if (!locationId) return;
            run(() => linkStoryEventLocationAction(projectId, event.id, locationId, event.revision));
          }}
        >
          <label>
            {WORLD.linkEventLocation}
            <select value={locationId} onChange={(input) => setLocationId(input.target.value)}>
              <option value="">{WORLD.choosePlace}</option>
              {timeline.locationChoices.map((choice) => (
                <option key={choice.id} value={choice.id}>
                  {choice.title}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" size="sm" variant="secondary" disabled={pending || !locationId}>
            {WORLD.linkEventLocation}
          </Button>
        </form>
      </section>

      <section className="stack">
        <h3>{WORLD.timelineManuscriptOrder}</h3>
        <p className="small muted">{WORLD.timelineManuscriptOrderNote}</p>
        {event.manuscriptOrder.length === 0 ? (
          <p className="small muted">{WORLD.timelineManuscriptOrderEmpty}</p>
        ) : (
          <ul className="context-list">
            {event.manuscriptOrder.map((placement) => {
              const returnPath = canvasReturnPath(projectId, "events", event.id, null, timeline.draft);
              return (
                <li key={placement.recordId}>
                  <ManuscriptRecordLinks
                    projectId={projectId}
                    recordId={placement.recordId}
                    title={placement.title}
                    kind={placement.type}
                    unavailable={placement.unavailable}
                    returnPath={returnPath}
                    showOpenAction
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="stack">
        <h3>{WORLD.timelineStoryTimeAnchors}</h3>
        <p className="small muted">{WORLD.timelineStoryTimeAnchorsNote}</p>
        {event.manuscriptPlacements.length === 0 ? (
          <p className="small muted">{WORLD.timelineStoryTimeAnchorsEmpty}</p>
        ) : (
          <ul className="context-list">
            {event.manuscriptPlacements.map((placement) => {
              const returnPath = canvasReturnPath(projectId, "events", event.id, null, timeline.draft);
              return (
                <li key={placement.id}>
                  <ManuscriptRecordLinks
                    projectId={projectId}
                    recordId={placement.recordId}
                    title={placement.title}
                    kind={placement.type}
                    unavailable={placement.unavailable}
                    returnPath={returnPath}
                    showOpenAction
                  />
                  <span className="small muted">
                    {placement.relation === "before"
                      ? WRITE.storyTimeRelationBefore
                      : placement.relation === "after"
                        ? WRITE.storyTimeRelationAfter
                        : WRITE.storyTimeRelationAt}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="stack">
        <h3>{WORLD.timelineRevelation}</h3>
        <p className="small muted">{WORLD.revealingScenesNote}</p>
        <p className="small muted">{WORLD.revealingScenes}</p>
        <ul className="context-list">
          {event.scenes.map((scene) => {
            const returnPath = canvasReturnPath(projectId, "events", event.id, null, timeline.draft);
            return (
            <li key={scene.id}>
              <ManuscriptRecordLinks
                projectId={projectId}
                recordId={scene.recordId}
                title={scene.title}
                kind={scene.type}
                unavailable={scene.unavailable}
                returnPath={returnPath}
                showOpenAction
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={pending}
                onClick={() => run(() => unlinkStoryEventSceneAction(projectId, event.id, scene.id, event.revision))}
              >
                {WORLD.removeEventScene}
              </Button>
            </li>
            );
          })}
        </ul>
        <form
          className="stack"
          onSubmit={(submit) => {
            submit.preventDefault();
            if (!sceneId) return;
            run(() => linkStoryEventSceneAction(projectId, event.id, sceneId, event.revision));
          }}
        >
          <label>
            {WORLD.linkEventScene}
            <select value={sceneId} onChange={(input) => setSceneId(input.target.value)}>
              <option value="">{WORLD.linkEventScene}</option>
              {timeline.sceneChoices.map((choice) => (
                <option key={choice.id} value={choice.id}>
                  {choice.title}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" size="sm" variant="secondary" disabled={pending || !sceneId}>
            {WORLD.linkEventScene}
          </Button>
        </form>
      </section>

      <section className="stack">
        <h3>{WORLD.timelineOccurrenceOrder}</h3>
        <p className="small muted">{WORLD.eventOrderNote}</p>
        <ul className="context-list">
          {event.orders.map((order) => (
            <li key={order.id}>
              <span>
                {order.direction === "before" ? WORLD.eventIsBefore(order.otherTitle) : WORLD.eventIsAfter(order.otherTitle)}
              </span>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={pending}
                onClick={() => run(() => removeStoryEventOrderAction(projectId, event.id, order.id, event.revision))}
              >
                {WORLD.removeOrder}
              </Button>
            </li>
          ))}
        </ul>
        <form
          className="stack"
          onSubmit={(submit) => {
            submit.preventDefault();
            if (!otherId) return;
            run(() =>
              orderStoryEventsAction(projectId, {
                eventId: event.id,
                otherEventId: otherId,
                direction,
                expectedRevision: event.revision,
              }),
            );
          }}
        >
          <label>
            {WORLD.eventOrder}
            <select value={direction} onChange={(input) => setDirection(input.target.value as "before" | "after")}>
              <option value="before">{WORLD.thisEventBefore}</option>
              <option value="after">{WORLD.thisEventAfter}</option>
            </select>
          </label>
          <label>
            <span className="sr-only">{WORLD.otherEvent}</span>
            <select value={otherId} onChange={(input) => setOtherId(input.target.value)}>
              <option value="">{WORLD.otherEvent}</option>
              {timeline.events
                .filter((item) => item.id !== event.id)
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
            </select>
          </label>
          <Button type="submit" size="sm" variant="secondary" disabled={pending || !otherId}>
            {WORLD.recordOrder}
          </Button>
        </form>
      </section>

      <section className="stack">
        <h3>{WORLD.eventEvidence}</h3>
        <ul className="context-list">
          {event.evidence.map((item) => {
            const returnPath = canvasReturnPath(projectId, "events", event.id, null, timeline.draft);
            return (
            <li key={item.id}>
              <PinnedEvidenceLinks
                projectId={projectId}
                sourceRecordId={item.sourceRecordId}
                sourceTitle={item.sourceTitle}
                revisionNumber={item.revisionNumber}
                currentRevision={item.sourceCurrentRevision}
                kind={item.sourceType}
                unavailable={item.unavailable}
                returnPath={returnPath}
              />
              <span className="small muted">
                {item.evidenceKindLabel}
                {item.needsRecheck ? ` · ${WORLD.evidenceStale}` : ""}
              </span>
              <p className="small">{item.passageExcerpt}</p>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={pending}
                onClick={() => run(() => removeStoryEventEvidenceAction(projectId, event.id, item.id, event.revision))}
              >
                {WORLD.removePassage}
              </Button>
            </li>
            );
          })}
        </ul>
        <form
          className="stack"
          onSubmit={(submit) => {
            submit.preventDefault();
            if (!sourceId) return;
            run(() =>
              addStoryEventEvidenceAction(projectId, event.id, {
                sourceRecordId: sourceId,
                passageStart: Number(passageStart),
                passageEnd: Number(passageEnd),
                expectedRevision: event.revision,
              }),
            );
          }}
        >
          <label>
            {WORLD.pinPassage}
            <select value={sourceId} onChange={(input) => setSourceId(input.target.value)}>
              <option value="">{WORLD.pinPassage}</option>
              {timeline.sourceChoices.map((choice) => (
                <option key={choice.id} value={choice.id}>
                  {choice.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            {WORLD.passageStart}
            <input type="number" min={0} value={passageStart} onChange={(input) => setPassageStart(input.target.value)} />
          </label>
          <label>
            {WORLD.passageEnd}
            <input type="number" min={0} value={passageEnd} onChange={(input) => setPassageEnd(input.target.value)} />
          </label>
          <Button type="submit" size="sm" variant="secondary" disabled={pending || !sourceId}>
            {WORLD.pinPassage}
          </Button>
        </form>
      </section>
    </div>
  );
}

function ShowOnMap({ maps, projectId }: { maps: StoryMapChoice[]; projectId: string }) {
  const [mapId, setMapId] = useState(maps[0]?.mapId ?? "");
  useEffect(() => {
    setMapId(maps[0]?.mapId ?? "");
  }, [maps]);
  if (maps.length === 0) return <p className="small muted">{WORLD.noMarkerForPlace}</p>;
  const chosen = maps.find((map) => map.mapId === mapId) ?? maps[0]!;
  const href = `/projects/${projectId}/world/maps/${chosen.mapId}?pin=${encodeURIComponent(chosen.pinId)}`;
  return (
    <div className="stack">
      {maps.length > 1 ? (
        <label>
          {WORLD.chooseMap}
          <select value={chosen.mapId} onChange={(event) => setMapId(event.target.value)}>
            {maps.map((map) => (
              <option key={map.mapId} value={map.mapId}>
                {map.title}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <ButtonLink href={href} variant="secondary" size="sm">
        {WORLD.showOnMap}
      </ButtonLink>
    </div>
  );
}
