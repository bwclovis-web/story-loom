# Current design package

Workstream: design.
Package: production design documentation recovery.
Status: accepted.
Accepted baseline: `c3cb2fa2a216b32fa2e84318d64f72bb08246f4e`.
Date: 2026-12-19.
Approving author: author instruction after review of the recovered `docs/design/production/` package. The author accepted the documentation recovery as implemented and verified.

Functional authority remains `docs/development/CURRENT-INCREMENT.md`. This record does not advance that increment, does not revoke A2 SL2-018 or any other functional package, and does not certify A-G01 through A-G16. This documentation acceptance does not accept any later functional commit.

D0 remains open. PDS-01 through PDS-09 remain approved design direction only. UI-02 remains accepted at `250ccb79cb61157913a0ddd7da5fe4a9f5315c65`. UI-03 remains accepted at `ea093a460ca7d5f02fec949fda5a45d1798cb510`. UI-04 core palettes remain accepted at `766c42cb2d8c0cc12a81b8acc96b700d478b0208`. UI-04b remains accepted at `3e9802db1394c0f2d92c166310be6ad5982cebc4`. UI-04c remains accepted at `142221281e87738f6567129e648211572077b58d`. UI-05 remains accepted. The A2 SL2-018 picker remains accepted at `de3cba76365062c7f42a2223616041562c389d7c`. UI-06, UI-07, UI-08, and UI-09 remain unauthorized. UI-08 retains the other eight approved appearances.

## Accepted scope

- Track the approved production design specifications under `docs/design/production/`.
- Preserve PDS-01 through PDS-09, the original roadmap, design baseline, and acceptance criteria verbatim.
- Include the approved token contracts and component inventory as proposed contracts, distinct from implemented UI-05 behavior.
- Keep sanitized visual inventory and source manifest copies that preserve IDs, checksums, approved-use limitations, and provenance.
- Keep all 68 original images local and untracked.
- Record reconciliation findings without rewriting previously approved decisions.
- Identify the PDS-09 reference to `CURSOR-REVIEW-PROMPT.md` as a local-only historical artifact.

## UI-05 acceptance preserved

UI-05 remains accepted within its verified and author-reviewed scope. HEAD at UI-05 acceptance remains `36dcb43f17e5b18c264bbcf4268cd4ac4fc57622`. Live appearance landed in `c3cb2fa`.

- Four supported appearances: Author's Study Light, Author's Study Dark, Literary Atelier Light, and Literary Atelier Dark.
- Independent family, light/dark/system appearance, density, and atmosphere.
- Existing `wordly-theme` cookie, Light fallback, and saved preferences. Unset family keeps the current live tokens.
- Bounded appearance settings on Settings, with live preview and reset.
- Existing shared components reused. Current routes, GlobalNav, LandingHeader, and ProjectPageHeader kept.
- Help, labels, and PROGRESS updated for the appearance workflow. Accepted A2 picker documentation stays.

UI-05 known limitations remain: atmosphere ornamentation is a technical CSS demonstration; density and atmosphere restyle selected existing selectors; typography hierarchy and workspace-specific visual treatments remain later redesign work; WCAG conformance is not certified; the remaining eight appearances stay with UI-08.

## Known limitations

- This acceptance covers documentation recovery only. It does not implement UI-06 or later visual migration.
- Original visual references remain private local evidence. Synthetic Storybook compositions stay unauthorized until a later UI package.
- Proposed token contracts are not live aliases, defaults, or imported production code.
- Outstanding ADR amendments remain unadopted.
- The commercial name remains unresolved.

## Stop gate

The production design documentation recovery is accepted. UI-05 remains accepted. Do not begin UI-06, UI-07, UI-08, or UI-09. Do not push, migrate, or deploy. Do not change application code, token behavior, dependencies, architecture decisions, or database contents under this acceptance.

## Rollback

Remove `docs/design/production/` and restore `docs/development/CURRENT-DESIGN.md` to the UI-05 acceptance text. Do not delete the local handoff images. Do not delete the author database.
