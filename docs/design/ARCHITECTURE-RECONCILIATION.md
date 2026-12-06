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

## Explicit amendment proposals (not adopted)

- ADR-108: replace primary-destination list with Write, Weave, World, Assistant (SD-V002, SD-NAV002). Library/Overview remain workspace entry/context, Read/Publish remain author capabilities, not extra primary creative environments. Preserve deep links and scoped state.
- ADR-112 and UI rules: retain one accessible page identity and breadcrumbs; allow approved workbench layout to satisfy the header contract. Preserve card default until a deliberate preference/default amendment is approved. Audit existing consumers first (SD-P008, SD-P018, SD-CD030).
- ADR-115: Read is a distinct activity and preference set within Write, not necessarily a separate primary destination. Preserve independent draft selection, compile profile, reader-safe cutoff and export protections (SD-NAV002, SD-P010).
- ADR-134 and existing governance: propose design-scope authorization fields (workstream, increment, allowed paths/operations, environment, exclusions, date, approving author, evidence, stop gate) alongside the existing functional increment. No changes to CURRENT-INCREMENT or command behavior until explicit approval.

Source baseline: earlier read-only GitHub main inspection (Dec 6 2026), ADR parts 10/11, PROJECT_RULES and current governance. Current local checkout unverified. Proposed mappings are not exhaustive per-ID mappings.
