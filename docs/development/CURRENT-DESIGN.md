# Current design package

Workstream: design.
Package: UI-03.
Status: accepted.
HEAD at authorization: `be2a14f36460f681e7aaffacdb31b56732529878`.
HEAD at acceptance: `946591e381e95325f91e144f8d99e804bf74918a`.
Date: 2026-12-18.
Approving author: author instruction in the UI-03 acceptance review. The author accepted the documented Help-test baseline reconciliation and authorized UI-03 acceptance if no UI-03 blocking findings remained.

Functional authority remains `docs/development/CURRENT-INCREMENT.md`. This record does not advance that increment, does not revoke a separately authorized functional package, and does not certify A-G01 through A-G16.

D0 remains open. PDS-01 through PDS-09 are approved design direction only. UI-01 remains accepted only as evidence sufficient for the UI-02 contract work. UI-02 remains accepted at `250ccb79cb61157913a0ddd7da5fe4a9f5315c65` as the typed appearance-contract baseline. UI-04 and later design packages remain unauthorized.

## Accepted scope

UI-03 is the isolated Storybook appearance and component environment. Storybook 11.0.7, `@storybook/nextjs-vite` 11.0.7, `@storybook/addon-a11y` 11.0.7, `@storybook/addon-docs` 11.0.7, and `vite` 8.3.5 are development-only dependencies. Storybook development binds to `127.0.0.1:6006`. Stories use existing shared components, synthetic fixtures, and the accepted UI-02 appearance contracts. Family and atmosphere do not change colours. UI-04 palettes are not applied.

The acceptance record is [increments/UI-03-ACCEPTANCE.md](increments/UI-03-ACCEPTANCE.md). Evidence is in [ACCEPTANCE-REGISTER.md](ACCEPTANCE-REGISTER.md).

## Isolation

- No database access. Do not open `prisma/dev.db`.
- Do not use port 2112. That port stays reserved for the accepted production build.
- Storybook stays on localhost and is not published.
- No provider calls. No backup-mirror writes.
- Synthetic fixtures only. No Prisma-backed component imports.
- Do not change live appearance cookies or preferences.

## Known limitation

`tests/unit/help.test.ts` fails because `/projects/[projectId]/plan/weave/build` has no `page.tsx` or `route.ts`. The same failure occurs on clean `946591e` and on that commit with only the UI-03 files. The earlier isolated full suite on `be2a14f` also did not pass entirely: 220 files passed, 1 failed, 1192 tests passed, 1 failed. This acceptance does not repair Help or add the missing Weave routes.

## Stop gate

UI-03 is accepted. Stop for author review. Do not begin UI-04. Do not push, publish Storybook, or modify the authoritative database.

## Rollback

Remove the Storybook files and dependencies, restore `package.json`, `pnpm-lock.yaml`, and `.gitignore`, and restore this record to the accepted UI-02 baseline.

## Evidence

Scope plan: `local/UI-03-SCOPE-PLAN.md`.
Implementation report: `local/UI-03-IMPLEMENTATION-REPORT.md`.
Acceptance record: `docs/development/increments/UI-03-ACCEPTANCE.md`.
