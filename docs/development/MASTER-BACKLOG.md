# Master Development Backlog v3.1
Approved 2026-12-05. Amended 2026-12-05 (v3.1): documentation-only prioritization and reference-connectivity UX refinement. Architecture v1.0 stays locked. All 134 ADRs and all 41 SL2 packages remain. Retain SL2 IDs. A denotes bounded slices, not full package completion. P0 critical, P1 important, P2 advanced, P3 maturity. SL2-015 promoted to P0; 028 and 029 to P1; 018 promoted to P1 in v3.1. SL2-018's minimum reference-connectivity slice is A2; its advanced embedded views remain B2. See [ROADMAP.md](ROADMAP.md) and [../architecture/ux/REFERENCE-CONNECTIVITY.md](../architecture/ux/REFERENCE-CONNECTIVITY.md). This amendment does not authorize implementation, schema changes, data migration, A0.2 execution, or A1.

| ID | Package | Priority | Milestone |
|---|---|---|---|
| SL2-001 | First-class series identity and management | P0 | A |
| SL2-002 | Series Weave and unified narrative planning | P0 | A/B |
| SL2-003 | Unified authority, claims and knowledge | P0 | A/B |
| SL2-004 | Narrative histories and context resolution | P0 | A/B |
| SL2-005 | Author rewrite and manuscript lifecycle | P0 | A |
| SL2-006 | Character foundations and identity variants | P0 | A |
| SL2-007 | Migration, backup and compatibility | P0 | A/B/C |
| SL2-008 | Structured glossary and terminology | P1 | A/B |
| SL2-009 | Mysteries, clues, evidence and revelations | P1 | A/B |
| SL2-010 | Knowledge acquisition and transfer | P1 | A/B |
| SL2-011 | Cross-book chronology and historical states | P1 | A/B |
| SL2-012 | Shared evidence and planned-versus-written comparison | P1 | A/B |
| SL2-013 | Narrative obligations and unresolved threads | P1 | A/B |
| SL2-014 | Character dossier conversion and validation | P1 | A/B |
| SL2-015 | Unified contextual intelligence and assistant controls | P0 | A/B |
| SL2-016 | Context budgeting and large-project analysis | P1 | A/B |
| SL2-017 | Structured collection editors | P2 | B |
| SL2-018 | Reference pickers and embedded views | P1 | A/B |
| SL2-019 | Calendar and story-point pickers | P2 | B |
| SL2-020 | Advanced reference presentation | P2 | B/C |
| SL2-021 | Author-reviewed profile completion | P2 | B |
| SL2-022 | World-context management | P2 | B |
| SL2-023 | Character arc visualization | P2 | B/C |
| SL2-024 | Pacing and movement visualization | P2 | C |
| SL2-025 | Character journey visualization | P2 | C |
| SL2-026 | Reference workspace reconciliation | P2 | A/B |
| SL2-027 | Visual Loom, Maps and Boards reconciliation | P2 | C |
| SL2-028 | Navigation and design-system consistency | P1 | A/B |
| SL2-029 | Keyboard interaction and accessibility | P1 | A/B/C |
| SL2-030 | Onboarding and author readiness workflows | P2 | A/B |
| SL2-031 | Large-project performance validation | P3 | A/C |
| SL2-032 | Desktop installation and packaging | P3 | C |
| SL2-033 | Publishing and compilation QA | P3 | A/C |
| SL2-034 | CI and release automation | P3 | A/C |
| SL2-035 | PWA feasibility | P3 | C |
| SL2-036 | Bounded agentic author workflows | P3 | C |
| SL2-037 | Structured relationship entities | P1 | B |
| SL2-038 | Configurable profile definitions | P1 | A/B |
| SL2-039 | Author-reviewed reference refactoring | P1 | A/B |
| SL2-040 | Character development workspace | P1 | B |
| SL2-041 | Structured capabilities and progression | P1 | B |

See ROADMAP.md, ../architecture/ADR-REGISTER.md, and ../architecture/ux/REFERENCE-CONNECTIVITY.md. Runtime completion remains unverified.

## v3.1 reference-connectivity reconciliation

SL2-018 owns the reusable reference picker, simple stable record-to-record links, inline insertion, basic contextual previews, incoming and outgoing backlinks, and the later advanced embedded views. Priority is P1. The minimum slice is A2. Advanced embedded views stay B2.

SL2-026 remains reference workspace reconciliation (P2, A/B). The reconciled workspace uses the SL2-018 picker, links, previews, and backlinks (ADR-112). Workspace reconciliation stays in SL2-026.

SL2-028 remains navigation and design-system consistency (P1, A/B). Reference-connectivity controls use that shared system (ADR-119).

SL2-029 remains keyboard interaction and accessibility (P1, A/B/C). Keyboard access is an A2 acceptance condition of the SL2-018 minimum slice and is checked under SL2-029. ADR-119's WCAG 2.2 AA target stays unverified.

SL2-037 remains structured relationship entities (P1, B). Comprehensive semantic relationships stay B1. A2 simple links are the SL2-018 slice and reuse the current `RecordLink`, `RecordRelation`, and `PlaceRelation` behavior. Current relationship endpoints do not cover every reference-to-reference link; that open boundary is recorded in the UX specification and does not add a package or a store.

Later reference-connectivity phases stay on packages that already exist: A3 history and knowledge boundaries on SL2-003, SL2-004, and SL2-010; A4 Weave integration on SL2-002; A5 dependency-aware refactoring on SL2-039; A6 writing-companion previews and pins on the existing writing workspace (ADR-111); C1 optional relationship graph visualization on the existing relationship graph. The exact C1 visualization package among SL2-020 and SL2-023 through SL2-027 is unresolved and is not split into a new package by this amendment.

## Participant-aware relationship arcs

Approved by the author on 2026-12-17 as a documentation-only refinement of backlog v3.1. The backlog version stays v3.1. Package IDs, priorities, milestones, and the 134 approved ADRs stay as approved. This section does not authorize implementation, schema changes, data migration, or an expansion of A1 or A2. Runtime completion remains unverified.

Development arcs that today live on one character profile stay there until a later authorized increment. This refinement does not convert them.

### Ownership

SL2-037 (P1, B) owns the shared relationship: one relationship identity, two or more participants, institutions as ADR-026 already allows, collective dynamics, and directional perspectives. Comprehensive semantic relationships stay B1. A2 simple links stay the SL2-018 slice.

SL2-040 (P1, B) hosts the relationship editor inside the character profile. The editor names the profile owner, edits each directional perspective separately, navigates by the shared relationship ID, keeps fields optional, and reveals advanced facets progressively (ADR-112, ADR-118). It does not require a numeric relationship score (ADR-039).

SL2-006 (P0, A) supplies stable character identity only. Milestone A acceptance is unchanged. Participants are stable character record IDs (ADR-047). Relationship arcs do not inherit across identity variants (ADR-023). Whenever an arc is created from a character profile, that profile's character is included as a participant.

SL2-018 supplies the later participant picker and the backlink from each participant profile to the same relationship (ADR-052). That use is a B1 consumer. It does not extend the A2 minimum slice or A-G11.

SL2-004 resolves story-point and narrative-history states (ADR-051, ADR-072). SL2-003 and SL2-012 supply authority, evidence, and planned-versus-written comparison (ADR-021, ADR-022, ADR-065, ADR-037). SL2-010 supplies holder-specific knowledge (ADR-033, ADR-066, ADR-067). SL2-037 reuses those packages. It does not create a second history, canon, evidence, or knowledge store.

SL2-023 may later visualize these arcs. It does not own relationship identity, perspectives, or history. Which of SL2-020 and SL2-023 through SL2-027 presents the C1 relationship graph remains unresolved.

### Acceptance criteria

These notes are requirements for a future authorized increment. They are not verified, and they do not move any package into A1 or A2.

Shared relationship:

- Creating an arc from a character profile yields one relationship ID, and that profile's character is a participant.
- The author can add one or more further participants by stable ID. A repeated participant ID is kept once.
- The same relationship opens from every participant's profile.
- Pair relationships and groups of more than two are both valid. Institutions remain valid participants under ADR-026.
- A group has a shared collective dynamic and, separately, directional perspectives between specific participants. The collective dynamic is not copied into a participant's perspective.

Directional perspectives:

- Each perspective names the participant who holds it and the participant or group toward whom it is directed. The profile owner can hold a perspective.
- Facets are optional: feelings, beliefs, trust, desires, fears, misconceptions, unspoken feelings, boundaries, conflicts, relevant knowledge, development milestones, and supporting evidence.
- Perspectives need not match, and one participant may be unaware of another's perspective.
- Unknown, unrecorded, neutral, intentionally unresolved, and not applicable stay distinct (ADR-043, ADR-034). An empty field stays unrecorded. It is not a feeling or a belief.
- Reciprocal feelings, beliefs, attraction, trust, knowledge, and consent are stored only when the author records that direction. Recording one direction does not create the reverse.
- Relevant knowledge and misconceptions belong to the holding participant (ADR-033, ADR-066). They do not transfer to another participant (ADR-067).

History, authority, and existing arcs:

- Historical and story-point-specific perspectives are preserved independently for each participant. An author-reviewed change keeps the earlier state (ADR-051, ADR-072).
- Established canon, a participant's belief, a proposed development, and unresolved information stay distinct. Saving a plan does not establish canon (ADR-021, ADR-022, ADR-065, ADR-037).
- A future conversion of existing profile-local relationship arcs preserves author content, participant identities, feelings, beliefs, history, and evidence.
- Potential duplicate relationship arcs are presented for author-reviewed reconciliation. Existing arcs are not automatically merged, deleted, or overwritten (ADR-026).

Profile editor (SL2-040):

- The editor is available in the character profile and identifies the profile owner.
- Each directional perspective is edited on its own, including the owner's.
- Navigation uses the shared relationship ID.
- Fields stay optional. Advanced facets use progressive disclosure. The editor does not require a numeric score.

## A1-WP7d reference-copying usability

Approved by the author on 2026-12-20 as a documentation-only refinement of backlog v3.1. The backlog version stays v3.1. Package IDs, priorities, milestones, and the 134 approved ADRs stay as approved. All 41 SL2 packages remain. This section does not add a package, authorize implementation, schema changes, data migration, UI-07, or an expansion of A1 or A2. These nine requirements are deferred. The simple-copying slice is accepted and released. These nine requirements remain deferred usability work, and they are not functional release blockers. Runtime completion remains unverified.

The earlier five usability notes were a condensed version of these nine requirements. This section records the nine in full.

### Ownership

A1-WP7d simple reference copying remains the host workflow. Copies keep new record identities, draft canon, destination-project availability, and `reference_copy` provenance (ADR-014). One authoritative source identity stays (ADR-002). Availability stays scoped (ADR-007). Canon is never inferred (ADR-029). Relationships are not independent identity copies (ADR-052).

SL2-018 (P1, A/B) owns reusable reference search by title, alias, and relevant category, and type filtering on the picker. The copy surface may later consume that search and filter behavior. This recording does not extend the A2 minimum slice or A-G11, and it does not replace the accepted picker.

SL2-026 (P2, A/B) remains reference workspace reconciliation. It does not own copy-surface selection, counts, or copy results.

SL2-028 (P1, A/B) owns navigation and design-system consistency for counts, result grouping, result navigation, and responsive presentation (ADR-119).

SL2-029 (P1, A/B/C) owns keyboard interaction and accessibility verification, including later copy-surface keyboard access (ADR-119). ADR-119's WCAG 2.2 AA target stays unverified.

SL2-031 (P3, A/C) owns large-project performance validation for large reference collections on the copy surface.

SL2-039 (P1, A/B) remains author-reviewed reference refactoring (ADR-030). Simple copying with new identities stays distinct from remapping, merge, and survivor-ID refactoring. This recording does not authorize remapping.

UI-07 remains the approved Workbench shell and navigation design direction. Isolated UI-07 design exploration may later be authorized on the design track. Production UI-07 implementation stays unauthorized. Functional presentation stays coordinated with SL2-028 until production UI-07 is separately authorized.

### Requirements

These notes are requirements for a future authorized increment. They are not verified, and they do not move any package into the current release.

| ID | Requirement | Owning packages |
|---|---|---|
| WP7D-COPY-U1 | Search source references by title and alias. | SL2-018 search behavior, consumed later by the copy surface. |
| WP7D-COPY-U2 | Filter by World category, document type and canon status. | SL2-018 for category and document type. Canon-status filtering stays a later copy-surface requirement. |
| WP7D-COPY-U3 | Select all filtered eligible references, including clear selection and deselection behaviour. | Later copy-surface selection. SL2-018 remains the single-record picker and is not rewritten by this note. |
| WP7D-COPY-U4 | Display selected reference counts, destination counts and planned copy counts. | SL2-028 presentation. |
| WP7D-COPY-U5 | Identify existing live and trashed copies in the selected destinations before preview where practical. | A1-WP7d copy remainder (ADR-014 provenance). No existing SL2 package owns this copy-specific identification. |
| WP7D-COPY-U6 | Provide direct navigation to successfully created references. | SL2-028 navigation. |
| WP7D-COPY-U7 | Group successful copy results by destination book. | SL2-028 presentation. |
| WP7D-COPY-U8 | Support large reference collections, responsive layouts and keyboard navigation. | SL2-031 for large collections. SL2-028 for responsive layout. SL2-029 for keyboard navigation. |
| WP7D-COPY-U9 | Align reference-copying presentation with the approved UI-07 design direction. | Isolated UI-07 design exploration may later be authorized on the design track. Production UI-07 implementation stays unauthorized. SL2-028 remains the functional design-system owner until that later production authorization. |

## Character identity, knowledge and narrative context

Approved by the author on 2026-12-20 as a documentation-only refinement of backlog v3.1. The backlog version stays v3.1. Package IDs, priorities, milestones, and the 134 approved ADRs stay as approved. All 41 SL2 packages remain. This section does not add a package, authorize implementation, schema changes, data migration, or an expansion of A1 or A2. It does not interrupt A1-WP7d. Runtime completion remains unverified.

A later documentation amendment on 2026-12-20 raised CHAR-CTX-06 and CHAR-CTX-08 to High priority and expanded those two requirements to field-level inheritance and field-level baseline inspection. A further documentation amendment on the same day recorded the full field-level inheritance contract. The eight CHAR-CTX IDs stay. No CHAR-CTX implementation is authorized. Inheritance must eliminate unnecessary duplication of foundational character information without merging independent character identities.

These requirements extend existing packages. They do not introduce a competing knowledge, chronology, or character-identity model. Locked ADRs stay in force. No locked ADR requires amendment for this recording. One implementation tension needs later author review: an approved series development plan is currently rendered as established profile context. ADR-022, ADR-037, and ADR-065 keep planning intention distinct from realized character state. Approving a plan does not by itself make intended later development current.

### Ownership

SL2-006 (P0, A) owns stable character identity, optional foundations, and identity variants (ADR-023, ADR-024, ADR-044, ADR-045, ADR-046, ADR-047). Parallel-world counterparts remain distinct identities. Ordinary progression stays the same identity.

SL2-003 (P0, A/B) owns authority, claims, and the separation of planned, proposed, and established state (ADR-021, ADR-029, ADR-065). SL2-012 supplies planned-versus-written comparison.

SL2-004 (P0, A/B) owns narrative-history and story-point resolution (ADR-020, ADR-032, ADR-051, ADR-072). SL2-011 owns cross-book chronology and historical states (ADR-056 through ADR-061). Event occurrence, manuscript depiction, and revelation stay independent (ADR-060). Reader knowledge follows selected draft and presentation cutoff, not fictional chronology (ADR-035). Publication order, series order, and fictional chronology stay independent (ADR-006).

SL2-010 (P1, A/B) owns holder-specific knowledge acquisition, persistence, transfer, and retention (ADR-033, ADR-066, ADR-067, ADR-068). Knowledge does not transfer across variants. Series membership and reference availability are not knowledge (ADR-007).

SL2-009 (P1, A/B) owns planned revelation order, mysteries, and reader-facing disclosure (ADR-034, ADR-069). SL2-015 (P0, A/B) applies those boundaries to assistant retrieval and spoiler isolation (ADR-070, ADR-096). The author retains unrestricted access. Reader, character, POV, and assistant contexts receive the applicable boundary.

SL2-038 (P1, A/B) owns configurable profile definitions. SL2-040 (P1, B) hosts later character-development workspace inspection. SL2-014 remains dossier conversion. None of these packages creates a second identity or knowledge store.

A1 remains series workspace and ownership. A2 remains character and reference foundations. A3 remains minimum narrative context and knowledge. These notes do not move any item into the current A1-WP7d release.

### Requirements

These notes are requirements for a future authorized increment. They are not verified.

| ID | Priority | Requirement | Owning packages | Recommended placement |
|---|---|---|---|---|
| CHAR-CTX-01 | High | Story-point-aware knowledge and spoiler filtering across structured profiles, dossier prose, series plans, arcs, and contextual references. | SL2-010, SL2-003, SL2-004, SL2-015 | A3 |
| CHAR-CTX-02 | High | Explicit cross-book knowledge scope, acquisition, persistence, and resolution. | SL2-010, SL2-004, SL2-011 | A3 |
| CHAR-CTX-03 | High | Separate event chronology, character knowledge acquisition, manuscript presentation order, planned revelation order, and reader knowledge. | SL2-004, SL2-011, SL2-010, SL2-009, SL2-003 | A3 |
| CHAR-CTX-04 | High | Controlled creation and management of parallel-world character identity variants. | SL2-006 | A2 remainder of SL2-006 |
| CHAR-CTX-05 | High | Explicit separation of planned character development from resolved or established character state in views and assistant context. | SL2-003, SL2-012, SL2-006, SL2-040, SL2-015 | A3, after SL2-006 identity |
| CHAR-CTX-06 | High | Field-level inheritance for every eligible character field, with effective inherited values, local overrides, reset to inheritance, and foundation-update propagation that does not overwrite local overrides. | SL2-006, SL2-038 | A2 remainder of SL2-006 |
| CHAR-CTX-07 | Medium | Clear differentiation between unset character presence and inferred or default displayed presence. | SL2-006 | A2 remainder of SL2-006 |
| CHAR-CTX-08 | High | Read-only field-level inspection of the foundational character baseline, including originating character record, provenance, authority, and the distinction among unset, inherited, overridden, intentionally empty, suppressed, and extended values. | SL2-006, SL2-040 | A2 remainder of SL2-006; SL2-040 hosts later workspace inspection |

### Dependencies

- Stable character record IDs and explicit manuscript associations (SL2-006, ADR-047).
- Series membership and scoped availability without treating either as knowledge or assistant permission (A1, ADR-007).
- One shared narrative-context resolver for identity, history, chronology, presentation, and perspective (SL2-004, ADR-032, ADR-110).
- Authority that never infers canon (SL2-003, ADR-029).
- Assistant filtering before transmission (SL2-015, ADR-096).
- CHAR-CTX-01, CHAR-CTX-02, CHAR-CTX-03, and CHAR-CTX-05 depend on CHAR-CTX-04 only where a variant identity is in view. Variant knowledge stays independent either way (ADR-023, ADR-066).

### Acceptance criteria

CHAR-CTX-01:

- A selected story point filters character knowledge from structured profile fields, dossier prose, series plans, arcs, and contextual references.
- Drafting, character, POV, reader, and assistant contexts omit later or unauthorized material. The author can still inspect the unrestricted record.
- Filtering uses the existing narrative-point and knowledge resolvers. It does not add a second spoiler store.

CHAR-CTX-02:

- Knowledge records name holder, book scope, acquisition point, and whether the knowledge persists into later books.
- Carry-forward is an explicit author record. Series membership, shared references, or appearance in another book do not create knowledge.
- Resolution at a later-book story point uses that recorded persistence. It does not copy the source knowledge onto another identity.

CHAR-CTX-03:

- Event occurrence order, character acquisition point, manuscript presentation order, planned revelation order, and reader knowledge remain separately inspectable.
- A flashback or delayed revelation does not rewrite occurrence order or grant reader knowledge from chronology alone (ADR-035, ADR-060).

CHAR-CTX-04:

- The author can create a parallel-world variant as a new stable character identity linked to an optional foundation.
- Memories, relationships, knowledge, arcs, lived experiences, and canon approval stay independent on each variant (ADR-023).
- Creation and later management are author-reviewed. Shared past is not inferred (ADR-024).

CHAR-CTX-05:

- Planned arcs, series plans, and intended later states stay labeled as plans in profile views and assistant context.
- Resolved or established state uses approved, unplanned, story-point-applicable records only.
- Saving or approving a plan does not mark the planned development complete (ADR-022, ADR-037, ADR-065).

CHAR-CTX-06:

- Individual inheritance controls exist for every eligible character field. Eligible fields are Foundation, Voice, and Behaviour fields, plus the other currently inheritable trait keys: importance, narrative role, archetypes, psychology text, enneagram, and wing. A variant can inherit, override, suppress, or extend one eligible field without inheriting the whole group (ADR-023, ADR-045).
- Effective inherited values are presented automatically within the relevant profile fields.
- Each inherited field identifies the originating character record.
- The author can apply an individual local override to one eligible field.
- The author can reset an individual override to inheritance.
- Foundation updates propagate to fields that remain inherited. Propagation does not overwrite local overrides.
- Unset, inherited, overridden, intentionally empty, suppressed, and extended values stay distinct where those states apply (ADR-043).
- Effective field resolution is consistent across AI context, profile review, and exports, subject to existing narrative-context, spoiler, and visibility restrictions (ADR-032, ADR-046, ADR-096).
- Knowledge, secrets, memories, historical states, relationships, lived experience, capabilities, character arcs, and canon stay independent and never auto-inherit (ADR-023, ADR-026, ADR-066).
- Inheritance cycles are prevented (ADR-023).
- Missing, unavailable, trashed, or otherwise inaccessible foundations are handled safely and do not invent inherited values.
- Inherited, overridden, suppressed, extended, intentionally empty, and local values keep provenance and authority.
- An inheritance change previews the affected effective fields. Protected changes require accept, preserve override, or cancel (ADR-045).
- Inheritance eliminates unnecessary duplication of foundational character information. It does not merge independent character identities.

CHAR-CTX-07:

- Unset presence stays unset. The interface does not display an inferred or default presence as if the author had recorded it.
- Unknown, absent, introduced, returning, and present stay distinct where those states are recorded (ADR-043).

CHAR-CTX-08:

- Baseline inspection is read-only. The author can inspect the foundational baseline field by field.
- Inspection identifies the originating character record and shows field-level provenance and authority (ADR-045, ADR-046).
- Inspection distinguishes unset, inherited, overridden, intentionally empty, suppressed, extended, established, and local values where those states apply.
- Inspection presents the same effective field values used by profile review, subject to existing narrative-context, spoiler, and visibility restrictions.
- Inspection does not write, merge, reset, propagate, or auto-approve traits.

### Existing coverage and remaining gaps

Current Living Character Profile support already keeps one dossier identity, additive `fields.characterDevelopment`, variant links with group-level `inheritedKeys`, independent variant knowledge, story-point state and knowledge resolution, drafting/editorial/planning writing modes, and cycle prevention. `storyOrder` does not use manuscript position as chronology. Help already states that a bible fact is not automatic character knowledge and that variants do not share knowledge, lived experience, capabilities, secrets, or arcs.

Remaining gaps:

- CHAR-CTX-01: writing context filters structured knowledge and omits dossier prose from the dialogue slice, but continuity and spoiler slices can still include unstructured dossier prose without story-point filtering. Approved series plans are included without a story-point check.
- CHAR-CTX-02: `knowledgeWindowOpen` currently hides a knowledge item when its `bookProjectId` differs from the point's book. That prevents silent leakage and also leaves no explicit later-book persistence record.
- CHAR-CTX-03: event order, scene anchors, and manuscript order exist as separate mechanisms. Planned revelation order and reader knowledge are not yet a complete character-facing separation across those five orders.
- CHAR-CTX-04: a dossier can be linked to a foundation as a parallel-world counterpart. Controlled creation of a new variant identity, and later management of that identity, remain incomplete.
- CHAR-CTX-05: planned knowledge and unplanned state resolution exist. Continuity context can still list planned milestones, and an approved series plan is labeled established profile. That labeling is the author-review tension named above.
- CHAR-CTX-06: inheritance is selected for whole groups `foundation`, `voice`, and `behavior`. Book voice already fills blank override fields individually. Foundation and Behaviour do not yet inherit field by field. Other inheritable keys remain group or key selections rather than a complete field-level inherit, override, suppress, extend, reset, and propagation model. Effective inherited values, originating-record identification, and consistent AI, review, and export resolution remain incomplete.
- CHAR-CTX-07: missing book presence is read and displayed as `present`.
- CHAR-CTX-08: `inheritedTraits` can classify inherited and overridden group values. The character profile view does not yet present read-only field-level baseline inspection with originating-record identification.

## Direct creation of books within an existing series

Approved by the author on 2026-12-20 as a documentation-only refinement of backlog v3.1. The backlog version stays v3.1. Package IDs, priorities, milestones, and the 134 approved ADRs stay as approved. All 41 SL2 packages remain. This section does not add a package, authorize implementation, schema changes, data migration, or an expansion of A1. Runtime completion remains unverified.

### Ownership

SL2-001 (P0, A) owns first-class series identity and management (ADR-001, ADR-003, ADR-004, ADR-006, ADR-011). A book keeps its own Project ID. Series membership is confirmed membership, not a leftover `seriesName` label.

SL2-030 (P2, A/B) owns onboarding and author-readiness workflows. Accepted SL2-030-A creates a standalone project from the library. Direct creation of a new book already inside an existing series is a remaining author workflow on that package and on SL2-001.

SL2-028 (P1, A/B) owns later navigation and design-system consistency for the series create-book control. Isolated UI-07 design exploration does not authorize production shell migration.

### Requirement

The author can create a new book directly inside an existing live series. Creation offers the accepted SL2-030-A starts: manuscript-first, planning-first, and world-first. Project creation, applicable initialization, and confirmed series membership are atomic. The new book receives a new stable Project ID. Series position stays unset unless the author explicitly assigns it through the established ordering rules. Creation does not infer membership from `seriesName`, titles, or template labels. Existing standalone project creation stays available. The existing Join workflow stays available. Convert stays available for existing standalone books. Failed creation must not leave a partial project or orphaned membership. This recording does not authorize implementation.

### Acceptance criteria

- Manuscript-first, planning-first, and world-first starts are available when creating a book inside a live series.
- Creating a book from a live series atomically writes one new project, the applicable start initialization, and one confirmed membership.
- The new book receives a new stable Project ID and is openable as a series member.
- World-first and planning-first create do not require a manuscript. Manuscript-first keeps the existing manuscript initialization.
- Series position stays unset unless the author explicitly assigns it through the established ordering rules.
- Membership is not inferred from `seriesName`, titles, or template labels.
- Existing standalone project creation stays available.
- The existing Join workflow stays available.
- Existing series books, memberships, positions, ownership, and records stay.
- A trashed series refuses the create.
- Failed creation leaves no partial project and no orphaned membership.
- Version 2 portable recovery carries the new membership.

## P0 Upgrade unshare recovery integrity

Recorded by the author on 2026-12-20. The backlog version stays v3.1. Package IDs, priorities, milestones, and the 134 approved ADRs stay as approved. All 41 SL2 packages remain. This section does not add a package. Existing package ownership stays SL2-001 for series reference scope and SL2-007 for portable recovery. This recording does not complete A1, does not authorize ownership transfer, and does not migrate the authoritative database.

Existing Upgrade this project can change a series-shared World reference to book scope while a sibling book still cites that reference. The predecessor candidate warned and still wrote that state. A version 2 portable backup of the workspace then failed recovery.

Required correction: Upgrade unshare must refuse an operation that would leave invalid dependent citations or an unrestorable workspace. `assignmentService` remains the authorized `worldScope` writer. Valid Upgrade behavior, assignment revision and audit, book designation, leftover `seriesName`, record identity and ownership, and existing dependents stay. Dependents are not silently removed, remapped, or copied. The refusal names the recovery consequence and the existing authorized resolution options. Dedicated unshare remains a separate reviewed path. Runtime completion of this correction remains unverified until the author accepts a candidate.

## Editorial vocabulary preferences

Recorded by the author on 2026-12-20 as a documentation-only refinement of backlog v3.1. The backlog version stays v3.1. Package IDs, priorities, milestones, and the 134 approved ADRs stay as approved. All 41 SL2 packages remain. This section does not add a package, authorize implementation, schema changes, data migration, or an expansion of A1, A2, or A3. Runtime completion remains unverified.

These requirements record author-defined editorial vocabulary preferences. They are advisory. They must not automatically rewrite author prose (ADR-105). Generation and insertion stay separate permissions. Protected manuscript writes stay under existing protection rules.

### Separation

These requirements stay separate from:

- Spelling dictionaries. Dictionary acceptance remains spelling, not editorial preference or canon (ADR-092).
- Canonical glossary terminology under SL2-008 and ADR-084 through ADR-092.
- Character-specific voice patterns.
- Existing character `linesTheyAvoid` fields.

A preferred or avoided editorial phrase is not a glossary term, a dictionary word, or a character voice rule.

### Ownership

SL2-005 (P0, A) owns author rewrite and manuscript lifecycle, including independent editorial drafts, manuscript occurrence reporting, context-sensitive exceptions, and non-destructive editorial suggestions (ADR-013, ADR-016, ADR-105). Suggestions remain author-reviewed. Accepting a suggestion is an explicit manuscript edit, not an automatic rewrite.

SL2-001 (P0, A) owns series identity and series scope. Series-level editorial vocabulary preferences use confirmed series membership and do not infer scope from leftover `seriesName` labels (ADR-001, ADR-007).

SL2-033 (P3, A/C) may later consume manuscript occurrence reports in publishing and compilation QA (ADR-115). That later consumption does not move editorial vocabulary into a publishing-only store.

SL2-015 (P0, A/B) may later present advisory findings. Assistant analysis stays advisory and does not rewrite prose (ADR-038, ADR-105).

SL2-008 remains structured glossary and terminology. SL2-006 remains character identity and voice. Neither package stores editorial avoid or preferred lists.

Project-level preferences apply to one project. Series-level preferences apply to confirmed member books. A book preference does not silently become a series preference, and a series preference does not silently overwrite a recorded book exception.

### Requirements

- The author can record words and phrases to avoid.
- The author can record preferred alternative words and phrases.
- Preferences can be recorded at project level.
- Preferences can be recorded at series level.
- Manuscript occurrence reporting can list where recorded avoid or preferred items appear in the selected draft.
- Context-sensitive exceptions and accepted usages can be recorded so a reported occurrence is not treated as an automatic defect.
- Suggestions stay non-destructive. The author reviews each suggestion. Prose changes only through an explicit author edit.

### Acceptance criteria

These notes are requirements for a future authorized increment. They are not verified.

- Avoid lists and preferred alternatives can be recorded without changing manuscript text.
- Project-level and series-level preferences stay independently scoped.
- Occurrence reporting identifies manuscript locations in the selected draft and does not rewrite them.
- A recorded exception or accepted usage can keep a listed occurrence without treating it as an unresolved defect.
- Suggestions remain advisory and require an explicit author edit.
- Dictionary entries, glossary terms, character voice patterns, and `linesTheyAvoid` stay in their existing stores.
- No automatic rewrite of author prose occurs.

## SL2-008 minimum glossary placement

Recorded on 2026-12-20 after the author accepted the minimum SL2-008 glossary specification and authorized persistence-architecture specification only. The backlog version stays v3.1. The SL2-008 table row, priority, and A/B milestone stay unchanged. Locked ADRs stay unchanged. A-G11 remains unverified. This note does not complete A5 or B2, does not authorize glossary implementation or schema change, and does not migrate existing `rules_glossary` documents.

The author prioritized minimum structured glossary delivery. A2 and A3 completion are not prerequisites for that minimum. The Record-backed `glossary_term` persistence direction is accepted. Persistence-specification acceptance remains a separate later decision. Editorial vocabulary preferences stay separate from canonical glossary terminology. The spelling dictionary remains a separate store.

On 2026-12-20 the author accepted the Record-backed `glossary_term` persistence direction. `glossary_term` is a supported World reference type. Terms reuse authoritative project and series availability. Term-level visibility is author-only, restricted, or public. New terms default to author-only. Individual glossary terms stay out of the existing generic beta-reader appendix and out of generic Markdown import. Existing `rules_glossary` documents stay. The spelling dictionary stays separate. Editorial vocabulary stays separate. Advanced senses, translations, and field-level visibility stay deferred. Minimum structured glossary delivery is prioritized in the functional roadmap. This decision does not complete A-G11, A5, or B2, does not authorize implementation or schema change, and does not migrate existing `rules_glossary` documents. Closed Record-type enums across backup, restore, synchronization, and change-package validation remain an implementation-plan requirement.

## Living World Profile and document template expansion

Recorded by the author on 2026-12-20 as a documentation-only refinement of backlog v3.1. The backlog version stays v3.1. Package IDs, priorities, milestones, and the 134 approved ADRs stay as approved. All 41 SL2 packages remain. This section does not add a package. It records a near-term functional priority. It is not a design-redesign dependency and not a long-term deferred enhancement. Runtime completion remains unverified.

This recording does not authorize schema change, data migration, existing-record or document modification, A3 narrative-knowledge behavior, SL2-008 glossary persistence, Narravell redesign, or an expansion of A1, A2, or A3. Bounded architecture and existing-capability specification was authorized separately. The author later accepted that specification and authorized the first implementation slice only. Later slices remain unauthorized.

Story Loom already has structured Living World Profiles for non-character World references. The author requires comparable structured coverage for other World reference types, together with appropriate Markdown document headings. The solution stays generic across genres and projects. Existing Living World Profile definitions, custom fields, structured collections, taxonomy, and reference architecture are reused wherever suitable. A competing profile engine is not introduced.

Structured profiles and free-form Markdown documents stay distinct (ADR-049). Markdown and structured fields coexist. Neither automatically overwrites the other. Original prose stays. Unset values stay unset. Facts and default canon are not invented (ADR-029). Character-specific inheritance semantics are not forced onto non-character profiles (ADR-023, ADR-045, ADR-046). Character dossiers continue to use `fields.characterDevelopment`. Non-character World references continue to use `fields.worldProfile`.

### Ownership

SL2-038 (P1, A/B) owns configurable profile definitions (ADR-050). Stable field and item identifiers, reusable validation, and authority infrastructure stay on that package. Removed fields retain stored values. A semantic change requires reviewed migration.

SL2-017 (P2, B) owns structured collection editors. This recording does not promote SL2-017 or treat collection-editor completion as a prerequisite for the first expansion slice.

SL2-018 (P1, A/B) owns reusable reference pickers, stable links, and later embedded views (ADR-052). Profile reference fields reuse that picker and those stores. This recording does not extend the accepted A2 minimum slice or A-G11.

SL2-020 (P2, B/C) owns advanced reference presentation. SL2-021 (P2, B) owns author-reviewed profile completion. SL2-022 (P2, B) owns world-context management. SL2-026 (P2, A/B) remains reference workspace reconciliation and hosts Living World Profile and document presentation (ADR-112). These packages stay on their approved milestones. This recording does not complete them.

SL2-001 (P0, A) owns series identity, confirmed membership, and series-scoped reference availability (ADR-001, ADR-007, ADR-055). Project-level and series-level definition management uses confirmed membership and existing reference availability. Leftover `seriesName` labels are not a membership authority.

SL2-007 (P0, A/B/C) owns migration, backup, and compatibility (ADR-125, ADR-126). Stable identifiers, definition versions, provenance, and backup/restore compatibility stay on that package.

SL2-008 (P1, A/B) owns structured glossary and terminology (ADR-084 through ADR-093). Glossary-linked profile fields wait for accepted SL2-008 persistence architecture. Existing `rules_glossary` documents stay.

SL2-004 (P0, A/B) owns narrative-history and story-point resolution (ADR-051, ADR-032). SL2-003 and SL2-011 supply authority and historical states. LWP-EXP-10 is A3 dependent and does not introduce A3 behavior before those owning contracts are accepted.

SL2-006 remains character identity and variants. SL2-014 remains character dossier conversion. SL2-040 remains the later character-development workspace. None of these packages stores non-character Living World Profile definitions.

SL2-028 (P1, A/B) and SL2-029 (P1, A/B/C) own later navigation, design-system consistency, keyboard interaction, and accessibility for definition and template workflows (ADR-119). UI-07 through UI-09 remain frozen. Production Narravell redesign stays unauthorized.

Document heading templates belong with Living World Profile and reference-workspace presentation. They do not create a second document store. Existing Markdown stays unchanged unless the author explicitly applies a template after reviewing a preview. Default worldbuilding templates keep Overview first and Open Questions last where that preference applies.

### Requirements

These notes remain unverified. The first implementation slice is authorized. Later slices remain unauthorized.

| ID | Priority | Requirement | Owning packages | Recommended placement |
|---|---|---|---|---|
| LWP-EXP-01 | High | Audit existing profile definitions, field coverage, custom definitions, structured collections, and document templates. | SL2-038, SL2-017, SL2-026 | Bounded specification, then later authorized implementation |
| LWP-EXP-02 | High | Expand built-in non-character Living World Profiles with reference-appropriate fields. | SL2-038, SL2-026 | First implementation slice, after specification acceptance |
| LWP-EXP-03 | High | Provide reference-specific Markdown document heading templates. | SL2-026, SL2-038, SL2-020 | First implementation slice, after specification acceptance |
| LWP-EXP-04 | High | Allow author customization of profile fields, sections, document headings, and their ordering. | SL2-038, SL2-026 | After the first slice |
| LWP-EXP-05 | High | Support project-level and series-level definition management using authoritative series membership and reference availability. | SL2-038, SL2-001 | After the first slice; series membership stays authoritative |
| LWP-EXP-06 | High | Allow safe, previewable application of updated definitions to existing records without deleting or overwriting author content. | SL2-038, SL2-007, SL2-026 | First-slice preservation, then later definition application |
| LWP-EXP-07 | High | Support appropriate reference, image, structured collection, and glossary-linked fields. | SL2-018, SL2-017, SL2-008, SL2-038 | Reference, image, and collection reuse may follow existing stores; glossary links wait for accepted SL2-008 persistence |
| LWP-EXP-08 | High | Preserve stable field identifiers, definition versions, provenance, and backup/restore compatibility. | SL2-007, SL2-038 | Required of every later implementation slice |
| LWP-EXP-09 | Medium | Support linked profile values and generated profile summaries within Markdown documents without duplicating authoritative facts. | SL2-018, SL2-020, SL2-026 | After the first slice; ADR-049 and ADR-052 stay in force |
| LWP-EXP-10 | High | Support story-point-aware world profile state resolution, including historical and realized changes. | SL2-004, SL2-003, SL2-011, SL2-038 | A3 dependent; not part of the first slice |

### First-slice priority

The smallest independently releasable first slice is:

1. Expanded built-in non-character profile definitions.
2. Reference-specific document heading templates.
3. Existing record preservation.
4. Reuse of current profile and document infrastructure.

That slice is prioritized at the earliest safe implementation opportunity after specification acceptance. It does not wait for A3, A4, or Narravell redesign to finish. The accepted specification finds that the first slice can be delivered without a schema change. The author later authorized that first implementation slice only. Customization, series-scoped definitions, and narrative integration follow according to their actual dependencies.

The specification must audit all existing reference types and taxonomy, map the author's requested families onto actual existing types, and must not introduce duplicate taxonomy categories merely because a family name appears in the request. For every applicable reference type it proposes overview fields, specialized structured fields, field types, structured collections, reference relationships, image associations, suggested Markdown headings, optional versus required information, narrative significance, and open questions.

Typed fields under evaluation include short and long text, numbers and measurements, boolean values, single and multiple selections, dates and story-time values, reference links and collections, structured collections, image associations, and glossary term associations. Stable identifiers stay independent of display labels.

### Acceptance notes

These notes remain unverified. The first implementation slice is authorized. Later slices remain unauthorized.

- Existing Living World Profile, custom-definition, collection, taxonomy, and document infrastructure is reused.
- Non-character profiles gain reference-appropriate built-in fields without a competing profile engine.
- Reference-specific heading templates can be previewed. Existing Markdown stays unchanged unless the author applies a template after that preview.
- Default worldbuilding templates keep Overview first and Open Questions last where appropriate.
- Author content is not deleted or overwritten by definition expansion or template application.
- Stable field identifiers, definition versions, provenance, and backup/restore compatibility stay.
- Unset values stay unset.
- Character inheritance semantics are not applied to non-character profiles.
- A3 narrative-knowledge behavior and SL2-008 glossary persistence are not introduced before those owning contracts are accepted.
- Narravell redesign remains frozen.
