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
