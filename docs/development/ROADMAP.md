# Approved roadmap
A0 baseline verification and preservation; A1 series workspace and ownership; A2 character and reference foundations; A3 minimum narrative context and knowledge; A4 series and Book One planning; A5 editorial and reference preparation; A6 author manuscript acceptance. Milestone A is independently achievable. B1 complete narrative domain extensions (relationships, capabilities, detailed history/knowledge/profile); B2 complete author workflow integration (dashboards, glossary, progressive analysis, advanced embedded reference views); C1 performance, visualization, accessibility verification, publishing, packaging, automation, PWA investigation and bounded agents. v3.1 places the SL2-018 minimum reference-connectivity slice in A2 and keeps advanced embedded reference views in B2.

Dependencies: preservation -> ownership and stable IDs -> character/reference authority -> history/chronology/context -> knowledge, planning and evidence -> terminology/editorial workflow -> protected rewrite. Basic slices may precede comprehensive extensions. No dates or estimates approved. Reconcile each increment against HEAD; do not rebuild verified features. A0 was accepted on 2026-12-17. A1-WP1 was accepted on 2026-12-17 as a bounded package. That acceptance does not complete A1 or authorize A1-WP2. A1-WP2 was accepted on 2026-12-17 as a read-only legacy mapping preview. That acceptance does not complete A1 or authorize A1-WP3. A1-WP8a was accepted on 2026-12-17 as portable Series recovery. That acceptance does not complete A1-WP8 or A1 and does not authorize A1-WP3. A1-WP3 was later accepted on 2026-12-17 as reviewed transactional membership activation on disposable databases. That acceptance does not complete A1, does not authorize A1-WP4, and does not authorize migration or membership activation on the working database. A1-WP4 was accepted on 2026-12-18, including the gated reader, portable backup consistency, authoritative migration, confirmed membership, and reader activation. That acceptance does not complete A1 and does not retire the temporary reader switch. A1-WP5 was accepted on 2026-12-18 as atomic series book ordering on the minimum series host. That acceptance does not complete A1, does not authorize A1-WP6, and does not retire the temporary reader switch. A1-WP6 was accepted on 2026-12-18 as the Series workspace, library integration, and book navigation. That acceptance does not complete A1, does not authorize A1-WP7, and does not retire the temporary reader switch. Portable Series backup and restoration carry confirmed membership in format version 2. Format version 1 remains readable and creates no memberships. A1-WP7d simple reference copying was accepted and published as `a2d823f1e542f65de00775aeee53768d828b42cf` on 2026-12-20. After CHAR-CTX publication, historical `main` was `b0ed26785934ac684283bb45c1669cc060e49550`. Current published `main` is `8f49ea8065aee6a8727e1a2b0054f9c33e46e884`. That release does not complete A1-WP7 or A1. Remaining WP7d operations, A1-WP7f, the remainder of A1-WP8, reader-switch retirement, and A1 closure stay on their own authorizations.

| Architecture part | Main SL2 packages | Delivery |
|---|---|---|
| I | 001,002,007 | A1 |
| II | 005,007,012 | A4,A6 |
| III | 006,014,037,038,041 | A2,B1 |
| IV | 003,017–022,026,039 | A2,A5,B1 |
| V | 004,011,019,025 | A3,B1,C1 |
| VI | 003,009,010,013,015 | A3–A5,B1 |
| VII | 002,012,013,023,024 | A4,B2,C1 |
| VIII | 008,018,033,039 | A5,B2,C1 |
| IX | 015,016,021,036 | A3–A6,B2,C1 |
| X | 026–030,040 | A1–A6,B2,C1 |
| XI | 007,031–035 | All |

Domain-level mapping only; individual ADR-to-test evidence is an A0 deliverable. Priorities are not authorization. Part IV's 017–022 range and Part VIII both name SL2-018. That is one package. The delivery split is in the next section: the minimum slice is A2, and advanced embedded views are B2. Part VIII's A5, B2, and C1 cells still describe SL2-008, SL2-033, and SL2-039 on their existing increments.

## Reference connectivity (backlog v3.1)

Approved 2026-12-05. Documentation-only prioritization and UX refinement. Architecture v1.0 stays locked. Specification: [../architecture/ux/REFERENCE-CONNECTIVITY.md](../architecture/ux/REFERENCE-CONNECTIVITY.md). A0 was accepted on 2026-12-17. This section does not authorize A1 or implementation.

| When | Author capability | Owning package |
|---|---|---|
| A2 | Minimum usable reference connectivity: reusable reference picker; simple stable record-to-record links; inline reference insertion; basic contextual previews; incoming and outgoing backlinks; search by title, alias, and relevant category; record identity disambiguation; keyboard access; rename-safe explicit references; operation before a manuscript exists; automatic mentions distinguished from explicit links; correct book and series availability | SL2-018 minimum slice. SL2-026 hosts those controls in the reference workspace. SL2-028 supplies the shared design system. SL2-029 covers keyboard and accessibility verification |
| A3 | History-aware context and knowledge boundaries for references already connected in A2 | SL2-003, SL2-004, SL2-010 (ADR-051, ADR-096) |
| A4 | Shared reference picker inside Weave | SL2-002 uses the SL2-018 picker (ADR-005, ADR-113) |
| A5 | Dependency-aware reference refactoring | SL2-039 (ADR-030) |
| A6 | Reference previews and pins in the writing companion | Existing writing workspace (ADR-111) |
| B1 | Comprehensive semantic relationships, including participant-aware relationship arcs | SL2-037 owns the shared relationship, participants, directional perspectives, and collective dynamics (ADR-026, ADR-052). SL2-040 hosts the profile editor. SL2-006 supplies stable character identity. SL2-003, SL2-004, SL2-010, and SL2-012 supply authority, history, knowledge, and planned-versus-written comparison |
| B2 | Advanced embedded reference views and previews | SL2-018 advanced slice (ADR-052 read-through embedded values) |
| C1 | Optional relationship graph visualization | Existing relationship graph (`src/world/relationshipGraph.ts`, `src/server/services/relationshipGraphService.ts`). Optional for Milestone A. Architecture v1.0 requires no graph database. Which of SL2-020 and SL2-023–SL2-027 presents that graph remains unresolved |

A2 simple links reuse current `RecordLink`, `RecordRelation`, and `PlaceRelation` behavior. SL2-037's comprehensive semantic model stays in B1. Current relationship endpoints do not cover every reference-to-reference link; that boundary is recorded in the UX specification.

Participant-aware relationship arcs stay on SL2-037 at B1. An arc created from a character profile includes that profile's character and remains one shared relationship, reachable from each participant. The approved wording is in [MASTER-BACKLOG.md](MASTER-BACKLOG.md). This clarification does not change the backlog version, expand A1 or A2, or authorize implementation.
