# TPCE-S4 persistence and architecture specification

Status: returned specification. Unaccepted.
Date: 2026-12-22.
Authorization: t332u. Specification only.
Worktree: `C:/repos/WordlyEditor/local/spec-tpce-s4`
Branch: `spec/tpce-s4`
Baseline HEAD: `a210f9fff1f0261258022340a66da07cfa49a7dc`

This document prepares a bounded advanced-chronology architecture. It does not accept itself. It does not authorize schema change, application-source change, implementation, tests that write databases, commit, push, publish, deploy, governance-record updates, or author-database access.

Schema and implementation remain unauthorized.

Recommendations in this document are unaccepted. They are not author decisions.

## 1. Purpose and bounds

TPCE-S4 is the persistence specification named in [MASTER-BACKLOG.md](../docs/development/MASTER-BACKLOG.md) under Temporal Planning and Calendar Expansion. It covers:

- Event ranges and duration
- Structured date precision
- Relative dates
- Recurrence and distinct occurrences
- Multiple calendars and conversion
- Simultaneous and overlapping events
- Event Trash and dependency previews
- Backup, restore, and ID remapping

Authoritative stores stay `StoryEvent` and `WorldCalendar`. A competing event store is out of scope.

Five-order separation stays: manuscript order, series order, story chronology, knowledge chronology, and planned revelation. Chronology is never inferred from manuscript order or series order.

Locked decisions that stay locked: ADR-057, ADR-059, ADR-062, ADR-063, ADR-064. This specification does not invent conversions or dates.

Chronology export is a separate workstream. Story timeline is the proposed export owner. This specification does not specify export implementation, export routes, or Markdown chronology output.

Out of this specification:

- TPCE-S1c / dedicated chronology export
- Narrative histories (SL2-004, ADR-031, ADR-058)
- Series-wide shared-event identity (open question 4)
- Causal links distinct from temporal order
- Travel-time and journey visualization (SL2-024, SL2-025)
- Structured event profiles (TPCE-17)
- A3 knowledge, revelation, and spoiler writes
- A4 Weave persistence
- Birth/age as an explicit event role (open question 6)
- Named historical periods distinct from calendar eras (TPCE-06 remainder)

## 2. Authority and evidence

Read for this specification:

- `AGENTS.md`, `PROJECT_RULES.md`
- `docs/development/CURRENT-INCREMENT.md`
- `.agents/skills/story-loom-architecture/SKILL.md`
- `.agents/skills/story-loom-data-safety/SKILL.md`
- `docs/architecture/ARCHITECTURE.md`, `docs/architecture/ADR-REGISTER.md`
- `docs/architecture/adr/part-05.md` ADR-056 through ADR-064
- `docs/architecture/adr/part-11.md` ADR-123, ADR-125, ADR-126, ADR-127
- `docs/development/MASTER-BACKLOG.md` Temporal Planning and Calendar Expansion, including TPCE-S4 and later open questions
- Prisma models `StoryEvent`, `WorldCalendar` and children, `StoryEventOrder`, `ManuscriptStoryAnchor`, and related join rows
- `src/server/services/storyEventService.ts`, `worldCalendarService.ts`, `storyTimeAnchorService.ts`, `seriesChronologyService.ts`, `storyTimelineQuery.ts`, `continuityService.ts`
- `src/world/calendarDate.ts`, `storyEventDates.ts`, `storyOrder.ts`, `calendarView.ts`, `timelineAdvisory.ts`
- `src/server/services/backupService.ts`, `backupIdRemap.ts`, `trashService.ts`
- `src/backup/format.v1.ts` (versions 2 and 3 inherit the v1 event and calendar arrays)
- `docs/backup-format.md`
- Published slice evidence: TPCE-S1a, TPCE-S1b, TPCE-S2, TPCE-S3, and the interactive four-order timeline

Evidence in this specification is source-level on the named baseline. Source support is not a runtime pass. The author database was not opened. Ports 2112, 2154, and 2156 were not used.

## 3. Locked architecture

Architecture v1.0 states that events own occurrence and chronology owns order. Derived views must not duplicate authoritative data.

| ADR | Locked requirement that this specification keeps |
|---|---|
| ADR-056 | Stable event identity. Chronology, reading order, and planning views project the same events. Distinguish occurrences as necessary. |
| ADR-057 | Undated, approximate, relative, and precise times. Before, after, and simultaneous constraints. No assumed total order. No inferred manuscript chronology. |
| ADR-059 | Point events, durations, and intervals. Explicit before, at, and after boundaries. Ambiguous boundaries stay unresolved. |
| ADR-060 | Occurrence, depiction, and revelation stay independent. Manuscript presentation is not occurrence time. |
| ADR-061 | Planned, established, and manuscript-supported events stay independent. |
| ADR-062 | Detect incompatible constraints and strict-order cycles. Present evidence. Never auto-repair fictional chronology. |
| ADR-063 | Optional custom calendars and precision. Explicit conversions and synchronization. No invented conversion or date. |
| ADR-064 | Protect events, histories, and anchors on change or removal. Preserve legacy IDs and `draftScope`. Review ambiguous mappings. |
| ADR-006 | Publication order, series order, and fictional chronology stay independent. |
| ADR-123 | Reuse, validate, extend. Replace only with evidence. |
| ADR-125 | Additive, author-reviewed migration. |
| ADR-126 | Verify full and portable recovery. No destructive downgrade assumption. |

No ADR amendment is proposed.

## 4. Current published contract

This section describes the published baseline. It is not the future target.

### 4.1 Authoritative stores

`StoryEvent` is the occurrence identity. One row is one event in one project. Fields that matter here:

- `id` (`sev` prefix), `projectId`, `title`, `summary`
- `timeLabel`: author-written time text. Empty means unknown. Never inferred.
- `planned`, `draftScope` (`all` | `unscoped` | a manuscript draft id)
- Optional structured point date: `structEraId`, `structYear`, `structMonthPosition`, `structIntercalaryPosition`, `structDay`
- Concurrency `revision`. Portable restore currently writes `revision: 0`.
- No `trashedAt`. No end date. No duration. No precision field. No calendar id. No recurrence. No occurrence parent.

Join and related rows:

- `StoryEventLocation` (`evl`)
- `StoryEventScene` (`evs`): revelation, not occurrence
- `StoryEventOrder` (`evo`): explicit earlier → later. Cycle refused by `orderWouldCycle`. Unique pair.
- `StoryEventEvidence` (`eve`): revision-pinned passages
- `ManuscriptStoryAnchor` (`sta`): chapter or scene story-time `at` | `before` | `after` one event. `eventTitleSnapshot` survives an unavailable event.

`WorldCalendar` is one calendar per project (`projectId` unique). Children: months, eras, weekdays, intercalaries, festivals. Leap rules and `weekStartOffset` live on the calendar row. Festival spans label dates and do not add days.

Living World Profile `calendar_date` (`WorldProfileCalendarDate`) is adjacent date storage on a World reference. It is not a second event store. It currently has era, year, month, day, and free text. It has no intercalary position.

### 4.2 Current time representation

Structured dates compare only when complete. `structuredDateIsComplete` / `dateSortKey` require year, day, and either a month or an intercalary period. Era is optional. Incomplete stored parts may exist; they do not format, sort, or appear on calendar day cells.

`parseStructuredDateInput` refuses a structured write unless year and day are present, and unless the project calendar has months. Empty structured input clears the structured date. Free-text `timeLabel` remains independent.

Approximate time today is free text in `timeLabel`, or incomplete structured parts that the UI does not treat as a complete date. There is no stored precision qualifier.

Relative time today is:

- `StoryEventOrder` before/after between two events in the same project
- `ManuscriptStoryAnchor` before/at/after an event
- Character knowledge `fromStoryEventId` / `untilStoryEventId` as story-point bounds

There is no stored “N days after event X” date.

Unknown time stays unknown. The application does not invent a date from manuscript order, series order, reveal links, or free text.

### 4.3 Current order and simultaneity

`chronologicalIds` uses only `StoryEventOrder` edges. Ready events with no remaining predecessor sort by `createdAt`, then `id`. That tie-break is not manuscript order and is not a claim of simultaneity.

`orderRelation` returns `before`, `after`, `unresolved`, or `cycle`. Two events with the same complete structured date and no order edge remain unresolved.

Same complete date is used for advisory board placement (`dateSortKey`) and for `same_date` warnings when one character is linked to two places. Equal dates do not write an order edge and do not record simultaneity.

There is no overlap model because events have no ranges.

### 4.4 Current calendar save

TPCE-S2 `previewWorldCalendarSave` writes nothing. Save keeps a structured date only when the original month or intercalary row still exists. A surviving row whose position changes remaps the stored position. A reused position number is not treated as the same row. Invalid dates clear only after preview and `confirmClearInvalidDates`. Free-text `timeLabel` stays.

### 4.5 Current presentation already published

- TPCE-S1a: read-only month and year views from `WorldCalendar` and `calendarYearSlots`. Complete structured dates only.
- TPCE-S1b: list filters on already loaded fields; advisory warning labels.
- TPCE-S2: calendar-save preview and representable-date preservation.
- TPCE-S3: read-only series listing of each confirmed member book’s events. No merged store. Series position is a label.
- Interactive timeline: four named ideas on the book timeline — occurrence / story chronology, manuscript order, story-time anchors, and revelation order. Help also keeps the five-order rule that knowledge chronology and planned revelation stay separate from those four.

Series chronology uses `listSeriesBookProjects`. A leftover `seriesName` is not membership.

### 4.6 Current lifecycle

There is no author delete or Trash path for a story event. `storyEventService` creates, updates, links, orders, and pins evidence. Project permanent deletion in `trashService` removes event graphs and calendars with the project. Record Trash does not hide events.

Calendar save can clear structured dates. It does not delete events.

### 4.7 Current backup and restore

Portable formats v1, v2, and v3 may carry optional arrays: `worldCalendars`, `storyEvents`, `storyEventLocations`, `storyEventScenes`, `storyEventOrders`, `storyEventEvidence`, `manuscriptStoryAnchors`. Omitted arrays restore as none. Event and calendar objects are `.strict()`.

`docs/backup-format.md` currently documents workspace, Series, editorial, and ownership-transfer contracts in detail. The contents table does not list the calendar and event arrays. The arrays still exist in `format.v1.ts` and `backupService.ts`.

Restore remaps event-graph IDs: `sev`, `evl`, `evs`, `evo`, `eve`, `sta`. `structEraId` uses `m()`. `backupIdRemap.ts` rewrites `storyEventId`, `fromStoryEventId`, and `untilStoryEventId` in record fields.

Source-level observation, not a runtime proof: restore writes calendars with `m(calendar.id)` and child `m(...)` IDs, but the remap `assign(...)` block in `restoreWorkspaceBackup` does not assign `wcal`, `wcmo`, `wcra`, `wcwk`, `wcin`, or `wcfv`. `m()` returns the original ID when the map has no entry. `findCollisions` does not check calendar IDs. Portable `counts` do not include `worldCalendars`. The world-calendar acceptance test remaps into a fresh empty database, which would not expose a same-database ID collision. Later recovery work should verify this on an isolated disposable database before treating it as a confirmed defect.

Portable restore of `StoryEvent` sets `revision: 0`. The portable event object has no `revision` field.

Older applications refuse unknown `.strict()` keys and unknown format versions before writing. A backup that includes story events does not restore on an older copy that does not know those fields.

SQLite snapshot backup remains the complete copy. Portable restore is transactional and writes nothing if validation fails.

### 4.8 Current advisory findings

Warnings stay advisory (ADR-062):

- `dateConflictWarningsForEvent`: complete structured date disagrees with an explicit order edge
- Board: `same_date`, `reveal_order`, `before_birth`
- Continuity: `timeline_cycle`, `timeline_order` (reveal order versus chronology)

Findings never rewrite events, dates, or order.

## 5. Genuine gaps mapped to backlog IDs

| Topic | Backlog | Current symbols | Gap |
|---|---|---|---|
| Ranges and duration | TPCE-05, ADR-059 | Point `StoryEvent`; manuscript `at`/`before`/`after` | No event end, duration, or interval boundary |
| Structured precision | TPCE-04, ADR-057 | Empty time; free text; complete structured point; incomplete parts unused for compare | No stored precision; approximate stays unstructured |
| Relative dates | TPCE-04, ADR-057 | `StoryEventOrder`; anchors; knowledge event bounds | No structured offset from another event or date |
| Recurrence and occurrences | TPCE-08, ADR-056 | Festival labels on a calendar | No recurrence rule; no distinct occurrence identity |
| Multiple calendars and conversion | TPCE-07, ADR-063 | One `WorldCalendar` per project | No second calendar, conversion, or synchronization |
| Simultaneous and overlapping | TPCE-12, ADR-057, ADR-059 | Unresolved pairs; same-date advisory | No simultaneous constraint; no overlap because no ranges |
| Event Trash and dependency preview | TPCE-24, ADR-064 | No event Trash; project delete removes events | No hide, restore, preview, or protected permanent delete |
| Backup, restore, ID remap | TPCE-22, ADR-064, ADR-126 | Optional arrays; event remap; older-app refusal | New fields need a format decision; calendar remap assign is unverified; event revision not portable |

## 6. Proposed future target

This section is the proposed target. It is not implemented. Persistence shapes below are unaccepted recommendations.

### 6.1 Invariants for any later write

1. Reuse `StoryEvent` identity. New occurrence rows, if authorized, are still story events or explicitly owned children of a story event. No second event store.
2. Reuse `WorldCalendar` as the calendar definition store. A second calendar is another `WorldCalendar` row, not a new calendar product.
3. Keep `timeLabel` as author text. Empty still means unknown.
4. Keep complete structured dates comparable only when the cited calendar can represent them.
5. Never invent a missing year, month, day, conversion, duration, or occurrence date.
6. Never infer order from manuscript position, series position, reveal order, or equal dates.
7. Partial order stays partial. Unresolved stays unresolved.
8. Conflicts stay advisory until the author records a constraint or edits a date.
9. Planned events stay marked. Draft scope stays.
10. Existing event IDs, calendar IDs, era IDs, and `draftScope` survive compatible change.
11. Missing new persistence means current published behavior.
12. Unsupported new versions refuse before writing.

### 6.2 Event ranges and duration

Current: every event is a point. Manuscript anchors already use before / at / after relative to that point.

Proposed target, unaccepted:

- An event may remain a point.
- An event may record an optional end. Start stays the existing structured point and/or `timeLabel`.
- Duration may be stored only when the author supplies it. Duration is not computed into a missing end date, and an end date is not computed into a missing duration, unless a later accepted rule says the calendar can do that conversion without invention.
- Interval boundaries use explicit before / at / after, matching ADR-059 and existing `ManuscriptStoryAnchor` relations.
- Ambiguous boundaries stay unresolved. Example: an event known only as “during the siege” does not acquire a start or end date.
- Calendar month and year views, if later extended, list a ranged event on a day only when the author-supplied bounds make that day representable. Incomplete bounds stay off day cells, matching current complete-date listing.
- Board placement for a range stays unresolved unless a later accepted display rule exists. Display must not invent a midpoint.

Unaccepted persistence recommendation:

- Add optional end-date columns on `StoryEvent`, parallel to the start structured date: `structEndEraId`, `structEndYear`, `structEndMonthPosition`, `structEndIntercalaryPosition`, `structEndDay`.
- Add optional `durationAmount` and `durationUnit` only if the author wants stored duration distinct from an end date. Units must be author-defined or calendar-day counts. Do not assume hours unless the calendar later gains an explicit time-of-day system.
- Keep start fields as they are so existing point events need no rewrite.

Open: whether duration without dates is allowed; whether end may be free text only; whether a range may start unknown and end known.

### 6.3 Structured date precision

Current: complete day precision, or unknown / free text / incomplete unused parts.

Proposed target, unaccepted:

- Precision is stored only when the author sets it.
- Allowed precision values, if accepted: `unknown`, `approximate`, `era`, `year`, `month`, `day`. Time-of-day stays out until a calendar time system is accepted.
- A year-only or month-only date is not treated as day 1.
- Compare two structured dates only when both precisions support a definite before/after. Otherwise the pair stays unresolved, even if one date looks earlier as text.
- Approximate remains allowed as `timeLabel` and/or precision `approximate` with whatever parts the author actually entered.
- Calendar views continue to place an event on a day cell only at day precision with a representable date.

Unaccepted persistence recommendation:

- Add optional `structPrecision` on `StoryEvent`. Null means current behavior: complete parts compare; otherwise the structured date is unused for sort and day listing.
- Keep existing structured columns. Do not require authors to fill precision on old rows.
- Do not backfill precision from free text.

Open question 5 stays open: whether approximate dates stay free text, or structured precision is required.

### 6.4 Relative dates

Current relative mechanisms stay. They are order and anchors, not calendar offsets.

Proposed target, unaccepted:

- A structured relative date cites another `StoryEvent.id` in the same project, plus an author-supplied offset, or cites another event with before/after and no offset.
- Relative dates do not invent the cited event’s date.
- If the cited event is undated, the relative date stays unresolved for calendar placement.
- Cross-book relative dates stay out until series-wide event applicability is decided.
- Relative dates do not replace `StoryEventOrder`. Order remains the chronology constraint. A relative date is a time statement.
- Cycles of relative citations are refused or reported; they are not auto-repaired.

Unaccepted persistence recommendation:

- Optional columns or a child row owned by `StoryEvent`: `relativeToEventId`, `relativeRelation` (`before` | `after` | `same_start` only if simultaneous dating is accepted), `relativeAmount`, `relativeUnit`.
- `relativeToEventId` remaps with other event IDs.
- Missing relative fields mean current behavior.

Open: whether offset units may be calendar days only; whether “three days after” may resolve to a structured date when the cited event has a complete date and the calendar can add days without invention.

Recommendation, unaccepted: resolving an offset onto a structured date is a previewed author action, not an automatic write.

### 6.5 Recurrence and distinct occurrences

Current: festivals label calendar spans. They are not events and do not create occurrences.

Proposed target, unaccepted:

- A recurring statement is not itself a dated occurrence unless the author records occurrences.
- Distinct occurrences have distinct `StoryEvent` identities (ADR-056).
- The application does not expand a rule into generated dates.
- An occurrence may cite a parent recurring event. The parent remains an event identity for planning and revelation unless the author decides otherwise.
- Festival labels stay calendar labels. Linking a festival to a recurring event is an explicit author action, not an inference from the festival name.

Unaccepted persistence recommendation:

- Parent recurring event: existing `StoryEvent` plus optional `recurrenceNote` (author text) and optional structured rule fields only after the author accepts a rule vocabulary.
- Occurrence: existing `StoryEvent` plus optional `occurrenceOfEventId`.
- No generated child rows on save.
- Remap `occurrenceOfEventId` with event IDs.

Open: whether a recurring parent appears on the timeline; whether occurrences inherit places, planned flag, and draft scope; whether a rule may exist without any occurrence.

Recommendation, unaccepted: first later slice stores parent/occurrence identity and author notes only. Rule expansion stays out.

### 6.6 Multiple calendars and conversion

Current: one calendar per project. Structured dates have no calendar id because the project calendar is unique. `WorldCalendar.projectId` is unique.

Proposed target, unaccepted:

- A project may keep the current single calendar.
- Additional calendars, if accepted, are additional `WorldCalendar` rows with stable IDs.
- Each structured date cites the calendar it belongs to. Existing dates belong to the current project calendar. That assignment is a preservation mapping, not a conversion.
- Conversion happens only through an author-recorded conversion or synchronization. ADR-063 forbids invented conversion.
- If no conversion exists, dates on different calendars stay incomparable. Order edges may still relate the events.
- Series listing continues to show each book’s own calendars. It does not convert sibling dates.

Unaccepted persistence recommendation:

- Remove or relax `WorldCalendar.projectId` uniqueness only after the author accepts multiple calendars.
- Add `isDefault` or equivalent so existing readers can keep using one calendar.
- Add optional `structCalendarId` on `StoryEvent`. Null means the project default calendar, preserving current rows.
- Conversion store, if accepted: explicit rows citing two calendar IDs and author-supplied correspondence. No computed epoch unless the author entered it.
- End dates and relative resolution use the cited calendar only.

Open question 3 stays open: whether one calendar per project remains sufficient.

Until that decision, later slices must not add a second calendar.

### 6.7 Simultaneous and overlapping events

Current: equal complete dates are a display coincidence plus optional same-place advisories. Order remains unresolved without an edge.

Proposed target, unaccepted:

- Simultaneity is an explicit author constraint, not an inference from equal dates (ADR-057).
- Equal dates may raise an advisory that the author may record as simultaneous. The advisory does not write the constraint.
- Simultaneous events do not collapse into one identity.
- Overlap applies only when both events have author-supplied ranges that the same calendar can compare. Incomplete ranges stay unresolved.
- Overlap is advisory. It does not write order or simultaneity.
- A simultaneous constraint that contradicts a before/after path is a conflict finding (ADR-062). The application does not delete either constraint.

Unaccepted persistence recommendation:

- New constraint row, sibling to `StoryEventOrder`, for example `StoryEventSimultaneous` with `eventAId`, `eventBId`, stored in canonical id order, unique pair, same project.
- Do not overload `StoryEventOrder` with a third direction; current cycle detection assumes earlier → later.
- Overlap needs no extra store if ranges exist; it is a read of ranges.

Open: whether simultaneity is required in the first chronology-constraint slice; whether touching endpoints count as overlap.

### 6.8 Event Trash and dependency previews

Current: events cannot be trashed. Anchors keep `eventTitleSnapshot` if an event later becomes unavailable, but no author path currently makes a live event unavailable except project deletion.

Proposed target, unaccepted, and dependent on open question 2:

- If events enter Trash, Trash hides the event and keeps identity, dates, order, links, evidence, and anchors.
- Reads that list live events filter trashed events, matching `trashFilters` practice for records.
- Restore from Trash returns the same `StoryEvent.id`.
- Permanent deletion stays in `trashService`, after a full backup, and only for a trashed event.
- Before Trash or permanent deletion, a read-only dependency preview lists: order edges, simultaneous constraints if they exist, locations, reveal links, evidence, manuscript anchors, relative-date citations, occurrence children, character `fromStoryEventId` / `untilStoryEventId`, and any other stored event citations discovered at implementation time.
- Preview classifies each dependency as blocking, requiring an author decision, remaining valid with a snapshot, or informational.
- Anchors keep `eventTitleSnapshot` and become unavailable rather than silently retargeting.
- Knowledge citations stay unresolved rather than rewritten. A3 owns knowledge writes; Trash must not invent knowledge repair.
- Preview writes nothing. Apply refuses stale preview, unknown dependency, or failed resolution.

Unaccepted persistence recommendation:

- Add `StoryEvent.trashedAt` and optional `trashBatchId`, matching record Trash fields.
- Do not cascade-delete join rows on Trash.
- Permanent deletion removes owned join rows in `trashService` only, after preview and confirmation.

If the author decides events do not enter Trash, this section stays unimplemented and current “no event delete” remains the contract.

### 6.9 What later writers must not do

- Create a `TimelineEvent` or series-owned event table
- Copy manuscript order into `StoryEventOrder`
- Fill missing date parts
- Convert calendars without an author-recorded conversion
- Expand recurrence into dated rows
- Treat equal dates as simultaneous
- Treat overlapping ranges as ordered
- Auto-repair cycles or date-versus-order conflicts
- Write A3 knowledge fields
- Change Weave persistence
- Implement chronology export in a TPCE-S4 slice

## 7. Recovery, ID remap, and older-writer compatibility

Unaccepted recommendations. SL2-007 / backup ownership stays with the existing backup services.

### 7.1 Portable format

Current v1/v2/v3 arrays stay readable. New persisted chronology fields need a later format decision.

Recommendation, unaccepted:

- Prefer additive optional keys on existing `storyEvents` and `worldCalendars` objects only if the author accepts a format-version bump. Current objects are `.strict()`, so a new key is a new contract.
- A new format version keeps v1, v2, and v3 readable. Older applications refuse the new version before writing.
- Missing new keys restore as current published behavior.
- Do not silently drop new keys on restore.

If the author refuses a format bump, new fields cannot travel in portable backups. SQLite snapshot would then be the only complete recovery path. That is an author decision.

### 7.2 ID remap

Later remap must assign every new stable ID and rewrite every stored citation:

- Existing: `sev`, `evl`, `evs`, `evo`, `eve`, `sta`, `structEraId`, `storyEventId`, `fromStoryEventId`, `untilStoryEventId`
- Calendar graph, if the source observation is confirmed: `wcal`, `wcmo`, `wcra`, `wcwk`, `wcin`, `wcfv`
- Future, if accepted: end-era IDs, `structCalendarId`, `relativeToEventId`, `occurrenceOfEventId`, simultaneous-constraint IDs, conversion-row IDs, extra calendar IDs

Remap must not rewrite prose or `timeLabel` merely because a substring matches an ID, except where current restore already remaps typed keys.

Preserve-ID restore keeps stored IDs and refuses collisions before writing.

### 7.3 Validation before write

Restore continues to validate the whole file first. Later chronology restore should also refuse:

- End date without a representable calendar when the end is complete
- Relative citation to a missing event
- Occurrence citation to a missing parent
- Simultaneous pair that names a missing event or the same event twice
- Structured date that cites a missing calendar, once calendars are no longer unique per project
- Conversion row that cites a missing calendar
- Order or simultaneous cycle if simultaneous constraints are stored
- Trashed-event rows whose project is missing

Unknown new versions refuse. Partial new schema refuses. Restore does not migrate the target database.

### 7.4 Older writers

A previously released writer that does not know new columns must not silently strip them. Compatible options, unaccepted until chosen:

1. New portable format version; older apps refuse the file.
2. Supported-writer enforcement on the live database so an older app refuses to open or write a database that already has new chronology columns.
3. Both.

A new version marker alone is not evidence that previously released writers will refuse unsupported writes.

Rollback after new chronology writes needs the pre-change SQLite snapshot. A post-change portable file is not a rollback path for an older application.

### 7.5 Current recovery items that later work should verify

These are specification observations. They are not authorized fixes.

- Calendar ID remap assignment and collision checks
- Portable counts for calendars
- Whether `docs/backup-format.md` should list calendar and event arrays
- Portable preservation of `StoryEvent.revision`
- Integrity checks that each `structEraId` exists on that project’s calendar
- One-calendar-per-project uniqueness in portable validation

## 8. Unresolved author decisions

These stay open. Recommendations above are not decisions.

From the backlog, still open:

1. Whether calendar save should keep clearing all structured dates, preview only, or preserve still-valid dates. TPCE-S2 published preservation of still-representable dates. Confirm whether that published behavior closes this question.
2. Whether story events should enter Trash, and what dependency preview is required.
3. Whether one calendar per project remains sufficient, or multiple calendars and conversion are in TPCE scope.
4. Whether series-wide chronology is a read-only listing of book events or a later shared-event model under SL2-011. TPCE-S3 published the listing. Shared events stay open.
5. Whether approximate dates stay free text, or structured precision is required.
6. Whether birth/age should remain a keyword heuristic or become an explicit event role. Out of TPCE-S4 implementation scope; still open.
7. Whether dedicated chronology export is in a first implementation slice. Export stays a separate workstream. Story timeline is the proposed export owner.
8. How later TPCE Help and labels will be lead-reconciled.
9. Whether TPCE stays a later B-priority embellishment of SL2-011 / SL2-019, or receives a nearer functional priority without adding an SL2 package.

Additional decisions required before any TPCE-S4 implementation authorization:

10. Whether a range may store duration, end date, both, or neither when the other is absent.
11. Whether incomplete start or end bounds are stored as precision, free text, or both.
12. Whether relative offsets may resolve onto structured dates after preview.
13. Recurrence vocabulary: notes and occurrence identity only, or structured rules.
14. Whether a recurring parent is itself an occurrence.
15. Whether simultaneity is an explicit constraint in the first constraint slice.
16. Whether touching interval endpoints count as overlap.
17. Portable format bump versus snapshot-only recovery for new fields.
18. Older-writer refusal: format version, live-schema refusal, or both.
19. Whether calendar remap assignment is in a recovery slice before new chronology fields.
20. Whether `StoryEvent.revision` must become portable.
21. Whether Living World Profile `calendar_date` later gains the same precision and calendar citation as events. Adjacent storage must not become a second event store.
22. Whether event Trash, if accepted, hides events from series chronology, assistant timeline queries, calendar day lists, and knowledge story-point pickers.
23. Permanent-deletion policy for an event that still has anchors or knowledge citations: block, snapshot, or author-reviewed unlink.
24. Whether later implementation may proceed as several schema slices or must land as one chronology schema.

## 9. Recommended later implementation slices

These slices are sequencing recommendations. None is authorized. Each needs its own accepted decisions, schema authorization if it writes new persistence, and isolated recovery proof.

Do not start a slice whose author decisions are still open.

| Slice | Bound | Depends on | Schema |
|---|---|---|---|
| TPCE-S4-R0 | Read-only recovery verification of current calendar and event graphs on a disposable database: preserve-ID restore, remap restore into a database that already holds the source workspace, counts, era citations, event revision | Isolated verification authorization | No |
| TPCE-S4-R1 | If R0 confirms gaps: calendar ID remap, collision checks, portable counts, format documentation | R0; backup ownership | No new chronology fields; possible backup-service change only |
| TPCE-S4-A | Event Trash, restore, dependency preview, protected permanent deletion | Decision 2, 22, 23 | Yes, if Trash is accepted |
| TPCE-S4-B | Structured precision on existing point dates; no day-1 invention | Decision 5 | Yes |
| TPCE-S4-C | Optional ranges and explicit interval boundaries | Decisions 10, 11; ADR-059 | Yes |
| TPCE-S4-D | Structured relative dates citing same-project events | Decision 12 | Yes |
| TPCE-S4-E | Explicit simultaneous constraints; overlap advisories after ranges exist | Decisions 15, 16; S4-C for overlap | Yes for simultaneity |
| TPCE-S4-F | Recurrence parent and distinct occurrence identity; no generated dates | Decisions 13, 14 | Yes |
| TPCE-S4-G | Multiple calendars and author-recorded conversion | Decision 3 | Yes |
| TPCE-S4-H | Portable format and older-writer refusal for whichever of A–G are accepted | Decisions 17, 18 | Format contract |

TPCE-S1c chronology export stays outside these slices.

A3-dependent knowledge views stay TPCE-S5. Histories and travel time stay TPCE-S6.

Shared files for any later slice: `prisma/schema.prisma`, `storyEventService.ts`, `worldCalendarService.ts`, `backupService.ts`, `backupIdRemap.ts`, `format.v1.ts` or a later format module, `trashService.ts`, Help, labels, and `PROGRESS.md`. Lead reconciliation is required. This specification does not take that ownership.

## 10. Acceptance criteria for a later implementation authorization

A later implementation authorization should require all of the following. This specification does not satisfy them.

### 10.1 Contract

- Existing `StoryEvent` and `WorldCalendar` stores remain authoritative.
- No competing event or calendar store.
- Five-order separation holds in Help, labels, and behavior.
- Manuscript order and series order never become chronology.
- ADR-057, ADR-059, ADR-062, ADR-063, and ADR-064 remain intact.
- No invented date, conversion, duration, or occurrence.
- Missing new persistence preserves current published behavior.
- Unknown, incomplete, approximate, relative, and precise times stay distinguishable.
- Partial order stays partial.
- Warnings and conflicts stay advisory.
- Planned flag and `draftScope` stay.
- Existing IDs survive compatible change.

### 10.2 Writes

- New writes go through the existing event and calendar services, with stale-revision refusal.
- Preview-then-confirm for destructive or representationally lossy changes, matching TPCE-S2.
- Trash, if accepted, hides and restores the same event ID.
- Permanent deletion stays in `trashService` after backup.
- No A3 knowledge writes. No Weave writes. No export implementation.

### 10.3 Recovery

- Isolated disposable database only. Author database untouched.
- Full snapshot and portable export verified separately.
- Preserve-ID and remap restore both recover calendars, events, joins, anchors, and any accepted new fields.
- Remap rewrites every accepted event and calendar citation.
- Older formats restore with current behavior when new arrays or keys are absent.
- New format or new keys refuse on an older application before writing.
- Failed restore writes nothing.
- Rollback path is the pre-change SQLite snapshot.

### 10.4 Verification reporting

- Report actual commands, isolation target, and results.
- Distinguish source support from executed verification.
- Help and labels describe implemented behavior only.
- Do not document planned chronology features as available.

## 11. Compatibility limits

Current published readers understand one calendar per project, point structured dates, free-text time, and earlier/later order. They do not understand ranges, precision, relative offsets, recurrence, extra calendars, simultaneity rows, or event Trash.

Until a later format and writer contract is accepted, those readers must keep working on current rows. New fields, if later written, must be additive and ignorable only when the author accepts ignore-unknown behavior. Current portable schemas are strict, so ignore-unknown is not the current portable contract.

World Profile `calendar_date` remains adjacent. A later precision change there is a separate decision.

Series chronology remains a listing of book events.

## 12. Blockers

Genuine blockers to implementation, not to this specification:

- This specification is unaccepted.
- Schema change is unauthorized.
- Implementation is unauthorized.
- Author decisions 2, 3, 5, and 10 through 24 are unresolved. Decision 1 may already be closed by published TPCE-S2; that closure is itself an author decision.
- Backup-format bump is unauthorized.
- Chronology export ownership confirmation is a separate withheld workstream and does not block this persistence specification.
- Calendar remap behavior is a source-level observation that needs isolated verification before it is treated as a confirmed recovery defect.

No blocker prevents returning this specification.

## 13. Authorization statement

Schema and implementation remain unauthorized.

This specification does not change Prisma schema, application source, tests, Help, `PROGRESS.md`, or governance records. It does not migrate or open the author database. It does not commit, push, publish, or deploy.

Acceptance of this specification, if later given, still would not authorize implementation. Implementation needs a separate explicit authorization naming the slice, baseline, and isolation rules.
