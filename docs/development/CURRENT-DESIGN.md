# Current design package

Workstream: design.
Package: UI-04b.
Status: accepted, limited.
HEAD at authorization: `766c42cb2d8c0cc12a81b8acc96b700d478b0208`.
Functional HEAD at acceptance review: `1ccb28b5a3e0ee5a7705eef6e0247c6b9123f25d`.
Date: 2026-12-18.
Approving author: author instruction in the UI-04b review request. The author accepted the bounded Storybook semantic token correction and expressly authorized this limited acceptance record.

Functional authority remains `docs/development/CURRENT-INCREMENT.md`. This record does not advance that increment, does not revoke A1-WP7d or any other functional package, and does not certify A-G01 through A-G16.

D0 remains open. PDS-01 through PDS-09 are approved design direction only. UI-01 remains accepted only as evidence sufficient for the UI-02 contract work. UI-02 remains accepted at `250ccb79cb61157913a0ddd7da5fe4a9f5315c65`. UI-03 remains accepted at `ea093a460ca7d5f02fec949fda5a45d1798cb510`. UI-04 remains accepted only as the limited Storybook core palette slice at `766c42cb2d8c0cc12a81b8acc96b700d478b0208`. UI-05 and later design packages remain unauthorized. UI-08 retains the other eight approved appearances.

This limited acceptance does not complete the UI-04 roadmap row. Density and atmosphere remain outstanding UI-04 requirements. The design roadmap is unchanged.

## Accepted scope

- Field borders map to the approved `--color-input-border` in Storybook.
- Success banners map to `--color-ok-soft` and `--color-ok`.
- Information banners map to the approved info pair.
- The four accepted core palettes stay unchanged.
- Unset family and the live author application stay on the current light and dark tokens.

## Outstanding limitations

- Primary hover and active colour.
- Selected radio colour. Selected checkboxes follow an accent mix.
- Keyboard focus visibility.
- Disabled colour.
- Secondary borders, separators, and field hover.
- Compact, Comfortable, and Spacious density.
- Minimal, Refined, Balanced, and Immersive atmosphere.

These limitations do not block this limited acceptance. They do not complete UI-04, certify WCAG, or authorize the next implementation.

## Isolation retained

- No database access. Do not open `prisma/dev.db`.
- Port 2112 stays reserved for the accepted author application.
- Storybook stays on `127.0.0.1:6006` and is not published.
- Live appearance cookies, `src/app/globals.css`, `src/app/layout.tsx`, `src/ui/theme.ts`, `src/ui/appearanceContract.ts`, and shared component variant files stay unchanged.

## Exclusions

- Live theme activation and preference persistence
- Density and atmosphere rollout until a later authorization
- Unlicensed artwork and fonts
- Living Archive, Modernist, Creative Studio, and Signature palettes
- Invented production colours
- Shell, manuscript editor, and reference-workspace redesign
- Help, labels, schema, and functional workstream files
- Push and production deployment

## Stop gate

UI-04b limited acceptance is recorded. Do not begin the UI-04 completion proposal as implementation. Do not begin UI-05 or UI-08. Do not activate themes live. Do not push.

## Rollback

Remove `.storybook/semantic-corrections.css` and the UI-04b story changes, and restore this record to the limited UI-04 acceptance. Do not delete the author database.

## Evidence

Implementation report: `local/UI-04B-IMPLEMENTATION-REPORT.md`.
Screenshots: `local/ui-04b-screenshots/`.
Acceptance record: `docs/development/increments/UI-04B-ACCEPTANCE.md`.
UI-04 limited acceptance: `docs/development/increments/UI-04-ACCEPTANCE.md`.
Completion proposal: `local/UI-04-COMPLETION-PROPOSAL.md` after this acceptance.
