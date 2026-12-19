# UI-04c acceptance

Date: 2026-12-19.

The author reviewed the supplied UI-04c screenshots and accepted UI-04c as the verified initial Storybook appearance-composition foundation. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). The implementation report remains under `local/UI-04C-IMPLEMENTATION-REPORT.md`. Contact sheets remain under `local/ui-04c-screenshots/`.

This record accepts the Storybook appearance-composition foundation only. It does not activate production appearance, does not complete Narravell workspace designs, does not begin UI-05, UI-06, UI-07, or UI-08, does not change live appearance cookies, does not certify WCAG, and does not certify A-G01 through A-G16. Functional authority remains `docs/development/CURRENT-INCREMENT.md`. HEAD at this review is `3e9802db1394c0f2d92c166310be6ad5982cebc4`. UI-04 core palettes remain accepted at `766c42cb2d8c0cc12a81b8acc96b700d478b0208`. UI-04b remains accepted at `3e9802db1394c0f2d92c166310be6ad5982cebc4`.

## What was accepted

Storybook-only appearance composition for Author's Study and Literary Atelier.

- Four initial appearances: Morning Study, Evening Study, Daylight Atelier, and Twilight Atelier.
- Theme-aware interaction candidate tokens for hover, active, selected, field hover, and secondary borders.
- Independent appearance dimensions: family, light/dark/system appearance, density, and atmosphere.
- Three density levels: Compact, Comfortable, and Spacious.
- Four atmosphere composition levels: Minimal, Refined, Balanced, and Immersive.
- Demonstrated keyboard focus: 2px outline, offset 2px, using the family accent.
- Reported verification of 48 combinations: 2 families × 2 appearances × 3 densities × 4 atmospheres.
- Unset family keeps the current live tokens.
- `src/app/globals.css`, `src/app/layout.tsx`, `src/ui/theme.ts`, `src/ui/appearanceContract.ts`, and live `wordly-theme` handling stay unchanged.

## Review residuals

The author reviewed the supplied UI-04c screenshots. Prior isolated verification in `local/UI-04C-IMPLEMENTATION-REPORT.md` remains the verification record: appearance and theme tests passed (2 files, 7 tests), 48/48 combinations matched, keyboard focus was confirmed in headless Chrome, isolated typecheck passed, and the static Storybook build passed. This acceptance does not repeat that verification. Port 2112 stayed on the author application. The author database was not opened. A2 SL2-018 files remain uncommitted and were not part of this acceptance.

## Known limitations

- Atmosphere ornamentation is a technical demonstration, not final approved production artwork.
- Placeholder surfaces are not accepted as completed Narravell workspace designs.
- Narrow reference-row metadata still requires horizontal scrolling.
- Typography hierarchy and workspace-specific visual treatments remain part of the redesign.
- Production appearance integration remains outstanding.
- WCAG conformance is not certified.
- The other eight approved appearances remain with UI-08.

## Release authorization

None. No push. No public Storybook. UI-05 and later design packages remain unauthorized.
