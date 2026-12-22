# A1-WP8 closeout

Date: 2026-12-22.

The author confirmed and authorized WP8 closeout. Portable backup versions 2 and 3 must preserve every applicable shipped WP7 lifecycle field, including ownership-transfer lineage. Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md). Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md).

This record closes A1-WP8. It does not retire the membership reader switch on published `main`, close A1, restart production, or certify A-G01 through A-G16.

## Confirmed carriage

Format version 2 remains the Series recovery format. Format version 3 keeps Series identity from version 2 and adds editorial vocabulary. Both versions carry:

- Series identity, including stored name, creation time, and Trash time
- Series membership, including series position and creation time
- Historical `seriesName`, `bookName`, and `assignmentRevision` labels
- Record `worldScope`
- Ownership-transfer lineage in `auditEntries`, with historical `Source.projectId`

No format bump was required. Version 1 remains readable and does not invent membership.

## Evidence

Isolated worktree `local/a1-closeout`, baseline `ec0b5d1ef1a690e122372f03e198c01e9293d8d2`. Disposable databases only. The author database was not opened.

- `pnpm exec vitest run --maxWorkers=1 tests/acceptance/series-backup.test.ts tests/acceptance/series-backup-consistency.test.ts tests/acceptance/ownership-transfer-recovery.test.ts tests/acceptance/ownership-transfer-writer.test.ts`
- Exit 0: 4 files, 29 tests passed
- Version 3 proof: `round-trips a version 3 backup of series membership and ownership-transfer lineage`
