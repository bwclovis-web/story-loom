# Architecture reconciliation — proposed, not adopted
Basis: prior read-only GitHub main review of bwclovis-web/story-loom, ADR register and architecture parts 10–11. Verify exact current ADR wording locally before amendment. Preserve 134 existing ADRs and 41 SL2 packages as previously reported; counts not reverified here.

| ADR | Proposed disposition | Acceptance evidence |
|---|---|---|
| 108 | Amend eight destinations to four primary creative environments; retain all existing capabilities, routes or compatibility paths as appropriate | Route/capability mapping and navigation regression |
| 112 | Amend mandatory LandingHeader/ProjectPageHeader and card-default conventions to allow Workbench and author-selectable collections | Header and collection inventory; accessible responsive specimens |
| 115 | Amend separate Read/Write primary destinations; retain reading activity and independent preferences | Reader parity, return context and export independence |
| 111 | Extend focused writing to shared Desk/Focus/Companion | Stable editor and persistence regression |
| 113–114 | Extend Weave and Visual Loom with structured alternatives | Shared records and non-drag operations |
| 116–117 | Extend Assistant and discovery without changing proposal authority | Context, version and protection tests |
| 119–120 | Extend design system and workspace continuity | Token completeness and preference ownership |
| 122–134 | Preserve non-disruptive evolution and governance | Existing authorisation and acceptance gates |

Resolve existing atomic-design, ui-components, reuse-components and UX skill conflicts through explicit amendments. Do not override existing rules by adding a new always-on rule. Preserve local-only deployment constraints and existing Electron functionality. No new synchronization, persistence model, editor engine or database change is authorised.

For each amendment: quote current source, cite relevant design IDs (only verified), specify proposed wording, alternatives, risks, affected routes/components, parity tests, migration and rollback; seek architecture approval independently of implementation authorisation. Record status in existing ADR register only after approval.
