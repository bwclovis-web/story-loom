# Reference connectivity UX

Approved 2026-12-05 with Master Development Backlog v3.1. This is a prioritization and UX specification for work already inside Architecture v1.0. Architecture v1.0 stays locked. All 134 ADRs stay approved. All 41 SL2 packages stay in the backlog. A0 remains the current increment.

This document does not authorize implementation, application edits, schema changes, or data migration.

## Owner

SL2-018, Reference pickers and embedded views, is the owner. v3.1 promotes it from P2 to P1. Its minimum usable slice is A2. Advanced embedded reference views and previews stay B2.

Related packages keep their own work:

| Package | What it still owns |
|---|---|
| SL2-026 | Reference workspace reconciliation. The workspace hosts the SL2-018 controls (ADR-112). |
| SL2-028 | Navigation and design-system consistency. Connectivity controls use the shared system (ADR-119). |
| SL2-029 | Keyboard interaction and accessibility verification, including the A2 picker and its related controls (ADR-119). |
| SL2-037 | Structured relationship entities. Participant-aware relationship arcs and other comprehensive semantic relationships stay B1. A2 simple links do not include those arcs. |
| SL2-002 | Weave. A4 integrates the shared picker into Weave (ADR-005, ADR-113). |
| SL2-003, SL2-004, SL2-010 | A3 history-aware context and knowledge boundaries (ADR-051, ADR-096). |
| SL2-039 | A5 dependency-aware reference refactoring (ADR-030). |
| SL2-008 | Structured glossary and terminology, still part of A-G11 and outside this picker slice. |

The writing companion's A6 previews and pins stay on the existing writing workspace (ADR-111). C1 optional relationship graph visualization stays on the existing relationship graph. Which of SL2-020 and SL2-023–SL2-027 presents that graph is unresolved.

## Locked constraints the UX reuses

- One authoritative record identity: `Record.id`. Series or book ownership stays independent of availability (ADR-002, ADR-007). Availability is not knowledge and is not AI permission.
- Series-shared World references keep one id and a home project. Book and series availability continues through `resolveAvailableReference` / `resolveAvailableImage` in `src/server/services/seriesBibleService.ts`.
- Automatic mentions are computed on read from saved text in `src/writing/crossRefs.ts`. They are not stored and they are not written back into prose.
- Explicit manuscript links are `RecordLink` rows through `src/server/services/linkService.ts`. A link is not revisioned content. Adding or removing one is audited and does not unlock protection. Current links run from a chapter or scene to a standalone reference.
- Explicit World relationships are `RecordRelation` and `PlaceRelation`, with `book` or `series` scope. Moving a card or pin does not create them.
- Canon is never inferred from a link, a mention, a picker selection, or a preview.
- Protected manuscript text still changes only through the existing unlock or manuscript-scope package path. Inline insertion into protected prose uses that path.
- Rename of a title or alias does not silently rewrite prose. Textual mention updates stay on the author-reviewed preview in `src/server/services/recordRenameService.ts`.
- No graph database. The existing in-app graph model is `src/world/relationshipGraph.ts` and `src/server/services/relationshipGraphService.ts`.
- Shared UI: `Button` and `ButtonLink` from `@/components/ui/Atoms/Button`, `HelpPopover`, design tokens, and the project header already on the page. Cards stay the default reference presentation and list stays secondary (ADR-112).

Existing surfaces to extend, rather than replace with a second connectivity system: `ReferenceWorkspace`, `ReferenceInspector`, `ReferenceView`, `WorldReferencePreview`, `MentionedByPanel`, `listMentionedBy`, `searchService` title and alias matching, and `aliasesOf`. `PdfReferencePicker` and `ReferenceTaxonomyPicker` keep their current jobs. A2 does not require those specialized pickers to be rebuilt. A later increment may point their record selection at the shared picker.

`listMentionedBy` already returns a mixed inbound set, and `MentionedByPanel` labels each kind. A2 presents automatic mentions and explicit links as separate groups so the labels are not the only distinction.

## A2 minimum

These capabilities are required for the SL2-018 minimum slice and for author-readiness gate A-G11. Source that already exists is reuse material. It is not a pass of A-G11.

### Reusable reference picker

One record picker for choosing an available reference. Callers supply the current project, the allowed record types, and what happens on selection. The picker returns `Record.id`. Display text is resolved from the selected record at read time.

The picker shows title, record type, relevant category, and book or series home when those differ from the current book. It uses the shared button, focus, and popover patterns (SL2-028, ADR-119).

### Simple stable record-to-record links

An explicit link binds two existing records by id. It survives rename, and it does not revise either record's prose.

A2 uses the stores that already exist:

- Chapter or scene to reference: `RecordLink` through `linkService`. The source is a manuscript record.
- Character, organization, or place to another such record: `RecordRelation`, including the existing `custom` label for a simple association. `isRecordRelationEndpoint` currently allows `character_dossier` and worldbuilding records whose kind is `organization` or `place`.
- Place to place: `PlaceRelation` (`part_of`, `flows_into`, `governed_by`).

Those rules do not yet represent a simple link between two other reference records, or a reference-to-reference link when no manuscript exists and the records fall outside those endpoints. A2 still requires that capability. A later authorized implementation widens the existing relationship rules. It does not add a table, a semantic kind catalogue, or the comprehensive model owned by SL2-037. Until that implementation is authorized, the gap stays open. This amendment does not close it.

### Inline reference insertion

The author inserts a chosen reference from the picker into the field or editor they are using. The insertion is an author edit. In manuscript prose it follows the normal save path, including protection. The stored explicit association, when the author creates one, uses the record id. A later rename refreshes resolved labels and does not by itself rewrite the prose.

### Basic contextual previews

A preview identifies the record the author is about to select or has selected: title, type, aliases, category, book or series availability, and a short excerpt of the current body. It reuses `WorldReferencePreview` and the `ReferenceInspector` overview. A2 previews show the current record. They do not resolve history, knowledge boundaries, or read-through embedded values.

### Incoming and outgoing backlinks

Outgoing lists explicit links from the open record. Incoming lists explicit links to the open record. Computed mentions, scene locations, story events, Weave beats, map pins, and board cards may appear nearby and carry their own labels. Mention groups and explicit-link groups stay separate. Backlinks are available from the reference workspace and from the picker preview.

### Search

Picker search matches title, alias, and relevant category within records available to the current book. Alias matching reuses `aliasesOf`. Category matching reuses the current taxonomy and World category labels. This is the picker's find behavior. The command palette and global discovery stay with ADR-117.

### Record identity disambiguation

When titles or aliases collide, each row shows type, category, and book or series home so the author can tell the records apart before selection. Selection binds `Record.id`, including when the visible title is shared with another record.

### Keyboard accessibility

The picker, insertion, preview, and backlink lists open, move, select, and dismiss from the keyboard. Focus is visible, controls have accessible names, and Escape closes a picker or preview and returns focus to the control that opened it. Status is not conveyed by colour alone. Motion follows the existing reduced-motion behavior. SL2-029 owns verification. ADR-119 names WCAG 2.2 AA as a target. This specification does not claim conformance.

### Rename-safe references

Explicit links and picker selections address `Record.id`. Changing a title or alias updates labels resolved from that id. It does not drop the link and it does not silently edit manuscript or reference prose. Automatic mentions are recomputed from current titles and aliases. A mention that no longer matches remains ordinary text until the author accepts a rename preview.

### Pre-manuscript operation

The picker, simple reference-to-reference links, previews, search, disambiguation, and backlinks work when the project has no chapters, scenes, or drafts. They do not require a manuscript selection, a beat, or a writing-desk pin.

### Mentions and explicit links

An automatic mention is a `crossRefs` match against saved text. It is computed, unstored, and not an author-chosen relationship. An explicit link is an author-chosen row (`RecordLink`, `RecordRelation`, or `PlaceRelation`). It is stored, audited, and id-based. The interface names both. Creating a mention does not create an explicit link. Creating an explicit link does not rewrite prose into a mention.

### Book and series availability

The picker, previews, search, and backlinks list a reference only when it is available to the current book: a book-local reference in this project, or a series-shared reference resolved from its home. Book-scoped relationships from another book stay hidden. Series-scoped relationships appear when both endpoints are series-shared. The home book is labeled when it is not the current book. A standalone book with no series still uses the picker and links (ADR-004).

## Later delivery

| When | Capability | Where it lives |
|---|---|---|
| A3 | History-aware context and knowledge boundaries | SL2-003, SL2-004, SL2-010. Previews and links then respect narrative history and knowledge limits. A2 previews stay current-state only. |
| A4 | Shared reference picker inside Weave | SL2-002. Weave does not grow its own picker. |
| A5 | Dependency-aware reference refactoring | SL2-039. Extract, split, merge, move, and replace keep survivor ids, preview dependencies, and preserve explicit links. |
| A6 | Reference previews and pins in the writing companion | ADR-111 writing desk and persistent link pins. A6 uses the A2 preview and picker. |
| B1 | Comprehensive semantic relationships, including participant-aware relationship arcs | SL2-037. Typed relationship meanings, shared participants, and directional perspectives beyond the current simple rows. The profile editor is SL2-040. A2 simple links stay in the SL2-018 minimum slice. |
| B2 | Advanced embedded reference views and previews | SL2-018 advanced slice. ADR-052 read-through embedded values, without a second copy of the source record. |
| C1 | Optional relationship graph visualization | Existing relationship graph. Optional. Milestone A does not require it. The edge families already distinguish `link` and `mention`. |

Participant-aware relationship arcs are B1 work on SL2-037, specified in [../../development/MASTER-BACKLOG.md](../../development/MASTER-BACKLOG.md). A2 continues to use simple `RecordLink`, `RecordRelation`, and `PlaceRelation` links. A2 does not add shared multi-participant arcs, directional perspectives, or collective dynamics. This boundary does not change the backlog version or authorize implementation.

## Acceptance

A-G11 in `docs/development/AUTHOR-READINESS.md` includes this A2 minimum together with essential terminology. The gate stays Unverified until recorded runtime evidence exists. The acceptance register records the requirement reconciliation and does not treat this document as a pass.
