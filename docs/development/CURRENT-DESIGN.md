# Current design package

Workstream: design.
Package: UI-04c.
Status: accepted.
HEAD at acceptance: `3e9802db1394c0f2d92c166310be6ad5982cebc4`.
Date: 2026-12-19.
Approving author: author instruction after review of the supplied UI-04c screenshots. The author accepted UI-04c as the verified initial Storybook appearance-composition foundation.

Functional authority remains `docs/development/CURRENT-INCREMENT.md`. This record does not advance that increment, does not revoke A2 SL2-018 or any other functional package, and does not certify A-G01 through A-G16.

D0 remains open. PDS-01 through PDS-09 are approved design direction only. UI-02 remains accepted at `250ccb79cb61157913a0ddd7da5fe4a9f5315c65`. UI-03 remains accepted at `ea093a460ca7d5f02fec949fda5a45d1798cb510`. UI-04 core palettes remain accepted at `766c42cb2d8c0cc12a81b8acc96b700d478b0208`. UI-04b remains accepted at `3e9802db1394c0f2d92c166310be6ad5982cebc4`. UI-05 and later design packages remain unauthorized. UI-08 retains the other eight approved appearances.

## Accepted foundation

- Four initial appearances.
- Theme-aware interaction candidate tokens.
- Independent appearance dimensions.
- Three density levels.
- Four atmosphere composition levels.
- Demonstrated keyboard focus.
- Reported verification of 48 combinations.

## Known limitations

- Atmosphere ornamentation is a technical demonstration, not final approved production artwork.
- Placeholder surfaces are not accepted as completed Narravell workspace designs.
- Narrow reference-row metadata still requires horizontal scrolling.
- Typography hierarchy and workspace-specific visual treatments remain part of the redesign.
- Production appearance integration remains outstanding.
- WCAG conformance is not certified.

## Isolation retained

- No database access. Do not open `prisma/dev.db`.
- Do not restart or use port 2112 for design verification.
- Storybook stays unpublished.
- Live appearance cookies, `src/app/globals.css`, `src/app/layout.tsx`, `src/ui/theme.ts`, and `src/ui/appearanceContract.ts` remain unchanged by this acceptance.
- A2 SL2-018 owns the uncommitted reference picker, World hub host, Help, labels, and its tests.

## Stop gate

UI-04c is accepted as the Storybook appearance-composition foundation. Do not begin UI-05, UI-06, UI-07, or UI-08. Do not activate live themes. Do not push or deploy.

## Rollback

Revert the UI-04c commit after it exists, or restore this record to the UI-04c authorization. Do not delete the author database.
