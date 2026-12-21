# Timeline filters, series chronology, plan inspection, and manuscript review acceptance

Date: 2026-12-21.

The author authorized acceptance, integration, and GitHub publication of feature-group candidate `cf857bc90d2e545cc684db08f690e38e3c026ae99cbe560139c9408b74a5cba5` once the remaining gates passed. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md).

This record accepts that candidate only. It does not complete A1, A3, A4, MRA, TPCE, SL2-011, or SL2-019. Ownership transfer remains unauthorized. A3 Slice 2, calendar-save preservation, and chronology export remain unresolved author decisions. Production deployment requires separate authorization. This record does not restart production, open the author database, migrate the authoritative database, or certify A-G01 through A-G16.

GitHub publication to `main` is withheld. The primary checkout has overlapping uncommitted work in shared labels, Help, styles, Write, and `PROGRESS.md`. That work is outside this candidate.

## Accepted identity

- Worktree: `local/integration-feature-group`
- Branch: `integration/feature-group`
- Baseline: `25857f782ae14c4d9eb2053e8279b1841158551c`
- Accepted fingerprint: `cf857bc90d2e545cc684db08f690e38e3c026ae99cbe560139c9408b74a5cba5`
- Isolated BUILD_ID: `f9qn41EZSweVhMQTUrXgv`
- Application commit: `e8b6f71db54d96f708f81188e2b67c430c0474fd`

## Review

Final review found no Blocking or High findings.

Retained non-blocking residuals:

- Medium: a timeline list filter hides events in the list and still leaves the previously selected event in the detail pane. Isolated browser check: Planned only showed 1 of 2 events while the detail pane still showed the established event.
- Medium: series chronology treats any sibling-resolver result as confirmed membership, including the label fallback when the membership reader is off. The certified production configuration keeps the reader on.
- Low: `SERIES_PLANNING.beatCountLead` is unused. Manuscript review matches straight double quotes, caps stored findings, and clamps dialogue share. Weave progress inspection is book-scoped across original-plan grids, which matches its Help.

## Verification

The full regression was not repeated. It already passed on this fingerprint.

- Serial suite `pnpm exec vitest run --maxWorkers=1 --hookTimeout=30000 --testTimeout=60000`: 272 files, 1558 tests passed, exit 0, duration 2176.60s
- Typecheck exit 0
- Isolated production build exit 0, BUILD_ID `f9qn41EZSweVhMQTUrXgv`, directory `.next-feature-group-release`
- Recovery: the candidate changes no Prisma schema, migration, or backup-format file. The published editorial recovery remains the applicable format proof. No new migration.
- Isolated browser checks on disposable `local/verify/feature-group-browser.db` at `127.0.0.1:2152`. Manuscript review reported the saved chapter, opened a pinned passage, and kept the revision and body identity in the address. The planned-event filter reduced the timeline list. Series chronology listed both member books and labeled series order as not story chronology. Series plan inspection linked the existing Weave grid and showed the empty book state. Weave progress inspection showed one mapped beat, one unmapped beat, and the planned event by title. After those checks the disposable database still had 2 projects, 3 events, 2 beats, and 1 record.

## Published feature inventory

Publication to `main` is withheld. The accepted inventory is:

- TPCE-S1b timeline list filters for planned versus established, unknown time versus dated, calendar era, and linked character or place, plus advisory warning display. No schema change. Calendar save is unchanged.
- TPCE-S3 read-only series chronology of existing book events after the sibling resolver returns member books. Series position is a label, not story chronology. No shared-event model.
- A4-S3 series-overview planning host over each confirmed member book's existing Weave grids. No series Plan route and no series-owned grid.
- A4-S4 read-only original-plan, manuscript-link, and selected-draft inspection on a book Weave grid. No canon promotion.
- MRA-04 echo and near-repetition, MRA-05 repeated phrases and openings, MRA-06 sentence rhythm and length, and MRA-09 dialogue proportion, with revision-aware passage links. No AI transmission and no stored analysis history.

## Deployment requirements

Production deployment remains unauthorized. When later authorized:

- No new migration. Do not reset or reseed the author database.
- Portable format stays version 3 when editorial rows exist. Versions 1 and 2 stay readable.
- Replace the running server with this build only after a fresh backup, and keep the previous published dist until the new process is confirmed.
- During this review, port 2112 was still the published server, BUILD_ID `gylKT-GYwNn-yQLgsvfuY`. This acceptance did not restart it.
