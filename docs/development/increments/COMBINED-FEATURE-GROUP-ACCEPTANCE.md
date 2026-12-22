# Timeline filters, series chronology, plan inspection, and manuscript review acceptance

Date: 2026-12-21.

The author authorized acceptance, integration, and GitHub publication of feature-group candidate `cf857bc90d2e545cc684db08f690e38e3c026ae99cbe560139c9408b74a5cba5` once the remaining gates passed. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md).

This record accepts that candidate and the later reconciliation only. It does not complete A1, A3, A4, MRA, TPCE, SL2-011, or SL2-019. Production deployment requires separate authorization. This record does not restart production, open the author database, migrate the authoritative database, or certify A-G01 through A-G16.

## Accepted identity

- Worktree: `local/integration-feature-group`
- Branch: `integration/feature-group`
- Baseline: `25857f782ae14c4d9eb2053e8279b1841158551c`
- Earlier accepted fingerprint: `cf857bc90d2e545cc684db08f690e38e3c026ae99cbe560139c9408b74a5cba5`
- Earlier application commit: `e8b6f71db54d96f708f81188e2b67c430c0474fd`
- Preserved primary checkpoint: `b730f0393f4a342b18e875d7d24106c764af53f8` on `checkpoint/primary-chapter-profile`
- Reconciled application commit: `a7c94861181642b98147eed4936ba7809872250c`
- Merge commit on `main`: `9f91b29b1061fdac9a03b02e4c870ea6e42315f0`
- Isolated BUILD_ID: `jHrchv5aOHfGIguG0ZP2P`

The primary checkout's uncommitted chapter, character-profile, and profile-navigation work was committed on the checkpoint branch before merge. It was not discarded. Overlapping `PROGRESS.md`, styles, Write, Help, and labels were reconciled additively.

## Review

Final review found no Blocking or High findings.

The earlier medium finding that series chronology treated any sibling-resolver result as confirmed membership is corrected in `a7c9486`. When the membership reader is on and the Series schema is ready, the page names confirmed members and may show series position. When the reader is off, or the Series tables are absent, the sibling resolver still lists books that share the stored series name, and the page says that match is not confirmed series membership. Series position is not taken from membership rows in that configuration.

Retained non-blocking residuals:

- Medium: a timeline list filter hides events in the list and still leaves the previously selected event in the detail pane. Isolated browser check: Planned only showed 1 of 2 events while the detail pane still showed the established event.
- Low: `SERIES_PLANNING.beatCountLead` is unused. Manuscript review matches straight double quotes, caps stored findings, and clamps dialogue share. Weave progress inspection is book-scoped across original-plan grids, which matches its Help.

## Verification

The earlier suite on fingerprint `cf857bc9` does not certify the reconciled tree. The reconciled tree was verified again.

- Serial suite `pnpm exec vitest run --maxWorkers=1 --hookTimeout=30000 --testTimeout=60000`: 273 files, 1563 tests passed, exit 0, duration 887.63s
- Typecheck exit 0
- Isolated production build exit 0, BUILD_ID `jHrchv5aOHfGIguG0ZP2P`, directory `.next-feature-group-reconciled`
- Recovery: the candidate changes no Prisma schema, migration, or backup-format file. The published editorial recovery remains the applicable format proof. No new migration.
- Isolated browser checks on disposable `local/verify/feature-group-browser.db` at `127.0.0.1:2153`. With the membership reader on, series chronology listed both confirmed member books and labeled series order as not story chronology. With the reader off, the same books stayed listed from the stored series name, and each book said the match is not confirmed series membership. The chapter page opened. The character-development page opened and had no dossier in that fixture.

## Published feature inventory

Published to `main` at merge `9f91b29b1061fdac9a03b02e4c870ea6e42315f0`:

- TPCE-S1b timeline list filters for planned versus established, unknown time versus dated, calendar era, and linked character or place, plus advisory warning display. No schema change. Calendar save is unchanged in this release.
- TPCE-S3 read-only series chronology of existing book events after the sibling resolver returns books. Confirmed membership is indicated only when the membership reader and Series schema support it. A legacy series-name list is not called confirmed membership. Series position is a label, not story chronology. No shared-event model.
- A4-S3 series-overview planning host over each confirmed member book's existing Weave grids. No series Plan route and no series-owned grid.
- A4-S4 read-only original-plan, manuscript-link, and selected-draft inspection on a book Weave grid. No canon promotion.
- MRA-04 echo and near-repetition, MRA-05 repeated phrases and openings, MRA-06 sentence rhythm and length, and MRA-09 dialogue proportion, with revision-aware passage links. No AI transmission and no stored analysis history.
- Preserved chapter view: scene markers open the linked scene; chapter word count, chapter progress, Outliner chapter row, and style-check chapter bar include linked scenes; chapter analysis includes linked scenes.
- Preserved character profile labels and collapsed sections, and sticky profile section navigation with Back to top.

## Later authorizations

These authorizations were recorded here as later work. Ownership transfer, A3 Slice 2, and calendar-save preview were later accepted and published. Chronology export remains withheld.

- Ownership transfer: bounded Option A writer, with reviewed `Record.projectId` relocation, PROJECT_RULES writer naming, replacement Help and leave-preview wording, and disposable-database recovery proof. No schema change, format bump, or new Source kinds. Option C remains the fallback and requires review if Option A cannot meet the recovery invariants.
- A3 Slice 2: story-point filtering, conversation-history filtering, dossier restrictions, and mode-aware context rules. No new persistence fields. A3 Slice 3 remains unauthorized.
- Calendar save: preview the save, preserve structured dates the new calendar can still represent, and clear only dates that would become invalid after explicit confirmation.
- Chronology export: authorized only through an existing export path after that path's owner is confirmed. The manuscript context export and the PDF compile export are separate paths, and neither currently owns a chronology listing. Implementation of this slice stays withheld until that owner is confirmed.

## Deployment requirements

Production deployment remains unauthorized. When later authorized:

- No new migration. Do not reset or reseed the author database.
- Portable format stays version 3 when editorial rows exist. Versions 1 and 2 stay readable.
- Replace the running server with this build only after a fresh backup, and keep the previous published dist until the new process is confirmed.
- During this publication, port 2112 was still the previously published server, BUILD_ID `gylKT-GYwNn-yQLgsvfuY`. This publication did not restart it.
