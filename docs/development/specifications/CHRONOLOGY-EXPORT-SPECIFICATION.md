# Chronology export specification

Status: specification only. Not accepted. Implementation unauthorized.
Worktree: `C:/repos/WordlyEditor/local/spec-chronology-export`
Branch: `spec/chronology-export`
Baseline HEAD: `a210f9fff1f0261258022340a66da07cfa49a7dc`
Authorization: t332u. Accept Story timeline as the proposed functional owner of dedicated chronology export. Prepare a bounded export specification that reuses existing export infrastructure where appropriate. Include Markdown and the potential for later CSV output. No implementation yet.

This document does not authorize implementation, schema change, application-source change, Help or label edits, governance updates, commit, push, publish, or deploy. Chronology export stays withheld until a later, separately named implementation authorization.

## 1. Purpose

Give the author a dedicated, human-readable export of the current book's story chronology from the existing Story timeline stores. Workspace backup already carries `StoryEvent`, calendar, order, scene-reveal, evidence, and manuscript story-anchor rows. That recovery copy is not a readable chronology. TPCE-21 remains partially implemented until a dedicated chronology export exists.

The first later implementation slice, if authorized, is Markdown of the current book. CSV is specified here as a later optional format and is not required for that first slice.

## 2. Governing records

Read with this specification:

- `PROJECT_RULES.md` data-safety, Help, and local-only rules.
- `docs/development/CURRENT-INCREMENT.md`. Chronology export stays withheld. This specification does not advance the increment.
- `docs/development/MASTER-BACKLOG.md` TPCE-21 and TPCE-S1c. TPCE-S1c is Markdown chronology export, later, and only after export-route ownership is confirmed. Author t332u now accepts Story timeline as the proposed functional owner.
- ADR-006: publication order, series order, designation, and fictional chronology are independent.
- ADR-056: stable events; chronology, reading order, and planning views project the same events.
- ADR-057 (supporting Part 5 lock): undated, approximate, relative, and precise times; no assumed total order or inferred manuscript chronology.
- ADR-060: occurrence, depiction, and revelation stay independent; manuscript presentation is not occurrence time.
- ADR-115: reading, manuscript comparison, and publication workflows stay separate; no export of an accidental active draft. Chronology export is not a manuscript compile.

Locked ADRs stay. This specification proposes no ADR amendment.

## 3. Functional owner

**Proposed functional owner: Story timeline** at `/projects/[projectId]/world/events`, including the nested series chronology listing at `/projects/[projectId]/world/events/chronology`.

Authoritative stores stay:

- `StoryEvent` identity, title, summary, `timeLabel`, `planned`, `draftScope`, structured date parts, and revision.
- `WorldCalendar` and its definition rows, used only to format a complete structured date.
- `StoryEventOrder` earlier/later edges.
- `StoryEventLocation` place links.
- `StoryEventScene` reveal links.
- `ManuscriptStoryAnchor` story-time anchors.
- `StoryEventEvidence` pinned passages, when a later decision includes them.

No competing chronology store, series-owned event table, or derived chronology cache is introduced. Export is a read of current rows. It writes nothing.

SL2-011 remains the chronology package. SL2-007 / backup remains the recovery owner. SL2-019 remains calendar pickers. A3 remains knowledge, revelation semantics, and spoiler isolation. A4 remains Weave. This export does not move those owners.

## 4. Why existing export paths are not the owner

A previous review found none of the following a suitable owner. Author t332u accepts Story timeline instead. Dedicated chronology export reuses download mechanics from these paths where they fit. It does not place chronology inside them.

| Existing path | What it owns | Why it is not chronology export |
|---|---|---|
| Project **Export context** (`/projects/[projectId]/export`) | Selected record bundle for assistant/context use, with spoiler and draft policy | Record-oriented. Story events are not `Record` rows. Context export may cite a story point; it does not emit the event graph. |
| Markdown `/projects/[projectId]/markdown?kind=references` | World-bible Markdown of selected reference documents | Requires `kind=references` and a document selection. Events are not reference documents. |
| PDF / DOCX / EPUB compile (`/export-pdf`, `/pdf`, `/docx`, `/epub`) | Manuscript or reference compile under ADR-115 draft and compile-profile rules | Publication workflow. Manuscript order and default export draft must not become story chronology. |
| Dictionary `/projects/[projectId]/dictionary/export` | Project or workspace spelling words | Unrelated store and JSON dictionary format. |
| Backup `/backup/[workspaceId]` | Restorable workspace JSON, including events and calendars | Recovery format. Not a readable chronology. Format bump is out of scope. |
| Map SVG/PNG | Client download of the current annotated map | Visual map artifact. Chronology is not map geometry. |
| Weave **Open breakdown** | Printable plan-structure table | Planning view. Weave order is not story chronology. |
| World wiki / World Portal ZIP | Static reference wiki | Reference presentation, not event occurrence. |
| Calendar month/year views | Read-only placement of complete structured dates | Presentation of dated events. Unknown dates stay off those cells. Not an export. |

Backup remaining the recovery path is required. Dedicated chronology export does not replace backup, restore, or portable-format rules.

## 5. Reuse of existing export infrastructure

A later authorized implementation should reuse these patterns where they fit:

- A project-scoped GET download route that builds the file on each request and stores nothing. Same shape as Markdown, PDF, wiki, dictionary, and backup downloads.
- Response headers used by those routes: `Content-Type`, `Content-Disposition: attachment; filename="..."`, `Cache-Control: no-store`. Add `Content-Length` and `X-Content-Type-Options: nosniff` when the existing Markdown/PDF routes already do.
- Filename helpers `exportSlug` and `exportDateStamp` from `manuscriptExportModel.ts`. Recommended Markdown name: `{exportSlug(projectTitle)}-story-chronology-{exportDateStamp}.md`.
- `Button`, `ButtonLink`, or `ButtonAnchor` from `@/components/ui/Atoms/Button`. Dictionary currently uses a plain anchor to its export route; a later slice may use the shared button components.
- Advisory Help: `HelpHint` linking to the existing **Story timeline** Help section (`story-events`), matching Export context, PDF export, dictionary, maps, and boards. Help documents implemented behavior only. A later implementation that adds the download must update Help, labels, and `HELP_ROUTES` in the same change. This specification does not make those edits.
- Page chrome: existing `WorldToolHeader` / `ProjectPageHeader` on Story timeline. Nested export, if it becomes its own page, changes `title` and adds breadcrumbs. No second header and no bare `h1`.
- Live-project lookup and `NotFoundError` → 404, matching other project download routes.
- Read through existing services: `loadStoryTimeline` / event detail assembly, `loadWorldCalendar`, `chronologicalIds`, and for a later series slice `listSeriesStoryChronology` with `listSeriesBookProjects`.

Do not force chronology into manuscript compile, dictionary export, map download, context-bundle generation, or backup download.

Map export builds a file in the browser. Chronology should use a server GET download, because the authoritative rows live on the server and Markdown/CSV are text files, not canvas output.

## 6. Current-book Markdown export (first later slice)

### 6.1 Scope

- One live book (`projectId`).
- Current saved Story timeline data for that book.
- Read-only. No revision, audit content write, protection change, or Trash change.
- Standalone books export without series setup (ADR-004).
- Series membership is not required and is not inferred from `seriesName`.

### 6.2 Source of truth

Export reads the same authoritative rows the Story timeline reads. It does not parse manuscript prose, chapter filenames, series position, Weave beats, calendar-view placement, or assistant context to invent events or dates.

Recommended listing sequence, matching the current timeline list:

1. Load this book's `StoryEvent` rows.
2. Load this book's `StoryEventOrder` edges.
3. Order ids with `chronologicalIds`. Ready events with no remaining predecessor are taken by `createdAt`, then `id`. That tie-break is not manuscript order and not series order.
4. Format a structured date only when the stored parts are complete for this book's calendar (`formatStructuredDate` / `structuredDateIsComplete`). Incomplete or missing structured dates stay incomplete or missing.

`chronologicalIds` produces a presentation sequence that respects recorded edges. ADR-057 forbids treating that sequence as a total fictional chronology. The Markdown must keep explicit earlier/later links, and must mark pairs with no recorded path as order-unresolved. Listing position is not an invented date and not a claim that every adjacent pair is ordered.

### 6.3 Unknown and incomplete time

- Empty `timeLabel` stays **Time unknown**. The export does not invent free-text time.
- Missing or incomplete structured dates stay undated / incomplete. The export does not fill era, year, month, intercalary, or day.
- Festival names appear only as labels on a complete date that the calendar already covers. They do not add days.
- No conversion from another book's calendar. One calendar per project remains the current contract (TPCE-07).
- Date-versus-order warnings, if included, stay advisory. Export never repairs chronology (ADR-062).

### 6.4 Five-order separation

The file must keep these distinct. None is inferred from another.

1. **Story chronology / occurrence.** Event identity, recorded time, structured date when complete, and explicit earlier/later order.
2. **Manuscript order.** Associated chapters and scenes listed by book placement. Labelled as manuscript order, not occurrence time.
3. **Story-time anchors.** `ManuscriptStoryAnchor` rows (`at` / `before` / `after`) labelled as anchors. An anchor is not manuscript order, not occurrence, and not a reveal link (ADR-060 depiction/presentation).
4. **Revelation.** Chapters and scenes linked through `StoryEventScene`, listed in the same revelation listing the timeline uses (book placement of revealing records). Revelation is when the reader learns the information. It is not occurrence time.
5. **Series order.** Out of the first current-book slice. If a later series export includes it, series position is a label on the owning book, never story chronology (ADR-006).

Knowledge chronology stays with A3. This export does not emit character knowledge state, spoiler cutoffs, or planned-versus-realized knowledge. Planned events stay marked `planned`. That flag is planning intention (ADR-061), not manuscript proof and not revelation.

The current Story timeline Help names occurrence, manuscript order, story-time anchors, and revelation as separate. Series order and knowledge chronology remain the other members of the five-order rule used by TPCE-25. Export copy should use the existing timeline labels where they already exist.

### 6.5 Recommended Markdown contents

A first Markdown file should be readable without the app. Recommended sections:

1. Title: story chronology for the project title.
2. Short advisory: this file is a snapshot of saved Story timeline data. It is not a backup, not a manuscript, and not a total order. Unknown dates stay unknown. Manuscript order, story-time anchors, revelation, and series order are not occurrence.
3. Optional calendar identity: calendar present or absent. Do not dump the full calendar definition unless a later decision asks for a calendar appendix (TPCE-21 names timeline and calendar exports; the first slice can format dates without exporting the definition).
4. Event list in the presentation sequence from §6.2. Each event:
   - Stable `StoryEvent.id`
   - Title
   - Summary, if present
   - Planned mark, if planned
   - Draft scope label
   - Free-text time, or Time unknown
   - Complete structured date, or undated / incomplete
   - Linked places (record id and title; mark unavailable if the place is trashed)
   - Explicit order: before / after named events, by event id and title
   - Order-unresolved note when the event has no recorded path to other listed events, or when a pair remains unresolved
   - Manuscript-order associations, labelled separately
   - Story-time anchors with relation, labelled separately
   - Revelation links, labelled separately
5. Empty book: a Markdown file that states there are no story events. Do not invent placeholder events.

Recommended omissions for the first slice, pending author decision:

- Evidence excerpts and revision pins (manuscript prose; spoiler-sensitive).
- Timeline board layout, heuristic ages, and advisory warning text.
- Current on-screen list filters (planned, time, era, linked character/place). Filters are presentation. Export of the saved book is the safer default.
- Manuscript body text.
- Knowledge or A3 narrative-context slices.

### 6.6 Draft scope

Story timeline can filter by draft. ADR-115 forbids exporting an accidental active draft in publication workflows. Chronology export is not publication compile, but draft scope still matters because events carry `draftScope`.

Recommended first-slice default: export events visible to the timeline's **all drafts** listing, and print each event's draft label. Do not silently use the project's default export draft or the Write draft.

Whether a later query may pass the same `draft` value as the timeline page is an author decision (§12).

### 6.7 Download host

Recommended host: a control on the Story timeline page, with the GET route under the same World/events owner, for example `/projects/[projectId]/world/events/export`. Exact path is for a later implementation authorization. The route must not live under `/markdown`, `/pdf`, `/export`, `/dictionary/export`, or `/backup`.

The nested series chronology page is not the first-slice host.

### 6.8 Failure and safety

- Unknown project: 404.
- Export writes nothing.
- Local-only rules stay. No provider call.
- Do not log manuscript excerpts.
- Isolated verification, when later authorized, uses invented fixtures and a disposable database. Never the author database.

## 7. CSV as a later optional format

CSV is specified for a later slice. It is not required for the first Markdown slice.

When later authorized, CSV should export the same current-book authoritative fields, with one row per event as the primary table. Additional join tables (places, order edges, anchors, revelation) may be separate CSV files or extra labelled columns. Column names must keep the five orders distinct.

Recommended event columns for a later CSV:

- `event_id`
- `title`
- `summary`
- `planned`
- `draft_scope`
- `draft_label`
- `time_label` (empty when unknown)
- `time_unknown` (`true` / `false`)
- `structured_date` (empty when incomplete or absent)
- `structured_date_complete` (`true` / `false`)
- `era_id`, `year`, `month_position`, `intercalary_position`, `day` (empty when unset)
- `presentation_index` (listing sequence only; labelled as not a total order)
- `order_unresolved` (`true` when the event has unresolved pairs)

Do not put manuscript chapter numbers into a date column. Do not fill unknown dates. UTF-8. Escape quotes. Filename parallel to Markdown with a `.csv` suffix.

A later CSV slice still needs its own implementation authorization. Markdown acceptance does not authorize CSV.

## 8. Series chronology export (later, bounded)

Series chronology export is a later slice unless a later authorization clearly bounds it.

If mentioned or later specified:

- Use confirmed membership listing only: `listSeriesBookProjects` and the existing `listSeriesStoryChronology` contract.
- `membershipBasis` must be `confirmed`. A stored `seriesName` is not confirmed membership. If the Series schema is not ready, or the sibling resolver returns no books, series export is empty or refused. It does not invent membership.
- Each book's events stay in that book's store and that book's recorded story order.
- Series position may appear as a label: valid, unset, or invalid. Series position is not story chronology.
- Do not merge events into one series event store.
- Do not order books' events by series position or by manuscript order.
- Trashed series, trashed books, and books with no resolved siblings stay out, matching the current series chronology listing.
- Current `SeriesChronologyList` still has a legacy-note branch, but `listSeriesStoryChronology` now returns `membershipBasis: "confirmed" | "none"` only. Series export must follow the service: confirmed membership or none.

The first Markdown slice does not include series export.

## 9. Schema, backup, and compatibility

- First Markdown export of current fields needs **no schema change**.
- No new tables, columns, overlay versions, or portable-format bump.
- Backup continues to carry events, calendars, orders, anchors, scenes, and evidence. Chronology Markdown/CSV is not a restore source.
- Older backups and current restore stay on SL2-007 rules.
- Living World Profile `calendar_date` fields stay adjacent date storage, not a second event store, and are out of this export.

## 10. Out of scope

- Implementation, schema, Help/label/`PROGRESS.md` edits, governance updates.
- Manuscript compile, PDF, DOCX, EPUB, wiki, World Portal, dictionary, map image, Weave breakdown, or backup-format work.
- Inferring dates or order from manuscript, series, Weave, or calendar-view layout.
- Inventing unknown dates.
- Event Trash, durations, precision, recurrence, multiple calendars, histories, causal links, travel time, event profiles, saved views (TPCE gaps that need later persistence or other packages).
- A3 knowledge writes or spoiler-engine changes.
- Series-wide shared events.
- Calendar-definition export, unless a later decision adds it.
- CSV in the first slice.
- Treating this specification as acceptance or as implementation authorization.

## 11. Recommended first later implementation slice

**TPCE-S1c current-book Markdown chronology export**, hosted on Story timeline, after this specification is accepted and a separate implementation authorization is issued.

Bounded contents:

- Read-only Markdown download of the current book's saved Story timeline data.
- Reuse GET download headers, filename helpers, Story timeline header, and advisory Help.
- Preserve unknown dates, recorded order edges, and five-order labels.
- No schema change.
- No CSV.
- No series export.
- No backup-format change.
- Help, labels, and `HELP_ROUTES` updated in that same later change, because Help documents implemented behavior only.

CSV and series chronology export stay later optional slices.

## 12. Unresolved author decisions

These stay open. They do not authorize implementation.

1. Whether the first Markdown slice exports **all drafts** (recommended) or honours the timeline `draft` query.
2. Whether current list filters (planned, time, era, linked character/place) affect export, or export always uses the saved book (recommended: saved book).
3. Whether evidence excerpts and pinned revisions are included, omitted (recommended for the first slice), or offered as an explicit opt-in.
4. Whether advisory warnings, heuristic ages, and board lanes appear in the file (recommended: omit from the first slice).
5. Whether a calendar-definition appendix is part of TPCE-21 export, or date formatting alone is enough for the first slice (recommended: format dates; defer calendar appendix).
6. Whether unavailable/trashed linked places or manuscript records are listed with an unavailable mark (timeline currently keeps them) or omitted.
7. Exact download path, control label, and filename, within the Story timeline owner.
8. Whether Markdown includes stable ids (recommended: yes, for recovery cross-check) or titles only.
9. CSV column set, single file versus zip of tables, and whether CSV ships with Markdown or later.
10. Whether series chronology export waits until after current-book Markdown, and whether it is Markdown, CSV, or both.
11. Whether planned events are included by default (recommended: yes, marked planned).
12. How later Help and labels will be lead-reconciled with other World/timeline work.
13. Whether dedicated chronology export needs a nearer functional priority. Backlog open question 7 remains a sequencing question; t332u authorized specification only.

## 13. Acceptance notes for a later implementation

These notes are unverified. They apply only after a later implementation authorization.

- Story timeline remains the host. No competing chronology store.
- Markdown matches saved `StoryEvent`, calendar, order, place, anchor, and revelation rows.
- Unknown dates stay unknown. Incomplete structured dates stay incomplete.
- Manuscript order, story-time anchors, and revelation are labelled separately from occurrence.
- Listing sequence is not described as a total order.
- Backup remains the recovery path.
- No schema or portable-format change.
- Isolated tests use invented fixtures. Author database stays closed.

## 14. Blockers

- Implementation remains unauthorized. This specification is not an implementation gate pass.
- This specification is not accepted until the author accepts it.
- Shared-file overlap with other World/timeline/Help work would need lead reconciliation before a later implementation.
- Series export stays blocked on confirmed-membership listing rules and a later slice authorization.
- CSV stays blocked on a later format authorization.
- A3 knowledge chronology stays out until accepted A3 contracts say otherwise.

No source, schema, or data blocker prevents accepting this specification as a document. The author database was not opened. Ports 2112, 2154, and 2156 were not used.

## 15. Confirmation

This specification was prepared in the isolated worktree only. It does not change application source, Prisma schema, Help, labels, governance records, or the author database.
