# Combined sensory, glossary, editorial vocabulary, calendar, Weave citations, and A3 Slice 1 acceptance

Date: 2026-12-21.

The author authorized acceptance, integration, and GitHub publication of the final verified combined release. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md).

This record accepts that combined candidate only. It does not complete A1, A3, A4, SL2-008, MRA, TPCE, SL2-011, or SL2-019. Ownership transfer remains unauthorized. Production deployment requires separate authorization. This record does not restart production, open the author database, migrate the authoritative database, or certify A-G01 through A-G16.

## Accepted identity

- Worktree: `local/integration-next-release`
- Branch: `integration/next-release`
- Baseline: `f1bf1a5caaab6915da065f6b2f5dc5673717fd99`
- Accepted fingerprint: `089cdd7efe3c71e5496730c297a839de921b737bf9d1d1fd838fd2a65e07fd92`
- Isolated BUILD_ID: `riLCoDtCpwQ_crCUsTnQL`
- Application commit: `b94a7dd4553297184c189720b4e60f1981724792`
- Publication commit: `3e8e16937eb9d997d59aa9065cee4dee85dddceb`

## Verification

Completed evidence was reused. The full suite, typecheck, isolated production build, recovery rehearsal, and isolated runtime checks were not repeated.

- Typecheck exit 0 on fingerprint `089cdd7efe3c71e5496730c297a839de921b737bf9d1d1fd838fd2a65e07fd92`
- Serial suite `pnpm exec vitest run --maxWorkers=1 --hookTimeout=30000 --testTimeout=60000`: 264 files, 1530 tests passed, exit 0
- Isolated production build exit 0, BUILD_ID `riLCoDtCpwQ_crCUsTnQL`
- Disposable recovery: pre-editorial database migrated by `prisma migrate deploy` applying only `20261221120000_editorial_vocabulary`; record and project counts unchanged; version 3 backup restored glossary=1, editorialPreferences=1, weaveBeatWorldRefs=1; `integrity_check` ok; foreign-key violations 0
- Isolated production-mode checks on disposable data covered glossary, calendar month view, sensory analysis, editorial vocabulary, Weave, and the World hub

## Published feature inventory

- MRA-01/02/03 local sensory analysis, occurrence navigation, and revision-aware staleness. No schema change. No AI transmission. No sensory quota. No prose rewrite.
- SL2-008 minimum structured glossary on Record-backed `glossary_term`. Dedicated World glossary host. No SQLite migration.
- Editorial vocabulary preferences on dedicated non-record tables. Additive migration `20261221120000_editorial_vocabulary`. Portable format version 3. Versions 1 and 2 stay readable.
- TPCE-S1a read-only calendar month and year views from existing `WorldCalendar` and `calendarYearSlots`. No schema change.
- A4-S2 Weave citations through existing availability and confirmed-membership contracts. Restore accepts legitimate series-compatible citations and still refuses invalid citations. Glossary terms stay off Weave citation listing.
- A3 Slice 1 read-only shared `NarrativeContext` resolver. Overlay version remains 1. No writes.

## Deployment requirements

Production deployment remains unauthorized. When later authorized:

- Back up the authoritative database before any schema change.
- Apply additive migration `prisma/migrations/20261221120000_editorial_vocabulary/` with the established backup-first deploy procedure. Do not reset or reseed the author database.
- Portable backups become format version 3 when the editorial store has rows. Versions 1 and 2 stay readable on this application. Older applications refuse a version 3 file before writing.
- Glossary `glossary_term` records travel in existing record arrays. An application older than this release cannot restore a portable backup that contains that type.
- Production 2112 was not restarted for this publication.
