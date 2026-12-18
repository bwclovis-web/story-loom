# Acceptance register

Status: A0 complete and accepted by the author on 2026-12-17. Reviewer: author. Baseline: HEAD `94c60388408adda0dfa843b0160efb5979a2ff08` on `main`, plus the uncommitted A0.3b and A0.5 working tree that was later committed as `2cc2e5d89cdbed3681cdf3c3c2ba0fbac5fd3c48`. A1-WP1 was accepted by the author on 2026-12-17. A1 is not complete. A-G01 through A-G16 are not certified.

| Gate | Requirement | Status |
|---|---|---|
| A0-G01 | Current repository baseline established | Established |
| A0-G02 | Existing implementation reconciled | Partial |
| A0-G03 | Test baseline executed and documented | Met |
| A0-G04 | Existing project data inventoried | Met for structure and hashes |
| A0-G05 | Backup and recovery demonstrated | Met with accepted exclusions |
| A0-G06 | Critical defects identified and assessed | Met as assessment |
| A0-G07 | Migration risks documented | Met as documentation |
| A0-G08 | Author-readiness requirements reconciled | Partial |
| A0-G09 | Exact A1 scope established | Partial |
| A0-G10 | Author acceptance recorded | Accepted |

A0-G10 records the author's explicit acceptance of this baseline, including the limitations below. Packaging status before this acceptance was a historical source audit without this runtime evidence.

## Evidence (2026-12-17)

Commands ran with a guard database URL and blank provider keys. The authoritative database was not the test or restore target. No migration ran. Private logs stay outside Git.

| Gate | Evidence |
|---|---|
| A0-G01 | HEAD `94c60388408adda0dfa843b0160efb5979a2ff08`. Toolchain observed with the suite: Node v24.14.1, pnpm 10.33.0, Next.js 16.4.6, Vitest 4.1.12. The accepted tree is that commit plus the uncommitted A0 remediation. |
| A0-G02 | Partial. Remediation matches the authorized A0.3b and A0.5 work: backup format v1, inventory counts, MCP startup, character-analysis progress labels, story-time fixture anchors, deterministic test expectations, and test-database setup. The 134 ADRs were not re-certified. A1 remains outside this increment. |
| A0-G03 | Met. `pnpm typecheck` exit 0. `pnpm test` exit 0: 207 files passed, 1121 tests passed, 171.67s, start 2026-12-17 20:38:23. `pnpm build` exit 0, finished 20:41:52. No skipped tests in that suite. |
| A0-G04 | Met for structure and hashes. Read-only inventory after the suite matched the pre-check fingerprint: 2 workspaces, 4 projects, 426 records, 1243 revisions, 50 finished migrations. Primary Zero draft: 39 nonempty chapters, positions 0–38. Titles and prose were not read. |
| A0-G05 | Met with accepted exclusions. On new disposable databases: SQLite snapshot `integrity_check` ok, foreign keys 0, inventory differences 0 against the live database. Latest primary and latest demo portable restores: integrity ok, foreign keys 0, inventory differences 0. Legacy primary JSON that omits `proofreadRuns`: restore ok, integrity ok, foreign keys 0; the proofread-run count differs because that file has no such key. An unsupported format version was rejected and left no content rows. Backup and persistence code did not change after that recovery. |
| A0-G06 | Met as assessment. Portable assistant rows and stored progress labels were corrected and checked. The former story-time, world URL, and MCP failures are absent from the final suite. The A0.4 hook timeouts and three deterministic expectation failures passed in the A0.5 suite. Draft kinds, the Series model, the assistant cap, and CI were assessed and not code-repaired. |
| A0-G07 | Met as documentation. Format remains `wordly.workspace-backup` version 1. `proofreadRuns` is optional and omitted when empty. Older files without the key still restore. A newer file that includes the key is rejected by an older strict reader. Series mapping stays in A1. No migration was executed. |
| A0-G08 | Partial. The written Zero-draft expectation is 39. v3.1 reference-connectivity text is unchanged. A-G01 through A-G16 remain Unverified in AUTHOR-READINESS.md. |
| A0-G09 | Partial. The preliminary A1 scope in A1-PROPOSED.md was not revised, approved, or authorized. |
| A0-G10 | Accepted by the author on 2026-12-17, including the limitations below. |

MCP startup verification passed inside `tests/acceptance/mcp-readonly` during the targeted run (6 files, 58 tests, exit 0) and again during the full suite. The adapter started, reported the disabled and revoked grants, and completed the protocol check against an isolated test database.

## Accepted limitations

- WeaveBuildRun remains SQLite snapshot-only.
- One unapplied Weave proposal is excluded from portable restoration.
- Proofread suggestion text is memory-only.
- Browser and Electron verification was not required for the A0 work packages.
- Author-readiness gates remain unverified.
- Deferred architectural and backlog items remain outstanding.

The SQLite snapshot remains the complete persisted-data recovery mechanism.

For later increments, add evidence the same way: ADR, package, commit, source path/symbol, test/command, environment/target (sanitized), expected/actual, exit code, coverage, status, reviewer/date. Never treat source support as PASS. Use AUTHOR-READINESS.md for A-G01–16.

## v3.1 author-readiness reconciliation

On 2026-12-05 the author authorized a documentation-only amendment to Master Development Backlog v3.1. A-G11 now includes the A2 reference-connectivity minimum in AUTHOR-READINESS.md and ../architecture/ux/REFERENCE-CONNECTIVITY.md. That amendment changed no gate status. A-G11 stayed Unverified. A0-G08 stayed Partial because the requirement text was reconciled and runtime evidence was still outstanding. This entry does not authorize A1, implementation, schema change, or data migration. The 2026-12-17 dispositions above are the current A0 register.

Definition of done: traceable requirements; relevant tests pass; compatibility and restore verified; permissions enforced; usable workflow; applicable accessibility; accurate failure states; help/PROGRESS updates for behavior changes; no blocking regressions; author acceptance. Corruption, lost identity/relationships, unrecoverable migration, unauthorized canon/prose, leakage and wrong-draft export block affected release.

## A1-WP1 acceptance (2026-12-17)

Status: accepted by the author on 2026-12-17. Reviewer: author. Scope: A1-WP1 only. This section does not complete A1 and does not certify A-G01 through A-G16. The A0 evidence above is unchanged.

The package adds `Series` and `SeriesMembership`, one additive migration, and an internal create path used by tests. A series belongs to one workspace. A project has zero or one membership. `seriesPosition` is nullable, and a duplicate non-null position is refused. Foreign keys are `ON DELETE RESTRICT`. `listSeriesBookProjects` still uses `seriesName`. The migration SQL contains no backfill. Format v1 still omits Series rows.

| Check | Evidence |
|---|---|
| Schema and integrity | `prisma/schema.prisma`, `prisma/migrations/20261218030000_series_identity/migration.sql`, `src/server/services/seriesIdentityService.ts`. Targeted tests cover empty series, one membership, cross-workspace refusal (`P2003`), duplicate position refusal (`P2002`), and restricted deletes. |
| No reader switch | `projectService.ts` is not in the package diff. The targeted test still resolves siblings from equal `seriesName` and creates no membership from `applyAssignments`. |
| Disposable rehearsal | `prisma migrate deploy` against `local/a1-wp1/disposable-rehearsal.db` only. `integrity_check` ok. Foreign-key violations 0. `Series` 0 rows. `SeriesMembership` 0 rows. Table-count differences against the frozen copy: those two empty tables and `_prisma_migrations` 50 to 51. Inventory comparison reported no differences in stored records, revisions, links, images, book order, packages, or imports. |
| Automated checks | Targeted file exit 0, 6 tests. `pnpm typecheck` exit 0. `pnpm test` exit 0: 208 files passed, 1127 tests passed, 183.62s, start 2026-12-17 21:20:19. `pnpm build` exit 0, finished 21:24:32. The summary reported no skipped tests. |
| Authoritative database | `prisma/dev.db` still has 50 finished migrations and no `Series` or `SeriesMembership` table. It was not byte-for-byte unchanged during the implementation window. |

### Author activity and isolated operations

The first read of the live database in the implementation session reported 1243 revisions, matching the A0 register and the preservation snapshot `backups/2026-12-18T00-52-41-722Z`. By the end of verification the same file had 1245 revisions. Its sha256 changed from `04ebe1ec7d49e1bf3f0ddd2ac67910ee221da4fc2aa0e036127dd0a2acf216be` to `379172f4c370507c30d1449d1c89ebf82db2645e67b3f8c2810c5275a6422e1d`. A read-only review on 2026-12-17 after that window still found 1245 revisions, 50 migrations, and no Series tables.

The two new revisions are on one existing record:

| Revision | Created | Source kind | Actor | Package | Body hash vs previous | Fields hash vs previous | Audit |
|---|---|---|---|---|---|---|---|
| 8 | 2026-12-18T02:11:27.290Z | `ui` | `author` | none | equal | changed | `record.update` by `author` |
| 9 | 2026-12-18T02:18:27.828Z | `ui` | `author` | none | equal | changed | `record.update` by `author` |

Those rows use the ordinary author save path. The WP1 service does not write records, revisions, sources, or audits. The disposable rehearsal copy was frozen at 1244 revisions and stayed at 1244 after its migration, so revision 9 exists only on the live file. `prisma migrate deploy` logged `disposable-rehearsal.db` and did not add the migration to `prisma/dev.db`. From the inventory taken immediately before typecheck through the inventory taken after the build, stored content did not change again.

Isolated implementation operations were the schema and migration files, Prisma client generation, the read-only online snapshot into `local/a1-wp1/`, migration of that disposable file, temporary test databases, typecheck, and the production build.

### Mandatory dependency

Authoritative Series membership activation cannot occur until portable Series backup and restoration are demonstrated. Format v1 restore does not create `Series` or `SeriesMembership` rows. A v1 round trip of a workspace that has a membership drops those rows. The SQLite snapshot remains the only full copy. WP3 against `prisma/dev.db` stays unauthorized until that recovery exists.
