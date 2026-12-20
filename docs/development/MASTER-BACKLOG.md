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

Approved by the author on 2026-12-20 as a documentation-only refinement of backlog v3.1. The backlog version stays v3.1. Package IDs, priorities, milestones, and the 134 approved ADRs stay as approved. All 41 SL2 packages remain. This section does not add a package, authorize implementation, schema changes, data migration, UI-07, or an expansion of A1 or A2. These nine requirements are deferred. They are not additional implementation scope for the current simple-copying candidate, and they are not functional release blockers. Runtime completion remains unverified.

The earlier five usability notes were a condensed version of these nine requirements. This section records the nine in full.

### Ownership

A1-WP7d simple reference copying remains the host workflow. Copies keep new record identities, draft canon, destination-project availability, and `reference_copy` provenance (ADR-014). One authoritative source identity stays (ADR-002). Availability stays scoped (ADR-007). Canon is never inferred (ADR-029). Relationships are not independent identity copies (ADR-052).

SL2-018 (P1, A/B) owns reusable reference search by title, alias, and relevant category, and type filtering on the picker. The copy surface may later consume that search and filter behavior. This recording does not extend the A2 minimum slice or A-G11, and it does not replace the accepted picker.

SL2-026 (P2, A/B) remains reference workspace reconciliation. It does not own copy-surface selection, counts, or copy results.

SL2-028 (P1, A/B) owns navigation and design-system consistency for counts, result grouping, result navigation, and responsive presentation (ADR-119).

SL2-029 (P1, A/B/C) owns keyboard interaction and accessibility verification, including later copy-surface keyboard access (ADR-119). ADR-119's WCAG 2.2 AA target stays unverified.

SL2-031 (P3, A/C) owns large-project performance validation for large reference collections on the copy surface.

SL2-039 (P1, A/B) remains author-reviewed reference refactoring (ADR-030). Simple copying with new identities stays distinct from remapping, merge, and survivor-ID refactoring. This recording does not authorize remapping.

UI-07 remains the approved Workbench shell and navigation design direction. It stays unauthorized. Functional presentation stays coordinated with that later design package and with SL2-028 until UI-07 is separately authorized.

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
| WP7D-COPY-U9 | Align reference-copying presentation with the approved UI-07 design direction. | UI-07 remains the design-track owner and stays unauthorized. SL2-028 remains the functional design-system owner until that later authorization. |
