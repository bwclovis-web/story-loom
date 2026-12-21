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

On 2026-12-20 the author accepted A4 unified planning specification SHA-256 `d343c44f6b9a8d08edc0390484d02f3c0901093c3343bd396bb47668db2df9e1` and authorized A4-S1a only: membership-correct sibling Weave listing through `listSeriesBookProjects`. The author later accepted A4-S1a candidate `32e3ff3f9853ac4a4decc2df51af23f6a75aaf681d282b222d020cbe159555eb`. The author later authorized an isolated integration candidate containing that accepted A4-S1a package with accepted LWP first slice and A2 character identity. A4 and SL2-002 remain incomplete. Later A4 slices, setup/payoff writer changes, series-owned grids, and schema change remain unauthorized. That acceptance and isolated integration authorization do not merge, publish, or deploy the candidate.

On 2026-12-21 the author authorized A4-S1b: membership-correct setup/payoff under the accepted A4 specification. Cross-book setup/payoff requires confirmed shared series membership through `listSeriesBookProjects`. Standalone within-book behavior and accepted A4-S1a functionality stay. Later A4 slices, WPE embellishments, the series planning host, and schema change remain unauthorized. The returned A4-S1b candidate is not accepted by this recording.

On 2026-12-21 A4-S1b membership-correct setup/payoff was accepted and published in combined candidate `788b300e6e28919f96b416e49ebfd3b737877db61741a9bef9fbc77e13902ae5`. A4 and SL2-002 remain incomplete. Later A4 slices remain unauthorized. Production deployment requires separate authorization.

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

SL2-030 (P2, A/B) owns onboarding and author-readiness workflows. Accepted SL2-030-A creates a standalone project from the library. Direct creation of a new book already inside an existing series is published in combined candidate `788b300e6e28919f96b416e49ebfd3b737877db61741a9bef9fbc77e13902ae5`. SL2-001 and SL2-030 remain incomplete.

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

On 2026-12-20 the author accepted editorial vocabulary functional specification direction SHA-256 `d05561330591e75d6f248cefaecebf13e57fc88931ae1c98d811f7390516b6b5` and approved the twelve remaining recommendations. Dedicated non-record persistence is accepted in principle. Permanent project deletion removes project-owned editorial rows after applicable existing backup and confirmation, and does not create an indefinite deletion block merely because those rows exist. Series-owned preferences stay with the series when a member book is deleted or detached. Final persistence-contract approval, schema change, portable-format bump, and implementation remain unauthorized.

On 2026-12-20 the author accepted editorial vocabulary persistence contract SHA-256 `08e2a08e959a7dc4cafa5bcf06bcf9ba4c4a7409b40c3e9153313e3569d9ee14`. Accepted deletion, retention, unresolved-citation, and recovery decisions stay. Implementation, schema change, and backup-format bump remain unauthorized.

## Living World Profile and document template expansion

Recorded by the author on 2026-12-20 as a documentation-only refinement of backlog v3.1. The backlog version stays v3.1. Package IDs, priorities, milestones, and the 134 approved ADRs stay as approved. All 41 SL2 packages remain. This section does not add a package. It records a near-term functional priority. It is not a design-redesign dependency and not a long-term deferred enhancement. Runtime completion remains unverified.

This recording does not authorize schema change, data migration, existing-record or document modification, A3 narrative-knowledge behavior, SL2-008 glossary persistence, Narravell redesign, or an expansion of A1, A2, or A3. Bounded architecture and existing-capability specification was authorized separately. The author later accepted that specification and authorized the first implementation slice only. Optional built-in collections from specification section 4.17 are later authorized where existing collection infrastructure supports them. Later slices remain unauthorized.

On 2026-12-20 the author accepted the scalar-only first-slice candidate `bc4ec2ecba52552b17db4b1dc48d71d1731545322e6f9e02d8e023b5b179ddbb`. Optional built-in collections are deferred to the next LWP increment, not rejected. All LWP-EXP requirements stay. LWP-EXP remains incomplete. That acceptance does not integrate or deploy the candidate.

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

These notes remain unverified. The first implementation slice is authorized, including optional section 4.17 collections where existing infrastructure supports them. Later slices remain unauthorized.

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

That slice is prioritized at the earliest safe implementation opportunity after specification acceptance. It does not wait for A3, A4, or Narravell redesign to finish. The accepted specification finds that the first slice can be delivered without a schema change. The author later authorized that first implementation slice only, and later authorized optional section 4.17 collections where existing collection infrastructure supports them. Customization, series-scoped definitions, and narrative integration follow according to their actual dependencies.

The specification must audit all existing reference types and taxonomy, map the author's requested families onto actual existing types, and must not introduce duplicate taxonomy categories merely because a family name appears in the request. For every applicable reference type it proposes overview fields, specialized structured fields, field types, structured collections, reference relationships, image associations, suggested Markdown headings, optional versus required information, narrative significance, and open questions.

Typed fields under evaluation include short and long text, numbers and measurements, boolean values, single and multiple selections, dates and story-time values, reference links and collections, structured collections, image associations, and glossary term associations. Stable identifiers stay independent of display labels.

### Acceptance notes

These notes remain unverified. The first implementation slice is authorized, including optional section 4.17 collections where existing infrastructure supports them. Later slices remain unauthorized.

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

## Manuscript Review and Analysis

Recorded by the author on 2026-12-20 as a documentation-only refinement of backlog v3.1. The backlog version stays v3.1. Package IDs, priorities, milestones, and the 134 approved ADRs stay as approved. All 41 SL2 packages remain. This section does not add a package. It records a high-priority functional enhancement initiative. Runtime completion remains unverified.

This recording does not authorize implementation, schema change, dependency change, application-source change, data migration, a new implementation workstream, or an expansion of A1, A2, A3, or A4. A bounded capability and architecture audit is queued for the next available specification slot after current acceptance gates have been cleared. That audit is not launched by this recording. Narravell redesign remains frozen.

The initiative is inspired by established writing-analysis capabilities in products such as ProWritingAid. Story Loom builds an original implementation. It does not reproduce proprietary interfaces, datasets, wording, algorithms, or visual designs.

Existing editorial vocabulary, glossary, proofreading, style checks, character voice, and continuity architecture stay. Manuscript Review and Analysis extends those stores and reports. It does not replace them.

### Separation

These requirements stay separate from:

- Spelling dictionaries and optional AI proofreading.
- Local style check heuristics already in `src/writing/styleCheck.ts`, including echo, filter words, long sentences, and dialogue ratio.
- Continuity Ledger findings and `ContinuitySuppression` dismissals.
- Editorial vocabulary avoid and preferred lists.
- Canonical glossary terminology under SL2-008.
- Character voice fields and `linesTheyAvoid`.
- Existing beta-reader appendix output.

A measured statistic, a heuristic finding, and an AI-generated editorial judgment stay distinct. Reports remain advisory. Manuscript text is never rewritten automatically (ADR-105).

### Ownership

SL2-005 (P0, A) owns author rewrite and manuscript lifecycle, including independent editorial drafts, manuscript occurrence reporting, context-sensitive exceptions, and non-destructive editorial suggestions (ADR-013, ADR-016, ADR-105). First-release local reports belong here.

SL2-015 (P0, A/B) owns later advisory assistant presentation and AI-assisted critique (ADR-038, ADR-096, ADR-105). Assistant analysis stays advisory. Manuscript content is not silently transmitted to external services. Any later AI-assisted analysis requires explicit authorization and the accepted narrative-context protection contract.

SL2-033 (P3, A/C) may later consume publishing editorial readiness reports (ADR-115). That later consumption does not move manuscript analysis into a publishing-only store.

SL2-001 (P0, A) owns series identity and series scope. Series-wide editorial analysis uses confirmed series membership and does not infer scope from leftover `seriesName` labels (ADR-001, ADR-007).

SL2-006 remains character identity and voice. Viewpoint and character-voice consistency that cites a character waits for accepted identity contracts.

SL2-016 (P1, A/B) owns later context budgeting and large-project analysis. SL2-024 (P2, C) owns later pacing visualization. SL2-012 owns planned-versus-written comparison. None of those packages is completed by this recording.

SL2-007 (P0, A/B/C) owns later persistence, backup, and compatibility if analysis history or preferences are stored (ADR-125, ADR-126).

SL2-008 remains structured glossary and terminology. Editorial vocabulary remains a separate preference store. Continuity remains a separate finding store.

### Sensory analysis — near-term priority

Support sight, sound, smell, taste, touch, temperature, internal bodily sensation, movement, balance and proprioception, and author-defined sensory categories.

Report occurrence counts and normalized density; sense distribution by scene, chapter, and manuscript; navigation to matching passages; optional highlighting by sensory category; sentence and paragraph context; author dismissals and exceptions; revision-aware result invalidation; and approximate classification and detection limitations.

Do not enforce a fixed sensory quota. Do not treat absent senses as automatic writing defects. Genre, viewpoint, and scene context may influence interpretive suggestions in later contextual reports. Custom categories remain generic across genres, including fantasy, science fiction, and contemporary fiction.

### Architecture

Prefer reusable local deterministic analysis for suitable first-release reports. Separate measured textual statistics from heuristic findings and AI-generated editorial judgments. Reuse existing revision-aware occurrence navigation, editorial preferences, and report infrastructure. Keep all reports advisory.

### Requirements

These notes are requirements for a future authorized increment. They are not verified.

| ID | Priority | Requirement | Owning packages | Recommended placement |
|---|---|---|---|---|
| MRA-01 | High | Unified manuscript reporting architecture. | SL2-005, SL2-015 | First architecture; reuse existing report infrastructure |
| MRA-02 | High | Five-sense analysis and occurrence highlighting. | SL2-005 | First delivery |
| MRA-03 | High | Temperature, internal sensation, proprioception, and author-defined sensory categories. | SL2-005 | First delivery, with MRA-02 |
| MRA-04 | High | Near-repetition and echo detection. | SL2-005 | First delivery; extend existing local echo checks |
| MRA-05 | High | Repeated phrases and sentence openings. | SL2-005 | First delivery |
| MRA-06 | High | Sentence rhythm, length, and structure. | SL2-005 | First delivery; extend existing long-sentence statistics |
| MRA-07 | High | Filler, vague language, and redundancy. | SL2-005 | After the first delivery; existing filter-word checks stay |
| MRA-08 | High | Cliches and predictable expressions. | SL2-005 | After the first delivery |
| MRA-09 | High | Dialogue proportion, tags, and speaker clarity. | SL2-005 | Dialogue proportion in the first delivery; tags and speaker clarity after |
| MRA-10 | High | Scene and chapter pacing. | SL2-005, SL2-024 | After the first delivery; visualization stays on SL2-024 |
| MRA-11 | High | Viewpoint and character voice consistency. | SL2-005, SL2-006 | After accepted identity contracts where character citation is required |
| MRA-12 | Medium | Context-aware sensory and descriptive suggestions. | SL2-005, SL2-015 | Later contextual reports; A3 protection contract required for AI assistance |
| MRA-13 | Medium | Chapter developmental critique. | SL2-015 | Later; explicit AI authorization |
| MRA-14 | Medium | Whole-manuscript developmental critique. | SL2-015, SL2-016 | Later; explicit AI authorization |
| MRA-15 | Medium | Simulated beta-reader perspectives. | SL2-015 | Later; existing beta-reader appendix stays |
| MRA-16 | Medium | Custom report presets. | SL2-005 | After the first delivery |
| MRA-17 | High | Revision-aware findings and analysis history. | SL2-005, SL2-007 | First delivery for invalidation and navigation; stored history after recovery ownership permits |
| MRA-18 | Medium | Genre and author-configurable analysis preferences. | SL2-005 | After the first delivery; editorial vocabulary preferences stay separate |
| MRA-19 | Medium | Series-wide editorial analysis. | SL2-001, SL2-005 | After confirmed membership listing; A1 membership stays authoritative |
| MRA-20 | Medium | Publishing editorial readiness reports. | SL2-033, SL2-005 | Later publishing QA consumption |

### Proposed first delivery

Prioritize:

1. Sensory analysis.
2. Near-repetition and echo detection.
3. Repeated phrase reporting.
4. Sentence-length and rhythm statistics.
5. Dialogue proportions.
6. Revision-aware occurrence navigation.

Evaluate integration with the existing editorial vocabulary minimum release. Defer advanced contextual analysis according to A2, A3, A4, glossary, and recovery dependencies.

### Acceptance notes

These notes remain unverified.

- Existing proofreading, style check, continuity, editorial vocabulary, glossary, and character-voice stores stay.
- First-release reports can run locally without silent external transmission.
- Measured statistics, heuristic findings, and AI judgments stay distinguishable.
- Sensory reports do not enforce a quota and do not treat absent senses as automatic defects.
- Findings navigate to saved passages and become stale after a later save.
- No automatic rewrite of author prose occurs.
- Narravell redesign remains frozen.

## Manuscript Review and Analysis expansion

Recorded by the author on 2026-12-20 as a documentation-only expansion of the existing Manuscript Review and Analysis initiative. The backlog version stays v3.1. Package IDs, priorities, milestones, and the 134 approved ADRs stay as approved. All 41 SL2 packages remain. This section does not add a package. MRA-01 through MRA-20 stay as recorded. Runtime completion remains unverified.

This recording does not authorize implementation, schema change, dependency change, application-source change, data migration, a competing analysis engine, a new implementation workstream, or an expansion of A1, A2, A3, or A4. The queued capability and architecture audit remains queued and is not launched by this recording. Narravell redesign remains frozen.

AutoCrit's publicly documented capabilities are a competitive reference only. Those public materials describe line-editing reports, genre and author comparison scores, Story Analyzer developmental feedback, virtual readers, and series analysis. Story Loom builds original functionality. It does not reproduce proprietary interfaces, datasets, wording, algorithms, scores, or visual designs. Existing ProWritingAid-inspired MRA-01 through MRA-20 requirements stay. This expansion does not duplicate those line reports.

Existing editorial vocabulary, glossary, proofreading, style checks, character voice, continuity architecture, revision history, writing goals, and manuscript statistics stay. Manuscript Review and Analysis extends those stores and reports. It does not replace them.

### Separation from existing MRA requirements

These additions stay distinct from:

- MRA-01 through MRA-20, including first-delivery sensory, echo, phrase, rhythm, and dialogue reports.
- MRA-11 viewpoint and character-voice consistency. Personal author voice is a separate baseline.
- MRA-15 simulated beta-reader perspectives. Named editorial perspectives extend that later work; they do not replace it.
- MRA-17 revision-aware invalidation and navigation. Revision-to-revision report comparison is a later comparison of those findings.
- MRA-18 genre and author-configurable analysis preferences. Editorial profiles embellish those preferences and do not create a second preference store.
- MRA-19 series-wide editorial analysis. Whole-series developmental analysis names the later narrative-context dimensions and does not create a competing series resolver.
- Editorial vocabulary avoid and preferred lists.
- Character voice fields and `linesTheyAvoid`.
- Existing beta-reader appendix output.
- Weave setup/payoff inspection already shown on the manuscript style page.

A measured statistic, a heuristic finding, and an AI-generated editorial judgment stay distinct. Reports remain advisory. Manuscript text is never rewritten automatically (ADR-105). Do not enforce fixed universal writing-quality targets. Do not claim statistical genre comparison without an appropriate lawfully usable benchmark corpus. Do not reproduce proprietary competitor datasets or author comparison algorithms.

### Ownership

Ownership stays on the packages already named for MRA-01 through MRA-20.

SL2-005 (P0, A) owns first-release local reports, personal voice baselines, revision comparison of local findings, and progress analytics that reuse manuscript revisions (ADR-013, ADR-016, ADR-017, ADR-105).

SL2-015 (P0, A/B) owns later advisory assistant presentation, simulated editorial perspectives, and AI-assisted critique (ADR-038, ADR-096, ADR-105). Any AI transmission remains subject to explicit user authorization and accepted A3 context safeguards.

SL2-001 (P0, A) owns series identity and series scope. Series analysis uses confirmed series membership and does not infer scope from leftover `seriesName` labels (ADR-001, ADR-007).

SL2-006 remains character identity and variants. Character citation waits for accepted identity contracts.

SL2-003, SL2-004, SL2-009, SL2-010, and SL2-011 own authority, history, revelation, knowledge, and chronology. Series analysis reuses those resolvers. It does not introduce competing series availability, knowledge, or continuity resolvers.

SL2-012 owns planned-versus-written comparison. SL2-013 owns first-class narrative obligations. SL2-037 owns structured relationships. SL2-023 owns later character-arc visualization. SL2-024 owns later pacing visualization. SL2-016 owns later context budgeting. SL2-033 may later consume publishing readiness. SL2-007 owns later persistence, backup, and compatibility if profiles, baselines, or analysis history are stored.

### Coverage

Coverage is source-supported against published `main` `9ebb6410ac06ec5f391aa839e6fdb756747db49c`. Source support is not a runtime pass.

| ID | Requirement | Coverage | Evidence | Owning packages |
|---|---|---|---|---|
| MRA-21 | Configurable genre-aware editorial profiles | Existing backlog requirement | MRA-18 already records genre and author-configurable analysis preferences. Named profile dimensions are an embellishment of that preference work. Editorial vocabulary stays a separate store | SL2-005 |
| MRA-22 | Personal author voice baselines | Genuine functional gap | Character voice fields and MRA-11 cover character and viewpoint voice. No author-level personal baseline exists | SL2-005 |
| MRA-23 | Revision-to-revision editorial comparison | Partially implemented | Saved revisions, named snapshots, and word-level Compare revisions already exist (ADR-017). Analysis-report comparison across revisions does not | SL2-005, SL2-007 |
| MRA-24 | Introduced, resolved and persistent findings | Partially implemented | Continuity dismissals and MRA-17 stale-after-save navigation exist. Analysis findings are not classified as introduced, resolved, or persistent across revisions | SL2-005, SL2-007 |
| MRA-25 | Whole-series developmental analysis | Existing backlog requirement | MRA-19 already records series-wide editorial analysis. Named continuity, knowledge, chronology, and obligation dimensions wait for owning narrative-context contracts | SL2-001, SL2-005, SL2-015, SL2-003, SL2-004, SL2-006, SL2-010, SL2-011, SL2-012, SL2-013 |
| MRA-26 | Configurable simulated editorial perspectives | Existing backlog requirement | MRA-15 already records simulated beta-reader perspectives. Named developmental, line, genre, continuity, and returning-series roles embellish that later work. Existing beta-reader DOCX stays | SL2-015 |
| MRA-27 | Spoiler-safe first-time reader analysis | Already specified | ADR-035, ADR-070, and ADR-096 already require reader-cutoff and pre-transmission spoiler isolation. Implementation waits for accepted A3 context | SL2-015, SL2-009, SL2-010 |
| MRA-28 | Character and relationship engagement review | Partially implemented | Style-check character presence, name balance, and POV sequence exist. Chapter analysis can propose character presence. Relationship engagement waits for SL2-037 and accepted A2 identity | SL2-005, SL2-006, SL2-037 |
| MRA-29 | Narrative promise and payoff inspection | Partially implemented | Weave setup/payoff links exist, and the manuscript style page already shows setup-to-payoff spans. First-class obligations stay on SL2-013. Editorial inspection consumes those stores | SL2-005, SL2-002, SL2-012, SL2-013 |
| MRA-30 | Genre positioning and concept assessment | Genuine functional gap | No concept or positioning assessment exists. Later work must not claim statistical genre comparison without a lawfully usable corpus | SL2-015, SL2-005 |
| MRA-31 | Drafting and revision progress analytics | Partially implemented | Writing goals, positive saved-word deltas, streak, 30-day chart, chapter and book word counts, and a sprint timer that does not save words already exist. Deleted words, net change, revision activity, chapter review completion, finding resolution, and series progress are not distinguished | SL2-005 |
| MRA-32 | Author-controlled benchmark reference profiles | Genuine functional gap | Authors can compare two saved revisions of source text. They cannot select an existing revision or personal baseline as the comparison target for editorial reports | SL2-005 |

### Genre and author analysis

Author-configurable editorial profiles may later address genre expectations, prose density, narrative voice, dialogue style, emotional intensity, pacing preferences, description and exposition, and author-specific vocabulary preferences.

Those profiles embellish MRA-18. They do not replace editorial vocabulary preferences, glossary terms, or character voice. They remain optional. They do not enforce a universal quality score. Comparison prioritizes author-selected existing manuscript revisions and personal writing baselines (MRA-22, MRA-32). Statistical genre comparison stays unauthorized unless a later authorization names a lawfully usable benchmark corpus.

### Revision comparison

Reuse existing manuscript revision history and snapshots (ADR-017). Published Compare revisions already diffs source text. Later editorial comparison may add before/after report comparison, introduced findings, resolved findings, persistent findings, author dismissals and exceptions, revision-specific provenance, and comparable analysis configurations.

Preserve source text and revision history. Do not automatically rewrite prose. Stored analysis history waits until SL2-007 recovery ownership permits it, as MRA-17 already records.

### Series analysis

Later whole-series developmental analysis may cover cross-book character continuity, character variant identity, relationships, story chronology, knowledge persistence, reader and character knowledge, canon and magical consistency, unresolved narrative obligations, setup and payoff, planned versus realized development, and series-level tension and character progression.

Reuse authoritative narrative context. Do not introduce competing series availability, knowledge, or continuity resolvers. Confirmed series membership stays authoritative (ADR-001, ADR-007). Manuscript order, series position, story chronology, knowledge chronology, and planned revelation stay distinct. Never equate manuscript order or series position with fictional chronology.

### Editorial perspectives

Later simulated perspectives may include developmental editor, line editor, first-time reader, genre reader, continuity editor, and returning series reader.

Clearly distinguish simulated responses from human editorial or beta-reader feedback. Use explicit story-point-aware context. Future revelations and author-only information must not contaminate a first-time reader perspective (ADR-035, ADR-070, ADR-096). Any AI transmission remains subject to explicit user authorization and accepted A3 context safeguards.

### Progress tracking

Evaluate enhancements to existing writing goals, manuscript statistics, and sprint tools.

Distinguish drafted words, deleted words, net word-count change, revision activity, chapter review completion, editorial finding resolution, and book and series progress.

Published today and session counts already add positive saved-word deltas only. Book progress against a target uses the current saved word count. Productive revision deletions must not be treated as failure to meet a drafting target. The sprint timer remains a local timer and does not save words.

### Recommended delivery order

These are sequencing recommendations only. None is authorized by this recording.

1. Keep the MRA-01 through MRA-20 first delivery unchanged: sensory analysis, near-repetition and echo, repeated phrases, sentence-length and rhythm, dialogue proportions, and revision-aware occurrence navigation.
2. Early eligible expansion slices, after that first local architecture exists: personal author voice baselines (MRA-22); author-controlled comparison against selected revisions and personal baselines (MRA-32); revision-to-revision report comparison with introduced, resolved, and persistent findings (MRA-23, MRA-24), building on MRA-17 invalidation.
3. Genre-aware editorial profiles as an embellishment of MRA-18 (MRA-21), without universal quality targets or an unlicensed corpus.
4. Progress analytics that embellish existing writing goals and manuscript statistics (MRA-31).
5. Local character-engagement reports after accepted A2 identity where character citation is required (MRA-28). Relationship engagement waits for SL2-037.
6. Promise and payoff inspection that consumes existing Weave setup/payoff and later SL2-013 obligations (MRA-29). Do not create a competing obligation store.
7. Simulated editorial perspectives, spoiler-safe first-time reader analysis, genre positioning, and whole-series developmental analysis wait for explicit AI authorization and accepted A3, A1 membership, A2 identity, and owning knowledge, chronology, and obligation contracts (MRA-25, MRA-26, MRA-27, MRA-30).
8. Publishing consumption stays on MRA-20 and SL2-033.

Do not create a competing manuscript analysis engine. Do not duplicate MRA-02 through MRA-10 line reports. Do not launch implementation from this recording.

### Acceptance notes

These notes remain unverified.

- MRA-01 through MRA-20 stay.
- Existing proofreading, style check, continuity, editorial vocabulary, glossary, character-voice, revision, and writing-goal stores stay.
- First-release and early expansion reports can run locally without silent external transmission.
- Measured statistics, heuristic findings, and AI judgments stay distinguishable.
- No fixed universal writing-quality target is enforced.
- No statistical genre comparison is claimed without a lawfully usable benchmark corpus.
- Findings navigate to saved passages and remain revision-aware.
- Simulated perspectives stay distinct from human feedback.
- First-time reader analysis does not receive future revelations or author-only information.
- Productive revision deletions are not treated as drafting failure.
- No automatic rewrite of author prose occurs.
- Narravell redesign remains frozen.

## Weave Planning Expansion

Recorded by the author on 2026-12-20 as a documentation-only refinement of backlog v3.1. The backlog version stays v3.1. Package IDs, priorities, milestones, and the 134 approved ADRs stay as approved. All 41 SL2 packages remain. This section does not add a package. It records a functional enhancement initiative for the existing Weave and unified narrative planning architecture. Runtime completion remains unverified.

This recording does not authorize implementation, schema change, dependency change, application-source change, data migration, a new implementation workstream, a competing Weave worktree, or an expansion of the current A4-S1a integration candidate. It does not reopen accepted A4 decisions. A deeper specification, if required, is queued for the existing A4 agent after current integration responsibilities. Narravell redesign remains frozen.

On 2026-12-20 the author accepted the corrected WPE-01 through WPE-20 recording after independent review found no remaining Blocking, High, or Medium findings. Low observations WPE-R7 and WPE-R8 stay. Implementation remains unauthorized.

The initiative uses Plottr's publicly documented functional capabilities as a competitive reference only. Story Loom builds original functionality and interface design. It does not reproduce proprietary interfaces, templates, artwork, or protected content.

Existing Weave remains the planning engine (ADR-005, ADR-073, ADR-113). Planned beats and manuscript scenes stay distinct. Associations stay explicit and use stable identities (ADR-022, A4-D7, A4-D8). Planning never automatically creates or overwrites manuscript prose (ADR-083). Manuscript order, series position, and fictional chronology stay independent (ADR-006, A4-D12). The A3 five-order separation stays: manuscript order, series/book order, story chronology, knowledge chronology, and planned revelation.

Coverage evidence is source-level on published `main` `9ebb6410ac06ec5f391aa839e6fdb756747db49c`, plus accepted but unpublished A4-S1a candidate `32e3ff3f9853ac4a4decc2df51af23f6a75aaf681d282b222d020cbe159555eb`. Source support is not a runtime pass. The author database was not opened.

### Ownership

SL2-002 (P0, A/B) owns Series Weave and unified narrative planning. WPE requirements extend that package. They do not create a second planning engine.

Related packages stay on their existing owners:

- SL2-001 owns confirmed series membership and series scope (ADR-001, ADR-007).
- SL2-005 owns manuscript lifecycle and planning-to-manuscript navigation that touches drafts.
- SL2-006 owns character identity, variants, and character-arc templates (`ARC_TEMPLATES` on dossier arcs and book plans). Viewpoint and variant-aware planning wait for accepted A2 contracts.
- SL2-007 owns backup, restore, and later planning-history persistence.
- SL2-008 owns structured glossary terminology. Planning tags do not become a second glossary.
- SL2-009, SL2-010, SL2-003, and SL2-004 own revelation, knowledge, authority, and chronology. Knowledge and revelation views wait for A3.
- SL2-012 owns planned-versus-written comparison.
- SL2-013 owns first-class narrative obligations. Those records stay deferred to their owning authorization gate.
- SL2-015 owns later context-aware planning assistance.
- SL2-018 owns the shared reference picker and availability-correct citations.
- SL2-023 owns character arc visualization.
- SL2-024 owns later pacing visualization.
- SL2-028 and SL2-029 own presentation consistency and keyboard access.
- SL2-038 owns configurable profile definitions. Beat-attribute configuration may later reuse that pattern; it does not move World profile ownership.
- LWP configurable definitions stay on the Living World Profile work. They are not Weave beat fields.
- Manuscript Review and Analysis stays on SL2-005 and SL2-015. Planning cards do not become analysis reports.

### Coverage classification

| ID | Requirement | Coverage | Embellish rather than rebuild | Owner and ADRs |
|---|---|---|---|---|
| WPE-01 | Configurable narrative lanes and plot threads | Partially implemented | Existing `WeaveThread` columns, hide/show, and reorder | SL2-002; ADR-074, ADR-076 |
| WPE-02 | Rich structured scene and beat cards | Partially implemented | Existing beat title, notes, decision, World citations, manuscript links, setup/payoff, and card badges | SL2-002; ADR-022, ADR-075 |
| WPE-03 | Multiple cards per chapter and beat grouping | Partially implemented | Plot-grid cell stacks (`cellOrder`), Unplaced tray, and extra `WeaveBeatManuscriptLink` placements | SL2-002; ADR-075, ADR-076 |
| WPE-04 | Drag-and-drop planning operations | Implemented and published | Freeform drag and plot-grid drop already move beats without reordering the manuscript | SL2-002, SL2-029; ADR-076 |
| WPE-05 | Configurable scene and beat attributes | Genuine functional gap | Decision, linked-scene POV, and World citations can be embellished; author-defined attributes need a later authorized store | SL2-002, SL2-038; ADR-075 |
| WPE-06 | Reusable scene and story templates | Partially implemented | Existing starter beat sheets, custom structures, and `WeaveTemplate` copies. Character-arc templates already live on SL2-006 as `ARC_TEMPLATES` | SL2-002, SL2-006; ADR-075 |
| WPE-07 | Color coding, tags and visual organization | Partially implemented | Existing thread tones and character/location/POV tag classes | SL2-002, SL2-028 |
| WPE-08 | Advanced filters and saved planning views | Partially implemented | Existing decision, character, location, POV, scene-status, and continuity filters | SL2-002, SL2-018; ADR-007 |
| WPE-09 | Board orientation, zoom and density | Partially implemented | Existing density, and freeform Fit selection and Fit all. Board orientation and zoom are absent | SL2-002, SL2-028 |
| WPE-10 | Series-wide narrative planning overview | Partially implemented | Series overview already links each member book to that book's Weave. Published `listSeriesWeaveBeats` is workspace-wide. Accepted unpublished A4-S1a lists confirmed series siblings. A4-S3 Series-overview planning host remains specified and unauthorized | SL2-002, SL2-001; ADR-003, ADR-073; A4-D2, A4-D3 |
| WPE-11 | Synchronized outline and board representations | Partially implemented | Beat sheet, story grid, chapter grid, and freeform already present the same beats. No Outline surface is offered. Unused labels `WEAVE.layoutOutline` and `WEAVE.layoutOutlineUnavailable` are not rendered | SL2-002; ADR-076 |
| WPE-12 | Narrative thread and obligation inspection | Partially implemented | Thread columns, hide/show, reorder, and `WeaveSetupPayoff` inspection already exist. First-class obligation records stay on SL2-013. Character `unresolvedThreads` text is not an obligation store | SL2-002, SL2-013; ADR-079, ADR-080 |
| WPE-13 | Character arc visualization | Existing backlog requirement | Dossier arcs, `ARC_TEMPLATES`, milestones, optional `weaveBeatId`, and Weave development cues exist. Visualization stays on SL2-023 | SL2-023, SL2-006, SL2-002; ADR-037 |
| WPE-14 | Planned versus realized progress tracking | Partially implemented | Original / Zero-draft / rewrite plans, beat decisions, and manuscript links already exist. Milestone `weaveBeatId` cues can show planned versus manuscript-confirmed development. A4-S4 read-only planned/mapped/written inspection is specified and unauthorized | SL2-012, SL2-002; ADR-078, A4-D10 |
| WPE-15 | Planning alternatives and scenarios | Partially implemented | `viewKind` original, zero-draft map, and author rewrite already keep alternative plans | SL2-002; ADR-040, ADR-082 |
| WPE-16 | Planning history and revision comparison | Partially implemented | Weave writes are audited. Weave rows are not revisioned. A4 records audit inspection as a later option | SL2-007, SL2-002; A4-D9 |
| WPE-17 | Planning exports and interoperability | Partially implemented | Workspace backups already carry Weave grids, threads, and beats. No dedicated planning export exists | SL2-007, SL2-002 |
| WPE-18 | Context-aware planning assistance | Partially implemented | Build-grid-from-draft and chapter analysis already propose planning without writing prose. Later assistance waits for A3 protection | SL2-015, SL2-002; ADR-038, ADR-083 |
| WPE-19 | Author-defined planning presets | Partially implemented | Authors can save a grid as a template and adopt custom structures | SL2-002; ADR-075 |
| WPE-20 | Planning-to-manuscript navigation and coverage | Partially implemented | Manuscript links, Write plot tab, and explicit Create scene from beat already exist. Coverage inspection can embellish those links | SL2-002, SL2-005; ADR-022, ADR-083 |

A4-S1a sibling listing is implemented but not published. It is not part of this recording's implementation authorization and is not expanded here.

### Scene and beat cards

Current published cards store title, notes, decision, freeform position, thread, planning row, World citations, manuscript placements, and setup/payoff links. Linked manuscript scenes can contribute POV and draft status. Continuity badges can show open findings.

| Card concern | Current coverage | Later rule |
|---|---|---|
| Viewpoint and character variants | Partial. POV comes from the linked scene. Variant-aware planning waits for accepted A2 identity | Cite stable character IDs. Do not inherit planning across variants |
| Participants and locations | Partial. `WeaveBeatWorldRef` cites character and place records | Reuse availability resolvers and the shared picker |
| Goals, motivations, conflict and stakes | Gap on the beat card. Related intention already lives on character book plans | Keep planned intention on the owning store; do not duplicate canon |
| Narrative purpose | Gap as a structured field. Notes can hold free text | Optional structured field later |
| Emotional entry and exit states | Gap on the beat card. Character book plans already store emotional setbacks | Do not treat planned emotion as realized state |
| Sensory and atmospheric planning | Gap on the beat card. MRA owns later manuscript sensory analysis | Planning notes stay distinct from analysis reports |
| Setup/payoff associations | Implemented and published as `WeaveSetupPayoff`. Cross-book membership correction is published as A4-S1b | Keep explicit links |
| Knowledge gained and reader revelations | Existing backlog / wait. Story events and A3 orders own this | Do not write knowledge fields from Weave |
| Planned outcomes and realized outcomes | Partial. Decisions and manuscript links exist. A4-S4 inspection is specified | Never promote canon from planning |
| Draft and revision status | Partial. Linked scene status and rewrite plans exist | Keep draft identity distinct |
| Revision notes and open questions | Partial. Beat notes exist | Do not overwrite manuscript prose |
| Author-defined fields | Genuine functional gap | Later authorized attribute store; templates remain optional |

Create scene from beat is an explicit author action. It does not overwrite an already linked scene. Build-grid-from-draft never writes manuscript prose.

### Planning views

| View | Coverage | Rule |
|---|---|---|
| Plot boards | Implemented and published: freeform, plot grid, story grid, chapter grid, beat sheet | Same beat identities |
| Hierarchical outlines | Genuine functional gap. No Outline surface is offered. Unused labels `WEAVE.layoutOutline` and `WEAVE.layoutOutlineUnavailable` are not rendered | Later representation of the same beats |
| Book and series overviews | Partial. Book Weave library exists. Series overview links to book Weave. A4-S3 is specified | Confirmed membership only |
| Character arc lanes | Existing backlog on SL2-023. Development cues already appear on the grid | Intention, not realized state |
| Chronological views | Existing StoryEvent and calendar stores. Not a Weave chronology | Never infer chronology from manuscript or series order |
| Narrative thread and obligation views | Threads exist. Obligations stay SL2-013 | Defer first-class obligation records |
| Manuscript associations | Partial. Explicit beat-to-manuscript links and Write plot tab | Explicit associations only |
| Revelation and knowledge views | Wait for A3. ADR-113 names later shared views | Preserve five-order separation |

These views must present authoritative data. They must not keep competing copies.

### Filters

Published filters cover decision, cited character, cited place, linked-scene POV, scene status, and continuity. Combined AND/OR filtering by variants, tags, plotlines, attributes, themes, story events, planning state, and revision state is a genuine gap. Saved views and author-controlled visibility are a genuine gap. Later filters reuse `listAvailableReferences`, `resolveAvailableReference`, and `listSeriesBookProjects`. Availability is not knowledge.

### Templates

Published Weave already has original starter beat sheets, custom structures, and project templates. Applying a template creates an independent copy. Those stores are story-structure and beat-layout templates. Heroine’s Journey and other journey starters are story-structure templates, not character-arc templates. Character-arc templates already exist on SL2-006 as `ARC_TEMPLATES` on dossier arcs and book plans. Weave can show character-arc cues from linked milestones. SL2-023 owns later character-arc visualization and does not own template storage. Later planning-card arc templates should reuse SL2-006 `ARC_TEMPLATES` and dossier arcs. They should not create a second Weave arc-template store. Scene-type templates, genre planning presets, and series-progression templates are embellishments of Weave template infrastructure. Compatible Living World Profile and document heading templates stay on their own stores. Templates remain optional. Do not copy proprietary template text.

### Recommended delivery order

These are sequencing recommendations only. None is authorized by this recording.

1. After A4-S1a integration acceptance, embellish existing beat cards, thread lanes, cell stacks, filters, density, and manuscript navigation on published Weave stores. No schema.
2. Coordinate series planning overview with remaining approved A4 slices: A4-S1b setup/payoff, A4-S2 picker and availability, then A4-S3 Series-overview host. Do not expand the current A4-S1a candidate.
3. Optional scene and story templates, still copies rather than live links.
4. Configurable attributes, saved views, outline representation, and dedicated planning export only after a later specification and, where needed, schema authorization.
5. Character-arc visualization, obligation records, knowledge/revelation views, planning history revisions, and context-aware assistance wait for SL2-023, SL2-013, A3, SL2-007, and SL2-015 gates.

Do not reopen A4-D1 through A4-D13. Do not add series-owned grids, obligation tables, or new persistence models in this recording.

### Acceptance notes

These notes remain unverified.

- Existing Weave stores, identities, and writers stay.
- Planned beats and manuscript scenes stay distinct.
- No automatic manuscript creation or overwrite occurs.
- Views share authoritative data.
- Five-order separation stays.
- Confirmed series membership and reference availability stay authoritative.
- First-class obligations and new persistence models stay deferred.
- Narravell redesign remains frozen.

## Temporal Planning and Calendar Expansion

Recorded on 2026-12-21 as a documentation-only refinement of backlog v3.1, authorized by t73u. The backlog version stays v3.1. Package IDs, priorities, milestones, and the 134 approved ADRs stay as approved. All 41 SL2 packages remain. This section does not add a package. It records a functional enhancement initiative for the existing StoryEvent, WorldCalendar, manuscript story-time, continuity, backup, and assistant-timeline architecture. Runtime completion remains unverified.

This recording does not by itself authorize schema change, dependency change, data migration, a competing timeline worktree, Narravell redesign, or unfinished A3 knowledge writes. Locked ADRs stay. t73u separately authorized completing this recording and proceeding with the earliest independently implementable calendar and timeline enhancement when no genuine architectural decision remains.

Coverage evidence is source-level on published `main` `f1bf1a5caaab6915da065f6b2f5dc5673717fd99`. Application commit `11e14524dbf2cb0f9956c6b20d7a522a15cedb12`. Timeline and calendar application source is unchanged from original audit HEAD `9ae81e3` to that published baseline. Source support is not a runtime pass. The author database was not opened.

### Ownership

Reuse existing authoritative StoryEvent architecture. Do not create a competing timeline event store.

- SL2-011 (P1, A/B) owns cross-book chronology and historical states (ADR-056 through ADR-061). TPCE chronology embellishments stay on this package. ADR-062, ADR-063, and ADR-064 remain locked Part 5 architecture; this recording does not widen SL2-011 to absorb them.
- SL2-004 (P0, A/B) owns narrative histories and shared context resolution (ADR-020, ADR-031, ADR-032, ADR-051). Parallel histories wait here.
- SL2-019 (P2, B) owns calendar and story-point pickers. Calendar views and pickers stay here. ADR-063 custom calendars stay with that package and SL2-011 as already recorded.
- SL2-003 owns authority and planned-versus-established separation (ADR-061, ADR-065).
- SL2-012 owns planned-versus-written comparison.
- SL2-002 and A4 own Weave. Chronological views are not a Weave chronology (ADR-006, ADR-022).
- SL2-009, SL2-010, SL2-015, and A3 own revelation, knowledge, and spoiler isolation (ADR-033, ADR-035). TPCE must not write knowledge fields.
- SL2-001 owns confirmed series membership (ADR-006, ADR-007). Availability is not knowledge.
- SL2-006 owns character identity and variants. Alternate-timeline counterparts stay identity, not a second event history.
- SL2-007 owns backup, restore, and later persistence. WP7f currently owns backup/restore files.
- SL2-005 owns manuscript lifecycle surfaces that host story-time anchors.
- SL2-024 and SL2-025 own later movement and journey visualization. Travel-time findings must not invent those packages early.
- SL2-028 and SL2-029 own presentation consistency and keyboard access.
- SL2-038 owns configurable profile definitions. Event profiles, if later authorized, would reuse that pattern without moving World profile ownership.

Manuscript order, series order, story chronology, knowledge chronology, and planned revelation stay distinct. Never infer chronology from manuscript or series order.

### Coverage classification

| ID | Requirement | Coverage | Embellish rather than rebuild | Owner and ADRs |
|---|---|---|---|---|
| TPCE-01 | Timeline presentation and multiple lanes | Partially implemented | Existing event list, draft filter, keyboard list, and character/faction/location board | SL2-011, SL2-028, SL2-029; ADR-056 |
| TPCE-02 | Calendar views | Partially implemented | Existing calendar definition, festival labels, weekday math, and map-pin era filter. Month/year views are the earliest no-schema embellishment | SL2-019, SL2-011; ADR-063 |
| TPCE-03 | Custom calendar definitions | Implemented and published as one calendar per project | Months, eras, weekdays, intercalaries, leap rules, festivals | SL2-011, SL2-019; ADR-063 |
| TPCE-04 | Exact, approximate, and relative dates | Partially implemented | Empty time stays unknown. Free-text time and complete structured dates exist. Order edges supply relative before/after | SL2-011; ADR-057 |
| TPCE-05 | Event durations and ranges | Genuine functional gap | Point events and manuscript `at`/`before`/`after` anchors exist. No event end or duration | SL2-011; ADR-059 |
| TPCE-06 | Epochs, eras, and historical periods | Partially implemented | Calendar eras, offsets, and countdown eras exist. Named historical periods distinct from eras do not | SL2-011; ADR-063 |
| TPCE-07 | Alternative calendar systems and synchronization | Partially implemented | One custom calendar per project. No second calendar, conversion, or synchronization | SL2-011, SL2-019; ADR-063 |
| TPCE-08 | Recurring events, seasons, festivals, and celestial cycles | Partially implemented | Festival spans label dates. Recurrence, seasons, and celestial cycles are absent | SL2-011; ADR-056, ADR-063 |
| TPCE-09 | Character-specific chronology and age calculations | Partially implemented | Character lanes, keyword birth heuristic, whole-year ages, before-birth warnings, Historical State Viewer | SL2-011, SL2-006; ADR-056, ADR-057 |
| TPCE-10 | Parallel realities and alternate timelines | Existing backlog / deferred | No NarrativeHistory store. Variants are identity, not event histories. Draft scope is editorial | SL2-004, SL2-006; ADR-019, ADR-031, ADR-058 |
| TPCE-11 | Series-wide and book-specific chronology | Partially implemented | Events and calendars are book-local. Series order stays independent. No series timeline host | SL2-011, SL2-001, SL2-004; ADR-006, ADR-007, ADR-056 |
| TPCE-12 | Event dependencies and causality | Partially implemented | Earlier/later constraints and cycle refusal exist. Simultaneous and causal links do not | SL2-011; ADR-057, ADR-062 |
| TPCE-13 | Travel-time consistency | Partially implemented | Same-date different-place warnings exist. No travel duration or route | SL2-011, SL2-024, SL2-025; ADR-062 |
| TPCE-14 | Planned versus realized events | Partially implemented | `planned` flag, evidence kinds, and drafting omissions exist. No timeline comparison view | SL2-012, SL2-003, SL2-011; ADR-061, ADR-022 |
| TPCE-15 | Weave and manuscript integration | Partially implemented | Reveal links, manuscript anchors, evidence, and Write navigation exist. No Weave-to-event association | SL2-011, SL2-002, SL2-005; ADR-022, ADR-060 |
| TPCE-16 | Character knowledge and reader revelation | Partially implemented | Reveal links and assistant reveal queries exist. Knowledge remains on character/world resolvers. A3 remainder waits | SL2-009, SL2-010, SL2-004, SL2-015; ADR-033, ADR-035, ADR-060 |
| TPCE-17 | Structured event profiles | Genuine functional gap | Title, summary, time, places, scenes, evidence, and order exist. No event profile overlay | SL2-011, SL2-038; ADR-056 |
| TPCE-18 | Filtering, saved views, and timeline comparison | Partially implemented | Draft and lane filters exist. Saved views and chronology comparison do not | SL2-011, SL2-019; ADR-056 |
| TPCE-19 | Continuity warnings and advisory findings | Partially implemented | `timeline_order`, `timeline_cycle`, board warnings, and date-versus-order notes exist. Findings never auto-repair | SL2-011; ADR-062 |
| TPCE-20 | Revision history and temporal change previews | Partially implemented | Concurrency revision, audit, and pinned evidence exist. Event Revision history and calendar-save preview do not | SL2-007, SL2-011; ADR-017, ADR-064 |
| TPCE-21 | Timeline and calendar exports | Partially implemented | Workspace backup carries current rows. No dedicated chronology export | SL2-007, SL2-011 |
| TPCE-22 | Recovery compatibility for current event and calendar rows | Partially implemented | Format v1/v2 optional arrays and ID remap exist. New fields would need a later format decision | SL2-007; ADR-064 |
| TPCE-23 | Assistant-context integration | Partially implemented | Read-only place, reveal, before-manuscript, and chapter-sequence tools exist. Structured dates and A3 spoiler isolation are incomplete | SL2-015, SL2-011, SL2-004; ADR-032, ADR-070 |
| TPCE-24 | Event lifecycle, Trash, and dependency protection | Genuine functional gap | No author delete or Trash for events. Project permanent deletion removes them. Calendar save clears all structured dates | SL2-007, SL2-011; ADR-064 |
| TPCE-25 | Preserve five-order separation and A3/A4 boundaries | Existing architectural requirement | Source and Help already distinguish the five orders. Later TPCE work must keep that separation and must not duplicate A3 or A4 | SL2-004, SL2-011, SL2-002, SL2-009, SL2-010; ADR-006, ADR-035, ADR-060 |

### Existing capability inventory

Published main already provides:

- Authoritative `StoryEvent` identity with planned flag, draft scope, free-text time, and optional complete structured dates.
- Explicit earlier/later order, cycle refusal, and unresolved pairs.
- Reveal links distinct from occurrence and from manuscript story-time anchors.
- Revision-pinned evidence with stale marking.
- One custom calendar per project, including eras, festivals, intercalaries, weekdays, and leap rules.
- Timeline board lanes for characters, factions, and locations, with advisory warnings and heuristic ages.
- Continuity findings for reveal-order differences and constraint cycles.
- Assistant read-only timeline queries.
- Backup and restore of current calendar and event graphs.
- Character and world story-point resolution that reuses event IDs and order edges.

Living World Profile `calendar_date` fields are adjacent date storage, not a second event store.

### Genuine gaps

- Durations, ranges, and interval boundaries.
- Precision and structured relative dates.
- Recurrence and distinct occurrences.
- Multiple calendars and explicit conversion.
- Narrative histories.
- Series-wide chronology and cross-book event applicability.
- Causal links distinct from temporal order.
- Travel-time model.
- Structured event profiles.
- Saved views and timeline comparison.
- Event revision history, calendar-save preview, and event Trash.
- Dedicated chronology export.
- Dedicated SL2-019 calendar and story-point pickers.

### Architectural dependencies

- Locked Part 5 ADRs stay. No ADR amendment is proposed by this recording.
- A3 owns unfinished knowledge, revelation, and spoiler semantics. TPCE must not invent those semantics.
- A4 owns remaining Weave slices. TPCE must not expand Weave persistence.
- A1 membership stays the sibling key. Series chronology listing, if later authorized, must use `listSeriesBookProjects`.
- A2 identity stays the character key. Age and lanes must cite stable record IDs.
- SL2-007 / WP7f own recovery. New persisted fields need a later format and restore contract.
- SL2-019 stays the picker package. A month view is not a new SL2 package.

### Persistence and recovery implications

Current persisted temporal model:

- One `WorldCalendar` per project, with child definition rows.
- `StoryEvent` point dates and free-text time.
- Join rows for locations, scenes, order, and evidence.
- `ManuscriptStoryAnchor` per manuscript record.
- Backup formats v1 and v2 already carry these optional arrays.

No new persistence is required for read-only presentation, filtering, calendar month/year views computed from existing definitions, Markdown chronology export, or clearer display of existing warnings.

New persistence would be required for durations, precision, relative structured dates, recurrence, multiple calendars, histories, series-scoped events, causal links, travel times, event profiles, saved views, event Trash, and event Revision history.

### Recommended bounded implementation slices

These slices remain sequencing notes. Later slices stay unauthorized until separately named.

1. **TPCE-S0 documentation recording.** This section.
2. **TPCE-S1a read-only calendar month/year view.** Compute a month or year view from the existing `WorldCalendar` and `calendarYearSlots`. No schema, no writes, no export-route work, no series merge, no calendar-save change.
3. **TPCE-S1b timeline list filters and warning display.** Filters on already loaded fields, plus clearer display of existing advisory warnings. Independent of S1a.
4. **TPCE-S1c Markdown chronology export.** Later, and only after export-route ownership is confirmed.
5. **TPCE-S2 calendar-save preview.** Show which events would lose structured dates before save. Preservation of still-valid dates needs an author decision.
6. **TPCE-S3 series read-only chronology listing.** After confirmed membership listing, show sibling book events without merging stores or inferring order from series position.
7. **TPCE-S4 persistence specification.** Durations, precision, recurrence, multi-calendar conversion, event Trash, and recovery. Schema unauthorized until accepted.
8. **TPCE-S5 A3-dependent knowledge/revelation views.** Wait for accepted A3 contracts.
9. **TPCE-S6 histories, travel-time, and journey visualization.** Wait for SL2-004 histories and SL2-024/SL2-025.

Do not, in an earliest slice: add duration columns, write knowledge fields, create histories, share calendars across books, delete events, or change backup format.

### Later open questions

These questions stay open. They do not block TPCE-S1a.

1. Whether calendar save should keep clearing all structured dates, preview only, or preserve still-valid dates.
2. Whether story events should enter Trash, and what dependency preview is required.
3. Whether one calendar per project remains sufficient, or multiple calendars and conversion are in TPCE scope.
4. Whether series-wide chronology is a read-only listing of book events or a later shared-event model under SL2-011.
5. Whether approximate dates stay free text, or structured precision is required.
6. Whether birth/age should remain a keyword heuristic or become an explicit event role.
7. Whether dedicated chronology export is in a first implementation slice.
8. How later TPCE Help and labels will be lead-reconciled.
9. Whether TPCE stays a later B-priority embellishment of SL2-011 / SL2-019, or receives a nearer functional priority without adding an SL2 package.

### Acceptance notes

These notes remain unverified.

- Existing StoryEvent and WorldCalendar stores stay authoritative.
- No competing timeline event store is introduced.
- Five-order separation stays.
- Manuscript and series order never become fictional chronology.
- Warnings stay advisory.
- A3 knowledge and revelation semantics are not invented.
- A4 Weave ownership stays.
- Narravell redesign remains frozen.

## Combined next-release publication (2026-12-21)

Recorded after the author authorized acceptance, integration, and GitHub publication of the verified combined release. Application commit `b94a7dd4553297184c189720b4e60f1981724792`. Publication commit `3e8e16937eb9d997d59aa9065cee4dee85dddceb`. Accepted fingerprint `089cdd7efe3c71e5496730c297a839de921b737bf9d1d1fd838fd2a65e07fd92`. This note does not complete SL2-008, MRA, TPCE, A3, A4, SL2-011, or SL2-019, does not certify A-G01 through A-G16, and does not deploy.

Published bounded slices: MRA-01/02/03 local sensory analysis; SL2-008 minimum Record-backed glossary; editorial vocabulary preferences with additive schema and portable format version 3; TPCE-S1a read-only calendar month and year views; A4-S2 Weave citation availability, restore, and detach compatibility; A3 Slice 1 read-only narrative-context resolver. Historical authorization sentences that implementation, schema change, or format bump remained unauthorized stay as the record of those earlier gates. Later slices, ownership transfer, and production deployment remain unauthorized.
