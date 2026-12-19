# UI-05 acceptance

Date: 2026-12-19.

The author accepted UI-05 within its verified and author-reviewed scope. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). The implementation report remains under `local/UI-05-IMPLEMENTATION-REPORT.md`. The acceptance review remains under `local/UI-05-ACCEPTANCE-REVIEW.md`. Screenshots and the contact sheet remain under `local/ui-05/accept/screenshots/`.

This record accepts the live application appearance foundation only. It does not complete Narravell workspace designs, does not begin UI-06, UI-07, or UI-08, does not certify WCAG, and does not certify A-G01 through A-G16. Functional authority remains `docs/development/CURRENT-INCREMENT.md`. HEAD at this review is `36dcb43f17e5b18c264bbcf4268cd4ac4fc57622`. UI-04c remains accepted at `142221281e87738f6567129e648211572077b58d`. The A2 SL2-018 picker remains accepted at `de3cba76365062c7f42a2223616041562c389d7c`.

## What was accepted

Live application appearance composition for Author's Study and Literary Atelier.

- Four supported appearances: Author's Study Light, Author's Study Dark, Literary Atelier Light, and Literary Atelier Dark.
- Independent family, light/dark/system appearance, density, and atmosphere.
- Existing `wordly-theme` cookie, Light fallback, and saved theme preferences.
- Missing or unknown family, density, or atmosphere resolve to unset and keep the current live appearance.
- Bounded Settings Appearance controls with live preview and reset.
- Shared `RadioGroup`, `Button`, and `Banner`. Current routes, GlobalNav, LandingHeader, and ProjectPageHeader stay.
- Help, labels, and PROGRESS document the appearance workflow. Accepted A2 picker Help stays.

Signature, System, Balanced, and Comfortable are not new-user defaults.

## Review residuals

This acceptance reuses the recorded isolated verification. It does not repeat that verification.

- Isolated tree: current HEAD plus UI-05 only. Unaccepted A2 connectivity files were excluded.
- Full regression: 228 files, 1225 tests, 1224 passed, 1 failed. The failure is the pre-existing Help route `/projects/[projectId]/plan/weave/build`.
- Isolated typecheck exit 0.
- Isolated production build `.next-ui-05-accept`, BUILD_ID `7TI_ke6Yw28rZnx6mPvOo`, exit 0.
- Isolated application verification used disposable `local/ui-05/accept/screenshots.db` on `127.0.0.1:2113`.
- Port 2112 stayed on the accepted picker production build. The author database was not opened.

## Known limitations

- Atmosphere ornamentation is a technical CSS demonstration, not final approved production artwork.
- Density and atmosphere restyle selected existing selectors, not every component.
- Series workspace book cards did not expose a `.panel` in the measured pass.
- Manuscript `.document` stays undecorated. Manuscript chrome panels can still receive atmosphere.
- Left navigation remains the existing dark shell.
- Typography hierarchy and workspace-specific visual treatments remain later redesign work.
- The character dossier screenshot is the Document tab. The Character profile tab was not separately captured.
- WCAG conformance is not certified.
- The other eight approved appearances remain with UI-08.
- The pre-existing Help route test remains unrepaired.

## Shared-file ownership

UI-05 temporary ownership of `src/help/HelpContent.tsx`, `src/help/outline.ts`, `src/ui/labels.ts`, and `PROGRESS.md` ends with this acceptance and commit. Final A2 connectivity integration may resume on those files. Uncommitted A2 connectivity work stays uncommitted and outside this acceptance.

## Release authorization

None. No push. No migration. No deployment. UI-06, UI-07, and UI-08 remain unauthorized. This acceptance does not activate the new appearance on the authoritative application.
