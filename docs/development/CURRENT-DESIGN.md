# Current design package

Workstream: design.
Package: UI-04.
Status: accepted, limited.
HEAD at authorization: `e297d9c9140e004ed1ae25a51af768921a259584`.
Date: 2026-12-18.
Approving author: author instruction in the UI-04 review request. The author approved the bounded Storybook-only core palette implementation for Author's Study and Literary Atelier, light and dark, and expressly authorized this limited acceptance record.

Functional authority remains `docs/development/CURRENT-INCREMENT.md`. This record does not advance that increment, does not revoke A1-WP7d or any other functional package, and does not certify A-G01 through A-G16.

D0 remains open. PDS-01 through PDS-09 are approved design direction only. UI-01 remains accepted only as evidence sufficient for the UI-02 contract work. UI-02 remains accepted at `250ccb79cb61157913a0ddd7da5fe4a9f5315c65`. UI-03 remains accepted at `ea093a460ca7d5f02fec949fda5a45d1798cb510`. UI-05 and later design packages remain unauthorized. UI-08 retains the other eight approved appearances.

This limited acceptance covers the four Storybook-only core palettes. It does not complete the UI-04 roadmap row. Density and atmosphere remain outstanding UI-04 requirements. The design roadmap is unchanged.

## Accepted scope

- Author's Study light and dark, and Literary Atelier light and dark, from `local/design-handoff/Narravell-Production-Design-2026-12-18/tokens/color-tokens.json`.
- Storybook-only semantic mapping onto existing `--color-*` properties.
- Appearance previews with existing shared components and synthetic fixtures.
- Contrast and interaction-state evidence without a WCAG certification claim.

## Outstanding limitations

- Rendered field borders still use the live `--color-border`, not the approved `--color-input-border`.
- Primary button hover still uses the live `--color-accent-hover`.
- Information banners still use the live `--color-accent-soft` background.
- Success banners still use `--add-bg` rather than the approved success background.
- Keyboard focus and remaining interaction states are not fully validated.
- Density and atmosphere implementation remain outstanding.

These limitations do not block this limited acceptance. They do not authorize a colour correction, live theme activation, UI-05, or UI-08.

## Isolation retained

- No database access. Do not open `prisma/dev.db`.
- Port 2112 stays reserved for the accepted author application.
- Storybook stays on `127.0.0.1:6006` and is not published.
- Live appearance cookies, `src/app/globals.css`, `src/app/layout.tsx`, `src/ui/theme.ts`, and `src/ui/appearanceContract.ts` stay unchanged.

## Exclusions

- Live theme activation and preference persistence
- Density and atmosphere rollout
- Unlicensed artwork and fonts
- Living Archive, Modernist, Creative Studio, and Signature palettes
- Candidate derived colours, muted overrides, and a new info token
- Shell, manuscript editor, and reference-workspace redesign
- Help, labels, schema, and functional workstream files
- Push and production deployment

## Stop gate

UI-04 limited acceptance is recorded. Do not begin UI-05 or UI-08. Do not activate themes live. Do not implement the semantic token correction proposal until a later authorization. Do not push.

## Rollback

Remove `.storybook/palettes.css` and the Storybook story changes, and restore this record to the accepted UI-03 baseline. Do not delete the author database.

## Evidence

Scope plan: `local/UI-04-SCOPE-PLAN.md`.
Implementation report: `local/UI-04-IMPLEMENTATION-REPORT.md`.
Screenshots: `local/ui-04-screenshots/`.
Acceptance record: `docs/development/increments/UI-04-ACCEPTANCE.md`.
UI-03 acceptance: `docs/development/increments/UI-03-ACCEPTANCE.md`.
Token correction proposal: `local/UI-04-SEMANTIC-TOKEN-CORRECTION-PROPOSAL.md`.
