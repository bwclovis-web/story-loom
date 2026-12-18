# Current design package

Workstream: design.
Package: UI-02.
Status: accepted.
HEAD at authorization: `37b125ed2ff08f5eaa343f33b781804a64062f34`.
Date: 2026-12-18.
Approving author: author instruction in the UI-02 implementation request. Acceptance authorized in the UI-02 review request after isolated verification.

Functional authority remains `docs/development/CURRENT-INCREMENT.md`. This record does not advance that increment, does not revoke a separately authorized functional package, and does not certify A-G01 through A-G16.

D0 remains open. PDS-01 through PDS-09 are approved design direction only. UI-01 is accepted only as evidence sufficient for this contract work. UI-03 and later design packages remain unauthorized.

## Allowed paths

- `src/ui/appearanceContract.ts`
- `tests/unit/appearance-contract.test.ts`

## Allowed operations

- Create the two files above.
- Define typed contracts for theme family, density, and atmosphere.
- Keep those axes separate from the existing light/dark/system appearance.
- Normalize missing, unknown, or invalid values to unset.
- Run the targeted contract tests, the existing theme tests, and typecheck.

## Isolation

- No database access. Do not open `prisma/dev.db`.
- Do not use port 2112. That port stays reserved for the accepted production build.
- No development server and no replacement build output are required for this package.
- No provider calls. No backup-mirror writes.

## Exclusions

- `src/ui/theme.ts`, `src/app/layout.tsx`, `src/app/globals.css`
- components, routes, editor, Help, labels, schema, cookies, and persistence
- `wordly-theme`, `data-theme`, the Light fallback, and existing preferences
- theme activation, palette CSS, new Tailwind tokens, gallery UI, and shell changes
- UI-03, UI-04, and push

## Dependencies

- D0-O03 dual-workstream resolution accepted on 2026-12-18.
- UI-01 accepted only as the read-only baseline for this contract.
- Existing `wordly-theme` / `data-theme` / Light fallback remain the live appearance contract.

## Acceptance criteria

- The six families, three densities, and four atmospheres parse.
- Unknown values resolve to unset.
- Unset means the current `data-theme` appearance remains the rendered appearance.
- Signature is a known family name and is not selected as a default.
- `wordly-theme`, `data-theme`, and the Light fallback are unchanged.
- Targeted tests and typecheck pass.
- Author review is still required. Tests are not acceptance.

## Stop gate

UI-02 is accepted as the typed appearance-contract baseline. Do not begin UI-03 or UI-04. Do not push.

## Rollback

Delete the two allowed files.

## Evidence

Implementation report: `local/UI-02-IMPLEMENTATION-REPORT.md`.

Isolated verification used a detached worktree at `37b125ed2ff08f5eaa343f33b781804a64062f34`. The worktree received the generated Prisma client and only the two UI-02 files. It had no gitignored `local/` scripts, no author database, and no A1-WP7a files. Baseline `pnpm typecheck` exited 0. After the two UI-02 files were applied, `pnpm exec vitest run tests/unit/appearance-contract.test.ts tests/unit/theme.test.ts` passed 2 files and 7 tests, and `pnpm typecheck` exited 0.

Outstanding integration issue: `pnpm exec tsc --noEmit --incremental false` on the author's working tree exited 2 with 12 errors, all in gitignored `local/a1-wp4/**` rehearsal scripts. UI-02 paths were not named. Those scripts remain outside this package and were not repaired. A1-WP7a files were present on that tree and were not named in the current errors.
