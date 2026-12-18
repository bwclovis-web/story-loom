# A1 series workspace design

Status: approved design requirements for A1-WP5 and A1-WP6 only. Approval date: 2026-12-18. Reviewer: author.

This file is subordinate to the approved architecture and to `docs/development/CURRENT-INCREMENT.md`. It is not an ADR, not a backlog entry, and not an implementation authorization. D0 stays open. The rest of the D1 design program stays unauthorized. A1-WP4 Phase A was accepted on 2026-12-18. That acceptance does not complete A1-WP4, does not turn `WORDLY_SERIES_MEMBERSHIP_READER` on for the authoritative application, and does not authorize A1-WP5 or A1-WP6. This file does not certify A-G01 through A-G16.

The interface name remains Story Loom. The commercial name is unresolved.

## Authority

| Source | Role |
|---|---|
| ADR-001 through ADR-012, ADR-108, ADR-109, ADR-118, ADR-119, ADR-120, ADR-122 | Approved architecture. This file does not amend them. |
| `docs/development/increments/A1-WP1-AUTHORIZATION.md` | C1–C5 and D1–D7. D4 defers publication order. D5 refuses duplicate non-null positions and requires an atomic reorder. D7 keeps the Narravell shell out of A1. |
| `PROJECT_RULES.md` | Live data contract. This file does not amend it. While `WORDLY_SERIES_MEMBERSHIP_READER` is off, `seriesName` remains the sibling key. Membership is not shared-reference availability. |
| Design Bible v0.9 | Cited design statements do not override ADRs. SD-V002, SD-NAV002, and SD-A002 stay future shell objectives. |
| `docs/design/ARCHITECTURE-RECONCILIATION.md` | Not adopted. ADR-108, ADR-112, and ADR-115 stay as approved. |

## Approved boundaries

- Keep the current library, `LandingHeader` / `ProjectPageHeader`, and `GlobalNav` during A1.
- Keep the four-environment shell and the six-region Creative Workbench as future work that needs its own reconciliation and implementation authorization.
- Keep Series and book navigation inside the current architecture.
- A standalone book does not require Series membership.
- An empty Series may be displayed. Displaying it creates no manuscript content.
- Designation stays on Upgrade this project.
- Series position is independent of designation, publication order, chapter order, and story chronology.
- Order controls are Place at end, Move earlier, and Move later, plus an explicit correction for an invalid legacy position.
- Do not infer positions from titles, labels, legacy sort, or chapter order.
- Series lifecycle, ownership transfer, and detachment stay in A1-WP7.
- Series Weave and publication order stay excluded.
- Membership and shared-reference availability are not described as the same thing before A1-WP4 is authorized and verified.
- A control appears only when the action exists. Unimplemented actions are omitted, not shown as disabled or forthcoming.

## Scope

Later implementation of A1-WP5 and A1-WP6 may cover only:

- Library selection of a confirmed series, without removing workspace grouping or a standalone book.
- One series overview: member books, order, designation display, and links to each book's existing Write, Weave, World, and Assistant routes.
- Author-set series position, including the legacy-position rules below.
- Series name, book designation, and shared-reference home on the current header and the current shared-record surface.
- Empty, pre-manuscript, loading, error, and unavailable states for those surfaces.

Packages named by the A1 scope plan: SL2-001, and the control and keyboard slice of SL2-028 and SL2-029. SL2-002 is A4 and is out of scope.

A1-WP6 depends on A1-WP4. A1-WP5 depends on A1-WP4. Neither dependency is authorized here. Accepted A1-WP1, A1-WP2, A1-WP8a, A1-WP3, and A1-WP4 Phase A do not authorize these packages, do not migrate `prisma/dev.db`, and do not certify the author-readiness gates. Phase A leaves the membership reader off for the authoritative application.

### Exclusions

| Item | Treatment |
|---|---|
| Narravell shell, six-region layout, Workbench host, theme families | Do not build. |
| Reader switch from `seriesName` to membership | A1-WP4. Do not claim membership is sharing before that package is authorized and verified. |
| Publication order | No column, control, or sort. |
| Fictional chronology | No control. |
| Series Weave, plot grid, beat sheet | Link only to each book's existing Weave. |
| Ownership editor, transfer, detach, convert, series rename, series trash, series delete | A1-WP7. No control. An empty series is read-only. |
| Reference picker, backlinks, series dictionary, series maps, series boards | No series-level create or index. |
| Command palette and global discovery | No control. |
| `Record.position` | Untouched. Book order stays the existing chapter and scene order. |
| Canon, protection, prose, revisions | Untouched. `mutationService` stays the prose writer. |
| A database constraint that would reject stored legacy positions | Separate migration authorization. Not part of this design. |
| Authoritative database migration | Not part of this design. |

## Series overview route

Approved path: `/workspaces/[workspaceId]/series/[seriesId]`.

The page loads a series only when `Series.workspaceId` equals the workspace id in the route. Any other series is not found. The series id is `Series.id`. Existing book routes, project ids, deep links, and access boundaries stay. This file does not add the route.

Project pages keep one `h1` inside `LandingHeader`. The overview is a workspace page, like the accepted series mapping page: `Breadcrumbs`, then one `h1` for the series name. It does not mount a project header beside that `h1`, and it does not use a book cover as the series identity.

## Series position

### Values

| Stored value | Meaning |
|---|---|
| Integer of 1 or greater | Valid assigned position. The first assigned position is 1. |
| Null | Unpositioned. More than one null in a series is allowed. |
| `0` or any negative integer | Invalid legacy position. It stays stored until the author corrects that book. |

Valid positions sort ascending and are the series order. Unpositioned books are a separate visible group after that order. Invalid legacy positions are a separate visible group after the unpositioned group. A `0` or a negative number is not sorted as a series position.

Within the unpositioned group, and again within the invalid group, order by `bookName`, then `Project.title`, then `Project.id`. Do not use `Record.position` or story events as a sort key.

Each valid row shows its stored integer with the existing position wording. Each unpositioned row says that series position is not set. Each invalid row says that the stored value is an invalid legacy series position and shows that stored value. The difference is text on the row, not color alone, and not only a group caption. None of these rows is hidden, collapsed, or moved to another page.

### What must not happen on read, render, or restore

Do not convert, renumber, or discard a legacy value because a page opened, a backup restored, or a list rendered. Do not backfill nulls. Do not assign positions from titles, labels, designation, legacy display order, or chapter order. Do not renumber other books when one book is corrected.

### Writes, when WP5 is separately authorized

Ordering writes update `SeriesMembership.seriesPosition` only, in one transaction, through the assignment writer or the successor named in that authorization. No other column on the affected rows changes. No unrelated membership row changes. The write does not change `bookName`, `Project.title`, `seriesName`, `assignmentRevision`, `worldScope`, `Record.position`, story events, revisions, canon, protection, links, images, or drafts. The audit entry is a membership move, not `record.move` and not a content revision. Imports, change packages, the assistant, and the MCP adapter do not call it.

| Control | Who sees it | Effect |
|---|---|---|
| Place at end | A null position only. | Sets that row to 1 when the series has no valid position, otherwise to one greater than the highest valid position. One book per activation. |
| Move earlier / Move later | A valid position only. | Exchanges that position with the neighboring valid position in one transaction, so the unique index stays valid. Disabled at the ends of the valid order. |
| Correct this book's series position | An invalid legacy position only. | The author explicitly assigns the next valid end position, using the same end rule as Place at end. Only that row's stored value changes. |
| Designation | Every member row. | Link to the existing Upgrade this project page. The series page has no second designation field. |

A new ordering operation rejects `0`, a negative number, and a duplicate assigned position. The transaction writes nothing. A stale row, or a project that is no longer in the series, is refused the same way.

On 2026-12-18 the author approved a narrow SQLite clarification. Atomicity takes precedence over the earlier single-statement wording. SQLite cannot swap two unique non-null positions in one `UPDATE`. Move earlier and Move later therefore park one of the two rows at null, write the neighbor, then write the parked row, all inside one transaction. No independently committed intermediate state is allowed. A failure rolls the whole transaction back. The existing uniqueness constraint stays. No schema migration is added. The writer does not park a row at `0` or a negative value. No other design or architecture decision changes.

On 2026-12-18 the author approved four A1-WP6 presentation decisions. Designation and series position appear as subordinate information after the page `h1`. The book title is not repeated when the stored designation is identical. Designation, position, publication order, and chronology stay independent. A series crumb is added only where a member project page already has breadcrumbs. Pages without breadcrumbs do not gain a mandatory trail. Where the existing header allows it, the series eyebrow links to the series overview. Library member rows show compact designation and series position, without repeating an identical title, and they do not show ordering controls. A live empty series appears in the library with an overview link and the zero-book state. No lifecycle control is added. No other design or architecture decision changes.

Move earlier and Move later are not offered on a null row or an invalid row. Place at end is not offered on an invalid row. Correction is not offered on a valid or null row. There is no bulk control that copies the current display order into positions.

### Schema and backup compatibility

The WP1 column is a nullable integer. The unique index on `(seriesId, seriesPosition)` refuses a repeated non-null value. SQLite treats nulls as distinct. The migration does not reject `0` or a negative integer. No schema change is required to store a valid position, and this design does not add a check constraint.

Format version 2 already carries `seriesPosition` as an integer or null. Recovery of a historical `0` or negative value must keep succeeding. Do not tighten backup validation in a way that rejects those historical values. A version 1 restore still does not invent membership or positions. WP5 does not add a backup format version.

A later database constraint that would reject legacy rows needs its own migration authorization. It is not part of WP5 or WP6.

## Screens

Copy for new or changed labels lives in `src/ui/labels.ts`. Buttons are `Button` or `ButtonLink`. Trails are `Breadcrumbs`. Quiet empty copy uses `EmptyState`. Blocking explanations use `Banner`. Tokens already in the library and banner styles are sufficient: `--color-text`, `--color-text-muted`, `--color-surface`, `--color-border`, and `--color-focus`. No new token, dependency, dialog system, or drag library.

### Library and series selection

The library keeps its current title, featured manuscript, workspace groups, example disclosure, open action, rename, cover, trash, and new manuscript. New manuscript does not create membership.

When a workspace has confirmed memberships, each confirmed series name is a link to the overview, and that series' live books are listed under it. Standalone books stay in the workspace list. A "Standalone" heading appears only when that workspace also has a confirmed series. A workspace with no confirmed series looks as it does now. A stored `seriesName` without membership does not become a series group.

A trashed series is not selectable. Trashed projects stay out of the live list. If the series tables are absent, series groups are hidden and the existing mapping link remains. That link already refuses to migrate the database. A failed membership read does not invent a series group.

The series link's accessible name includes the series name and the workspace name. Open keeps the manuscript title for assistive technology. Rows follow the existing library container query and the existing narrow library padding. Open stays visible.

### Series overview and book collection

Breadcrumb: Your writing, then the workspace name as text, then the series name. There is no workspace home route to link. The only `h1` is the series name. One scope line may give the workspace name and the member count. It is not a second title.

The book list is one `h2` and one `ul` on this page. Each row has the mini `BookCover`, project title, designation or the existing unset-designation wording, the position text for its group, chapter and word counts, and links to that book's Write, Weave, World, and Assistant routes. Read and export stay on the book's existing project tools. The overview does not add or remove them.

Chapter count zero is a real count and the row still links. A count that could not be read is omitted, not shown as zero. The list does not link to chapters.

Also on the page: the existing mapping link for this workspace. Not on the page: rename, trash, delete, transfer, detach, publication order, series Weave, new reference, and new book.

Unknown series, a series in another workspace, and a trashed series are not found. Missing series tables use the existing mapping explanation that nothing will be migrated. A membership whose project is missing or trashed is omitted, with a sentence that the book was not deleted, and the mapping page remains the place that lists inactive projects.

### Designation and ordering

Designation is `Project.bookName`. The project title is not rewritten to match it. Editing designation uses Upgrade this project. Until A1-WP4, that existing flow can still change `seriesName`, and sharing still follows `seriesName`. The series page must not call the upgrade field "series position."

Ordering controls are the table in "Writes" above. They use visible text, at least the existing small button size, and wrap under the title on a narrow library row. They are not icon-only and not hover-only. After a successful action, focus returns to the same book's equivalent control and a polite live region repeats the resulting position text. After a refusal, focus moves to the banner. Nothing is reordered optimistically.

### Context

On a project page the order stays: existing breadcrumbs, cover, eyebrow, the page `h1`, then at most one designation line. The designation line is omitted when `bookName` is null. It is not an `h1`.

Before A1-WP4 is authorized and verified, the eyebrow remains the current rule: trimmed `seriesName`, otherwise the workspace name. The overview must not say that membership replaced that label. After that package is authorized and verified, a member shows the Series name, and a project with no membership shows the workspace name even if a legacy `seriesName` remains. A series crumb to the overview is added only for a member, and only after that reader switch.

Where a reference applies stays the existing control: Unassigned, This book, or Whole series. That control does not create membership and does not grant manuscript access. Draft selection stays on the book. Series navigation does not set assistant retrieval scope and does not mutate canon.

### Shared references

Keep `SeriesSharedRecord`. The sibling view leads with the existing home banner, type, canon badge, and home label. Edit in the home book uses the existing home href. There is no series reference library and no "new series reference" or "move to series" control. A book-local reference does not get the series banner. An unavailable shared reference keeps the existing unavailable sentence. One `Record.id` stays on its home project. `worldScope` is availability, not membership.

Before A1-WP4 is authorized and verified, sharing follows `seriesName`. An overview that lists memberships must say that sharing follows the stored series name. It must not call that list the set of shared references.

### Standalone books

A project with no membership opens Write, Weave, World, and Assistant with no series form and no convert action. The library row is not wrapped in a series group. The mapping review stays optional and writes nothing until the author confirms it on that existing page.

### Empty series and pre-manuscript books

An empty series shows the series name, one empty explanation, the library crumb, and the mapping link. It does not offer create, add book, rename, trash, or delete. Creating a manuscript stays on the library and does not join a series by itself.

A book with zero chapters remains in the collection and keeps its route links. A book with no World references uses that book's existing empty World copy. The series page does not add a second reference library.

## Preserved author state

Series and book navigation do not add a preference store and do not clear the current one.

| State | Rule |
|---|---|
| `wordly-project` | The overview does not write it. Opening a project route may update it through the existing shell. |
| `wordly-write-draft`, `defaultReadingDraftId`, `defaultExportDraftId` | Unchanged by navigation and by a position write. |
| `wordly-layout` and the open chapter or scene URL | Series links push a history entry. They do not replace the open record URL. Back returns to it. |
| `wordly-writing-session`, `wordly-nav`, `wordly-hub-view`, `wordly-maps-view`, `wordly-onboarding` | Not rewritten. |
| World filter query | A link to `/world` does not add or strip a filter. Back returns to the filtered URL. |
| Workspace | The overview shows only the route's workspace. It does not move a book or a series across workspaces. |

## Reusable components

The book list, the order controls, and the designation line are presentational. They take data and hrefs. They do not import the database, the shell, or a theme family. A later Workbench may mount them. This design does not build that host and does not change the design system.

| Component | Does | Does not |
|---|---|---|
| Book list | Renders rows from props, including a null position and an invalid legacy value. | Open the database, create a series, or choose a theme family. |
| Order controls | Place at end, Move earlier, Move later, and the explicit legacy correction, with disabled ends and accessible names that include the book title. | Drag, infer a position, or offer publication order. |
| Designation line | Shows `bookName`, or nothing when it is null. | Become a second `h1`, edit designation, or call membership availability. |

`"use client"` belongs only on a file that needs a browser hook. Buttons, covers, empty states, and banners are the existing components. New labels go in `labels.ts`.

Also reuse `LibraryHome`, `LandingHeader`, `ProjectPageHeader`, `GlobalNav`, `ProjectNav`, `SeriesMappingPreview`, and `SeriesSharedRecord`. Do not add a Series item to `GlobalNav`. Do not copy mapping confirm onto the overview. The world-scope control stays the control the record form already uses.

## Acceptance criteria for a later implementation

Automated checks use invented fixtures. They do not reset or seed the authoritative database.

- A workspace with one confirmed series of two books and one project without membership renders one series link and three openable manuscripts. No membership renders no series group. A `seriesName` without membership does not create a series group.
- The overview renders Write, Weave, World, and Assistant hrefs for each member and no series-weave, series-world, or series-assistant path. It has no rename, trash, delete, transfer, detach, publication-order, or new-series-reference control.
- A series in another workspace, and a trashed series, are not found.
- Positions 2 and 1 render in that order. Null rows follow in `bookName`, title, id order and say that position is not set. A stored `0` or negative value follows in its own group, shows the stored value, and is named as an invalid legacy position. Rendering writes nothing.
- Place at end on a null row, and correction on an invalid row, write only that row's `seriesPosition`. Move earlier and Move later exchange two valid positions in one transaction. `bookName`, title, `seriesName`, `assignmentRevision`, revision count, protection, draft ids, and chapter position stay unchanged. A duplicate, zero, or negative write throws and leaves every row unchanged.
- A standalone project has a Write href and no series form. An empty series has no create, trash, or delete control. A member with zero chapters still has World, Weave, and Assistant hrefs.
- A sibling shared reference renders the home banner and the home edit href for the same record id. Header copy does not call membership "Whole series."
- A version 2 backup that contains `0`, a negative position, and null still restores those stored values. Validation does not reject the file for those positions.
- Help's route check is updated only if Help cites the new route.

Manual checks use disposable data, not the authoritative manuscript.

- Keyboard path from the library to the series, to World, and back. Repeat on a narrow library layout.
- Reorder a valid pair, reload, and confirm chapter order and a revision count are unchanged.
- Leave a stored `0` visible, then correct it only by the explicit control. Confirm restore of a backup still returns the historical value when that control was not used.
- Open a standalone book without a series step. Open an empty series and a chapterless book without creating a project, membership, or chapter.
- A round trip leaves the draft cookie, the layout cookie, and a World filter query unchanged.

These checks can later contribute evidence toward the shapes of A-G03 and A-G16. They do not certify those gates.

## Not authorized

Implementation, schema changes, migrations, database writes, route code, design-token work, and pushes are not authorized by this file. The design-approval sentences are recorded in `docs/design/D0-SPECIFICATION.md` and `docs/development/CURRENT-INCREMENT.md`. Those sentences do not authorize implementation.
