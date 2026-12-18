# UI-04 limited acceptance

Date: 2026-12-18.

The author authorized the final review of the bounded UI-04 Storybook-only core palette implementation. The review found no blocker for that bounded slice and accepted it as limited. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). The implementation report remains under `local/UI-04-IMPLEMENTATION-REPORT.md`.

This record accepts the four Storybook palette previews only. It does not complete the UI-04 roadmap row, does not implement density or atmosphere, does not begin UI-05 or UI-08, does not activate themes, does not change live appearance cookies, does not certify complete theme integration, does not certify WCAG, and does not certify A-G01 through A-G16. Functional authority remains `docs/development/CURRENT-INCREMENT.md`. The accepted functional baseline for this review is `e297d9c9140e004ed1ae25a51af768921a259584`.

## What was accepted

Storybook-only core palettes for Author's Study and Literary Atelier, light and dark.

- Source values: `local/design-handoff/Narravell-Production-Design-2026-12-18/tokens/color-tokens.json`.
- `.storybook/palettes.css` maps the eight approved core roles onto existing `--color-*` properties when the canvas family is `authors-study` or `literary-atelier`.
- Unset family keeps the current live tokens.
- Existing unapproved colour roles stay provisional.
- Stories use existing shared components and synthetic fixtures.
- `src/app/globals.css`, `src/app/layout.tsx`, `src/ui/theme.ts`, `src/ui/appearanceContract.ts`, and live `wordly-theme` handling stay unchanged.

## Review residuals

Isolated verification used `C:\repos\WordlyEditor-ui04-verify` at `e297d9c` with only the UI-04 files applied. Typecheck passed. Appearance and theme tests passed: 2 files, 7 tests. The static Storybook build passed. Port 2112 stayed on the accepted author application. The author database was not opened.

## Known limitations

- Rendered field borders use `--color-border`. The approved `--color-input-border` is present and unused by the current field.
- Primary button hover uses the live `--color-accent-hover`.
- Information banners use `--color-accent-soft` and the family accent.
- Success banners use `--add-bg`, not `--color-ok-soft`.
- A visible keyboard focus ring was not confirmed. Remaining interaction states are outstanding.
- Density and atmosphere remain outstanding UI-04 requirements on the design roadmap.
- WCAG is not certified. Complete theme integration is not certified.
- The other eight approved appearances remain with UI-08.

## Release authorization

None. No push. No public Storybook. UI-05 and UI-08 remain unauthorized.
