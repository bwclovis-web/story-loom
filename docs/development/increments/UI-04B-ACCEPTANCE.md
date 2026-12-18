# UI-04b limited acceptance

Date: 2026-12-18.

The author authorized review and limited acceptance of the bounded UI-04b Storybook semantic token correction. The review found no blocker for that bounded slice. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). The implementation report remains under `local/UI-04B-IMPLEMENTATION-REPORT.md`.

This record accepts the Storybook mappings for field borders, success banners, and information banners. It does not complete the UI-04 roadmap row, does not implement density or atmosphere, does not begin UI-05 or UI-08, does not activate themes, does not change live appearance cookies, does not certify complete theme integration, does not certify WCAG, and does not certify A-G01 through A-G16. Functional authority remains `docs/development/CURRENT-INCREMENT.md`. The functional HEAD at this review is `1ccb28b5a3e0ee5a7705eef6e0247c6b9123f25d`. UI-04 core palettes remain accepted at `766c42cb2d8c0cc12a81b8acc96b700d478b0208`.

## What was accepted

Storybook-only semantic corrections on Author's Study and Literary Atelier.

- Field borders use the approved `--color-input-border`.
- Success banners use the existing `--color-ok-soft` and `--color-ok` pair.
- Information banners use the approved info pair: light `#305E86` / `#E3EDF5`, dark `#A7D0F0` / `#24394A`.
- The four core palette values in `.storybook/palettes.css` are unchanged.
- Unset family keeps the current live tokens.
- `src/app/globals.css`, `src/app/layout.tsx`, `src/ui/theme.ts`, `src/ui/appearanceContract.ts`, and shared component variant files stay unchanged.

## Review residuals

Isolated verification in `C:\repos\WordlyEditor-ui04b-verify` passed typecheck, the appearance and theme tests (2 files, 7 tests), and the static Storybook build. Before-and-after screenshots are in `local/ui-04b-screenshots/`. Port 2112 stayed on the author application. The author database was not opened. A1-WP7d was already committed separately and was not part of this acceptance.

## Known limitations

- Primary hover, active colour, selected radio colour, disabled colour, secondary separators, and field hover have no approved production values. They were left on the current contract.
- A visible keyboard focus ring was not confirmed. `--color-focus` remains the family accent.
- Density and atmosphere remain outstanding UI-04 requirements.
- WCAG is not certified. UI-04 is not complete.
- The other eight approved appearances remain with UI-08.

## Release authorization

None. No push. No public Storybook. UI-05 and UI-08 remain unauthorized.
