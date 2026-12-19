# Current design package

Workstream: design.
Package: UI-05.
Status: accepted.
HEAD at acceptance: `36dcb43f17e5b18c264bbcf4268cd4ac4fc57622`.
Date: 2026-12-19.
Approving author: author instruction after review of the supplied UI-05 screenshots and isolated verification. The author accepted UI-05 within its verified and author-reviewed scope.

Functional authority remains `docs/development/CURRENT-INCREMENT.md`. This record does not advance that increment, does not revoke A2 SL2-018 or any other functional package, and does not certify A-G01 through A-G16.

D0 remains open. PDS-01 through PDS-09 are approved design direction only. UI-02 remains accepted at `250ccb79cb61157913a0ddd7da5fe4a9f5315c65`. UI-03 remains accepted at `ea093a460ca7d5f02fec949fda5a45d1798cb510`. UI-04 core palettes remain accepted at `766c42cb2d8c0cc12a81b8acc96b700d478b0208`. UI-04b remains accepted at `3e9802db1394c0f2d92c166310be6ad5982cebc4`. UI-04c remains accepted at `142221281e87738f6567129e648211572077b58d`. The A2 SL2-018 picker remains accepted at `de3cba76365062c7f42a2223616041562c389d7c`. UI-06, UI-07, and UI-08 remain unauthorized. UI-08 retains the other eight approved appearances.

## Accepted scope

- Four supported appearances: Author's Study Light, Author's Study Dark, Literary Atelier Light, and Literary Atelier Dark.
- Independent family, light/dark/system appearance, density, and atmosphere.
- Existing `wordly-theme` cookie, Light fallback, and saved preferences. Unset family keeps the current live tokens.
- Bounded appearance settings on Settings, with live preview and reset.
- Existing shared components reused. Current routes, GlobalNav, LandingHeader, and ProjectPageHeader kept.
- Help, labels, and PROGRESS updated for the appearance workflow. Accepted A2 picker documentation stays.

## Known limitations

- Atmosphere ornamentation is a technical CSS demonstration, not final approved production artwork.
- Density and atmosphere restyle selected existing selectors, not every component.
- Typography hierarchy and workspace-specific visual treatments remain later redesign work.
- WCAG conformance is not certified.
- The remaining eight appearances stay with UI-08.
- UI-06 and UI-07 were not started.

## Shared-file ownership

UI-05 temporary ownership of `src/help/HelpContent.tsx`, `src/help/outline.ts`, `src/ui/labels.ts`, and `PROGRESS.md` ends with this acceptance and commit. Final A2 connectivity integration may resume. Uncommitted A2 connectivity files were not edited by UI-05.

## Isolation retained

- Authoritative database not opened. `prisma/dev.db` metadata remained length 310050816.
- Port 2112 stayed on the accepted picker production build, PID 34156.
- Acceptance reused isolated verification on disposable data. It did not activate the new appearance on the authoritative application.
- Signature, System, Balanced, and Comfortable were not applied as new-user defaults.
- WCAG is not certified.

## Stop gate

UI-05 is accepted. Do not begin UI-06, UI-07, or UI-08. Do not push, migrate, or deploy. Do not activate the new appearance on the authoritative application under this acceptance.

## Rollback

Remove the UI-05 appearance files and restore Help, labels, Settings, and PROGRESS to the accepted A2 picker text. Do not delete the author database. Do not replace the process on port 2112.
