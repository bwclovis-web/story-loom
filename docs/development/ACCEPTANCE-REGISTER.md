# Acceptance register

Status: A0 complete and accepted by the author on 2026-12-17. Reviewer: author. Baseline: HEAD `94c60388408adda0dfa843b0160efb5979a2ff08` on `main`, plus the uncommitted A0.3b and A0.5 working tree that was later committed as `2cc2e5d89cdbed3681cdf3c3c2ba0fbac5fd3c48`. A1-WP1, A1-WP2, A1-WP8a, and A1-WP3 were accepted by the author on 2026-12-17. A1-WP4 Phase A was accepted by the author on 2026-12-18. The A1-WP4 version 2 portable backup consistency correction was accepted by the author on 2026-12-18. A1-WP4, including cutover Checkpoints A through K, was accepted by the author on 2026-12-18. A1-WP5, atomic series book ordering, was accepted by the author on 2026-12-18. A1-WP6, the Series workspace, library integration, and book navigation, was accepted by the author on 2026-12-18. A1-WP7a, Series creation and membership management, was accepted by the author on 2026-12-18. A1-WP7b, Series Trash, restoration, and protected deletion, was accepted by the author on 2026-12-18. A1-WP7c, the read-only Series detachment dependency preview, was accepted by the author on 2026-12-18. A1-WP7e, assignment, mapping, and template reconciliation, was accepted by the author on 2026-12-19. SL2-030-A, bounded manuscript-independent project creation, was accepted by the author on 2026-12-19. UI-06 reference workspaces were accepted by the author on 2026-12-19. The corrected combined WP7e, SL2-030-A, and UI-06 release, including the Windows compatibility correction, was accepted by the author on 2026-12-19. The bounded Character Profile Relationships defect correction was accepted by the author on 2026-12-20. The corrected bounded A1-WP7d reviewed-removal package was accepted by the author on 2026-12-20. The verified combined WP7d and Character Profile Relationships integration candidate was accepted by the author on 2026-12-20. The bounded A1-WP7d simple reference-copying package was accepted, published as `a2d823f1e542f65de00775aeee53768d828b42cf`, and deployed on 2026-12-20. Historical `main` after CHAR-CTX publication was `b0ed26785934ac684283bb45c1669cc060e49550`. Previous published documentation baseline was `8f49ea8065aee6a8727e1a2b0054f9c33e46e884`. Previous published `main` was `9ebb6410ac06ec5f391aa839e6fdb756747db49c`. Current published `main` is `71d8f2e458a41cbf8e663601cd8cda988771cd13`. Combined-release publication commit is `d7e71014049f885d04be4e22382c13cbefb02794`. A1 is closed on 2026-12-22. On 2026-12-20 the author authorized bounded unshare and remap candidate corrections, the P0 Upgrade integrity correction, Option A in principle, and WP7f recovery-prerequisite planning. Those authorizations are not acceptance. SL2-030 as a whole is not complete. A-G01 through A-G16 are not certified.

Later reconciliation on 2026-12-20 verified published `main` as `8f49ea8065aee6a8727e1a2b0054f9c33e46e884` and live production BUILD_ID as `MIgrTwEiMbZ_w7d3V_L3f`. That published identity is now historical. Previous published `main` was `9ebb6410ac06ec5f391aa839e6fdb756747db49c`. Current published `main` is `71d8f2e458a41cbf8e663601cd8cda988771cd13`. Combined-release publication commit is `d7e71014049f885d04be4e22382c13cbefb02794`. The opening status labels `b0ed26785934ac684283bb45c1669cc060e49550` as the historical `main` after CHAR-CTX publication. Later specification acceptances and implementation authorizations recorded in [CURRENT-INCREMENT.md](CURRENT-INCREMENT.md) are not package acceptance unless a later section records that acceptance. A1 is closed on 2026-12-22. A-G01 through A-G16 remain uncertified.

Later reconciliation on 2026-12-21 records the combined next-release application commit `b94a7dd4553297184c189720b4e60f1981724792`. Previous published `main` before that application commit was `f1bf1a5caaab6915da065f6b2f5dc5673717fd99`. Production remains BUILD_ID `ugFZpstyxJu_eHxLExm0T` until a separately authorized deployment. The earlier current-`main` sentences naming `71d8f2e458a41cbf8e663601cd8cda988771cd13` and `9ae81e3195189e2f3b7a9fbd79fef533ace3aed7` are historical.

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

## A1-WP2 acceptance (2026-12-17)

Status: accepted by the author on 2026-12-17. Reviewer: author. Scope: A1-WP2 only. This section does not complete A1, does not authorize A1-WP3 through A1-WP8, and does not certify A-G01 through A-G16. The A0 evidence and the A1-WP1 section above are unchanged.

The package adds a read-only preview of legacy `Project.seriesName` values. Grouping uses the exact stored string inside one workspace. Blank names stay standalone. Case and whitespace variants stay separate and are flagged. Trashed projects are listed and are not proposed as members. `bookName` is preserved. `seriesPosition` stays null. Apply mapping is disabled. `listSeriesBookProjects` is not in the package diff and still resolves siblings from `seriesName`. The preview SQL reads `Workspace` and `Project` only.

| Check | Evidence |
|---|---|
| Read-only preview | `src/domain/seriesMappingPreview.ts`, `src/server/services/seriesMappingPreviewService.ts`, `src/components/library/SeriesMappingPreview.tsx`, `src/app/(site)/workspaces/[workspaceId]/series-mapping/page.tsx`. The service selects legacy columns. The rendered control is a disabled button and the markup has no form. |
| Legacy schema | Targeted acceptance test on a disposable database stopped at `20261125180000_manuscript_story_anchors`: no `Series` or `SeriesMembership` table, preview produced, row counts unchanged. A fully migrated disposable database stayed at zero Series and SeriesMembership rows. |
| Browser smoke | Disposable `local/a1-wp2/browser.db`, not `prisma/dev.db`. Desktop and narrow screenshots show the preview-only banner, separate case variants, a standalone project, a trashed project that is not proposed, stored designations, and unset series position. A later read-only check of that file still had the five seeded projects, the seeded names and assignment revisions, zero content revisions, 50 finished migrations through the pre-Series cutoff, and no Series tables. |
| Automated checks | Recorded implementation result, not re-executed in this review. Targeted run exit 0, 3 files, 14 tests. `pnpm typecheck` exit 0. `pnpm test` exit 0: 210 files passed, 1137 tests passed, 175.09s, start 2026-12-17 21:53:38. `pnpm build` exit 0, Next.js 16.4.6. The summary reported no skipped tests. Those totals are the accepted WP1 suite plus the two new test files (10 tests). |
| Authoritative database | Not migrated. Both inventories and a later read-only check show 50 finished migrations, last `20261125180000_manuscript_story_anchors`, and no `Series` or `SeriesMembership` table. The file was not byte-for-byte unchanged. |

### Author activity during the implementation window

Inventories `local/a1-wp2/authoritative-before.json` (2026-12-18T02:44:28.855Z) and `local/a1-wp2/authoritative-after.json` (2026-12-18T03:01:54.540Z) differ in 57 stored-content paths, all in one existing project. Totals moved from 426 records and 1247 revisions to 430 records and 1262 revisions. Workspaces stayed 2. Projects stayed 4. Links stayed 7. Images stayed 78. Protected records stayed 269. Change packages stayed 79. Imported files stayed 77. Book order stayed 48 chapters and 146 scenes. No record was removed. Invalid revision hashes stayed 0.

The delta is 4 new `character_dossier` records and 11 updated `character_dossier` records, totaling 15 new revisions. Every new revision in the inventories has source kind `ui`, no package, and a valid content hash. A read-only lookup of those revision keys found source kind `ui`, actor `author`, and no package. The matching audits are 4 `record.create` and 11 `record.update`, each by `author` with no package. Some of the updated rows changed title or body hashes. Authority, protection, and position on those updated rows did not change. The preview service does not write records, revisions, sources, or audits.

The reported file hashes for that window were `c9e22fabcbf9ac8538b609281465aacdebbdd7fbce8a71883cfd4c77114e72a4` before the package and `afd3cec9b10ebd4085a9d9f6f3e7ead8973aac73baf376349727bca628a305a8` after verification. This review did not recompute those two hashes from retained file copies. A read-only check after the after-inventory, while the app on port 2112 was still running, found 432 records, 1264 revisions, the same 50 migrations, and no Series tables. The two revisions newer than the after-inventory are also `character_dossier` creates with source kind `ui`, actor `author`, and no package. Their audits are `record.create` by `author`. That later state is ordinary author activity after the reported window. It is not a migration.

### Mandatory dependency

Authoritative Series membership activation cannot occur until portable Series backup and restoration are demonstrated. WP2 does not add that format and does not activate membership. The SQLite snapshot remains the only full copy.

## A1-WP8a acceptance (2026-12-17)

Status: accepted by the author on 2026-12-17. Reviewer: author. Scope: the early portable Series recovery slice of A1-WP8 and SL2-007 only. This section does not complete A1, does not complete the rest of A1-WP8, does not authorize A1-WP3, does not activate Series membership, does not migrate the authoritative database, and does not certify A-G01 through A-G16. The A0 evidence and the A1-WP1 and A1-WP2 sections above are unchanged.

`wordly.workspace-backup` version 2 carries `Series` and `SeriesMembership` when the workspace being backed up has one or more Series rows, including an empty series and a series in the Trash. Version 1 remains the file when both Series tables are absent and when both tables exist but that workspace has no Series rows. Version 1 files stay readable and do not create membership. `seriesName` stays a label. A version 2 restore into a database that lacks either Series table, or that has a partial Series schema, is rejected before any write and does not create the tables. The SQLite snapshot remains the complete persisted-data copy. `WeaveBuildRun` and proofread suggestion text stay out of the portable file. The sync bundle is unchanged.

| Check | Evidence |
|---|---|
| Version 1 compatibility | Disposable database stopped at `20261125180000_manuscript_story_anchors` writes version 1 with no series keys and restores into both a legacy target and a migrated target without creating membership. The frozen `tests/fixtures/legacy` version 1 file restores into a migrated disposable database with zero Series and SeriesMembership rows. Those fixture bytes were not regenerated. |
| Version 2 contents | A migrated disposable workspace with Series rows writes version 2. Both `series` and `seriesMemberships` are present. An empty trashed series, a series name with surrounding spaces, null positions, position 0, position 2, a trashed member project, a standalone project, and a label-only project round-trip. Preserve mode keeps series ids. Remap issues new `ser_` ids and keeps position. |
| Consistent series snapshot | Workspace, projects, the Series schema probe, series rows, and memberships are read in one transaction. The exported memberships come from that snapshot. The rest of the portable payload still uses the existing follow-on reads. |
| Partial schema | Backup creation throws, and does not emit version 1, when only one Series table exists and when a required column is missing. Version 2 restore onto a partial or absent schema returns `SERIES_SCHEMA_REQUIRED` and does not write. |
| Invalid memberships | Duplicate membership, a membership workspace id from another workspace, a repeated non-null position, and a dangling series id return `BACKUP_INTEGRITY` with unchanged target counts. Format version 3 returns `UNSUPPORTED_FORMAT_VERSION`. A version 1 body labeled version 2 returns `SCHEMA_INVALID`. |
| No partial write | Those refusals happen before the restore transaction. A `beforeCommit` throw rolls back to zero workspaces, series, and memberships. |
| No automatic migration | Version 2 restore does not call `prisma migrate` or `CREATE TABLE`. A legacy target still has no Series table after the refusal. |
| Integrity | The version 2 preserve restore reported `PRAGMA integrity_check` `ok` and `PRAGMA foreign_key_check` 0. Inventory comparison of that workspace, including series identity, had no differences. |
| Automated checks | Recorded implementation result, not re-executed in this review. `pnpm typecheck` exit 0. `pnpm test` exit 0: 211 files, 1144 tests, 0 skipped, start 22:45:18, duration 177.59s. `pnpm build` exit 0, Next.js 16.4.6. `DATABASE_URL` was unset and provider keys were empty. Tests create disposable databases under the OS temp directory. |
| Authoritative database | Not migrated and not used as a backup or restore target. Before implementation: sha256 `59db589890dfeaad6ff047a2120856598325f4b35982444f34845dacbcf0668e`, 271,659,008 bytes, 50 finished migrations, last `20261125180000_manuscript_story_anchors`, no Series tables. After the suite and build: sha256 `5fdc4fc1a41142f4c014f9a8f3a4b7333a514625d47f1d5d8e7fd470336c0601`, 278,523,904 bytes, the same 50 migrations, and still no Series tables. The file was not byte-for-byte unchanged. |

### Author activity during the implementation window

Inventories `local/a1-wp8a/authoritative-before.json` (2026-12-18T03:36:14.710Z) and `local/a1-wp8a/authoritative-after.json` differ in five stored-content paths, all in one existing project. Image totals moved from 81 to 84. That project's image count moved from 80 to 83, and its audit count moved from 1790 to 1796. Workspaces stayed 2. Projects stayed 4. Records stayed 432. Revisions stayed 1264. Protected records stayed 269. Change packages stayed 79. Imported files stayed 77. Dictionary entries stayed 72. Links stayed 7. Book order stayed 48 chapters and 146 scenes.

A read-only lookup, excluding summaries and details, found exactly six audits in that window, all by actor `author`: three `record.image.add` and three `record.image.set_primary`, paired about two seconds apart at 03:37:30Z, 03:45:10Z, and 03:49:51Z. The three new images are PNG files of 2,286,865, 2,186,398, and 2,380,749 bytes. Their sizes account for the file growth of 6,864,896 bytes. `imageService` writes those two actions with actor `author` for an image added from the app. The test suite uses its own temporary databases and was run with `DATABASE_URL` unset. This package does not add an image writer.

After the verification fingerprint at 2026-12-18T03:50:04.457Z, the same read found one more `record.image.add` and one more `record.image.set_primary` by `author` at 03:53:44Z, for a PNG of 2,831,765 bytes. A review-time read of `prisma/dev.db` found sha256 `fcd2b694205e51b141207adecea1f311f7df969a0460ffeb4a5f6272777aafb5` and 281,358,336 bytes, still 50 finished migrations, last `20261125180000_manuscript_story_anchors`, and no Series tables. The app on port 2112 was running, so a later author save can change the file again. That later state is ordinary author activity. It is not a migration and it is not a restore.

### Portable recovery prerequisite

The previously established prerequisite is satisfied for disposable membership activation: a workspace that has Series rows can be backed up as version 2 and restored onto a new database that already has both Series tables, and a version 1 file still restores without inventing membership. This does not authorize A1-WP3, authoritative membership activation, or migration of `prisma/dev.db`.

### Known limitation

When a workspace has no Series rows, inventory omits the `series` key even if the Series tables exist. An empty list would have differed from the frozen legacy inventories, which have no such key, and those fixture files must not be regenerated. A workspace that has Series rows still includes the key, so a lost series id or a changed position remains a difference. The approved plan's inventory paragraph asked for an empty list when the tables exist. The numbered acceptance criteria are still met: populated series identity compares, and the frozen version 1 fixtures still restore.

## A1-WP3 acceptance (2026-12-17)

Status: accepted by the author on 2026-12-17. Reviewer: author. Scope: A1-WP3 only. This section does not complete A1, does not authorize A1-WP4, does not authorize migration or membership activation on `prisma/dev.db`, and does not certify A-G01 through A-G16. The A0 evidence and the A1-WP1, A1-WP2, and A1-WP8a sections above are unchanged.

Confirmation is a separate action from the preview. The page shows the mapping, requires the checkbox "I confirm this mapping.", and submits "Confirm and apply this mapping." The server action refuses a post that does not carry that confirmation. Apply then runs in one transaction. It creates one Series row per exact stored name and a membership only for each proposed live project, with `seriesPosition` null. Standalone projects and trashed projects get no membership. A second confirmation of the same preview returns `already_applied` and does not add series, memberships, or audits. A changed project set or assignment revision returns `STALE_PREVIEW` and leaves no new rows. A project that already belongs to another series returns `DUPLICATE_TARGET` and rolls back. A database without both Series tables, or with a partial Series schema, returns `SERIES_SCHEMA_REQUIRED` and is not migrated. `listSeriesBookProjects` is not in the package diff and still resolves siblings from `seriesName`.

| Check | Evidence |
|---|---|
| Explicit confirmation | `SeriesMappingPreview` renders a required checkbox and submit button only when the Series schema is ready and a group is proposed. `applySeriesMappingFormAction` redirects without writing when `confirm` is not `yes`. |
| Transaction and refusal | `applyConfirmedSeriesMapping` writes inside `db.$transaction`. The acceptance test rejects a stale assignment revision and a changed project title with zero series rows, and rejects a pre-existing other-series membership without replacing it. |
| Idempotent repeat | The same preview token applied twice is `already_applied`, with unchanged series, membership, and `series.membership.apply` counts. |
| Preservation | The apply path does not update projects, records, revisions, or images. The acceptance test keeps record fingerprints, revision counts, project ids, stored `seriesName`, stored `bookName`, and `assignmentRevision`. Series positions on the new memberships are null. |
| Unmigrated database | A disposable database stopped at `20261125180000_manuscript_story_anchors` returns `SERIES_SCHEMA_REQUIRED`. A partial `Series` table returns the same code and does not create `SeriesMembership`. |
| Readers | `listSeriesBookProjects` still returns exact `seriesName` siblings. The case-variant project is not treated as a sibling of the other spelling. |
| Version 2 recovery | The acceptance test backs up the applied invented workspace as format version 2, restores it into a new migrated database, and compares equal series identities. That restore reported `PRAGMA integrity_check` `ok` and `PRAGMA foreign_key_check` 0. |
| Disposable rehearsal | `local/a1-wp3/rehearsal-source.db` is an online snapshot with 50 migrations and no Series tables. `local/a1-wp3/rehearsal.db` is the migrated copy: 51 migrations, last `20261218030000_series_identity`, integrity `ok`, foreign keys 0, 2 series, 3 memberships, 0 non-null positions, 3 membership audits. Record, revision, and image identity hashes match the unmigrated snapshot: 432 records, 1264 revisions, 88 images. |
| Browser smoke | Disposable `local/a1-wp3/browser.db` on `127.0.0.1:2113`, not `prisma/dev.db`. The production server logged Ready in 309ms. After confirmation the file has the reported series ids, 3 memberships, null positions, preserved invented names and designations, no membership for the standalone or trashed project, and 3 membership audits. Integrity `ok`, foreign keys 0. |
| Disposable server stop | The 2113 process was stopped with `taskkill` after that check. The terminal then shows exit code 1 and no startup error. That code is the killed process. It is not a failed start. The author's server on port 2112 was left running. |
| Automated checks | This review re-ran `pnpm typecheck` (exit 0) and `pnpm test` with `DATABASE_URL` and `WORDLY_LIBRARY_DIR` unset and provider keys empty. Exit 0: 212 files passed, 1148 tests passed, 0 skipped reported, start 2026-12-17 23:24:50, duration 202.04s. Tests use temporary databases. The production build was not rebuilt during this review because port 2112 was serving `.next`. The implementation report records `pnpm build` exit 0 on Next.js 16.4.6, and the disposable server started from that build. |
| Authoritative database | Not migrated and not a confirmation target. Still 50 finished migrations, last `20261125180000_manuscript_story_anchors`, no Series tables, and no `series.membership.apply` audit. It was not byte-for-byte unchanged. |

### Author activity during the implementation window

Inventories `local/a1-wp3/authoritative-before.json` (2026-12-18T04:03:17.317Z) and `local/a1-wp3/authoritative-after.json` (2026-12-18T04:15:48.503Z) differ in nine stored-content paths, all on one existing project: the image count, seven image rows, and the audit count. Images moved from 86 to 93. Workspaces stayed 2. Projects stayed 4. Records stayed 432. Revisions stayed 1264. Protected records stayed 269. Links stayed 7. Change packages stayed 79. Imported files stayed 77. Dictionary entries stayed 72. Invalid revision hashes stayed 0.

A read-only lookup for that window found 7 new images and 6 audits, all by actor `author`: 4 `record.image.add` and 2 `record.image.set_primary`. There was no `series.membership.apply` audit. The reported file hashes for that window were `78e7b220b21aa8866739a4923e96c0ac7ee05159130e91bf70567fce75071ec3` (283,611,136 bytes) and `1a28b1dde0565289ea95f1baa5857ac99dabf31d34fca675d551f70b0cd324a1` (300,359,680 bytes). This review did not recompute those two hashes from retained file copies. The image growth is ordinary author image activity. It is not a migration and it is not membership activation.

A later read-only check, while the app on port 2112 was still running, found 94 images, the same record and revision counts, the same 50 migrations, and still no Series tables. Audits newer than the after-inventory are author image adds and primary-image changes. That later state is ordinary author activity after the reported window.

### Known residuals

The Help section's first sentence still calls the page a read-only preview. The following paragraphs describe confirmation. After a successful confirmation, the page lead still says nothing has been created or changed, and the info line repeats the "Confirmed series" heading. The result banner states whether membership was created or was already applied. `seriesName` remains the live sibling key. A1-WP4 is not authorized.

### Remaining authorization

None for A1-WP4, for `pnpm db:deploy` against `prisma/dev.db`, or for membership activation on that file. The SQLite snapshot remains the complete persisted-data copy.

## A1-WP4 Phase A acceptance (2026-12-18)

Status: accepted by the author on 2026-12-18. Reviewer: author. Scope: A1-WP4 Phase A only. This section does not complete A1-WP4 or A1, does not turn `WORDLY_SERIES_MEMBERSHIP_READER` on for the authoritative application, does not authorize migration or membership activation on `prisma/dev.db`, does not amend `PROJECT_RULES.md`, and does not certify A-G01 through A-G16. The A0 evidence and the A1-WP1, A1-WP2, A1-WP8a, and A1-WP3 sections above are unchanged.

`WORDLY_SERIES_MEMBERSHIP_READER` defaults off. Only the exact value `on` enables membership-based sibling resolution. While the gate is off, `listSeriesBookProjects` keeps exact `seriesName` matching, including when `SeriesMembership` rows exist. When the gate is on, a database without either Series table keeps that label reader, a partial Series schema fails with `SERIES_SCHEMA_REQUIRED` and is not migrated, and a ready schema uses confirmed live membership only. An unconfirmed label does not establish membership. `listSeriesBookProjects` remains the single sibling resolver. The `prisma/schema.prisma` change is comments only.

| Check | Evidence |
|---|---|
| Gate semantics | `src/server/services/seriesReaderMode.ts`. `tests/unit/seriesReaderMode.test.ts` accepts only `on` and rejects unset, empty, `ON`, `On`, `true`, `1`, `yes`, `enabled`, and values with surrounding spaces. |
| Gate off | `tests/acceptance/series-membership-reader.test.ts` keeps exact label siblings when membership rows exist, excludes a case variant, and leaves a standalone project empty. Assistant series scope follows the label. Chapter scope stays on the viewing project. An unlocked manuscript update is refused. |
| Gate on | The same file covers a legacy schema, a partial schema, confirmed membership ordered by `bookName` rather than `seriesPosition`, an unconfirmed label, a standalone project, a trashed project, a trashed series, and cross-workspace isolation. Series-shared reference reads follow the member set. The reads do not change record, revision, audit, or project counts. |
| Single resolver | Production sibling callers still use `listSeriesBookProjects`. Character development and the relationships page consult the gate only so the off path keeps the previous label check. `listSeriesWeaveBeats` stays workspace-wide. |
| WP3 wording | Help describes the grouping as a preview and confirmation as a separate write. After confirmation, the mapping lead and info banner say membership was saved and that sharing still follows the stored series name. |
| Version 2 restore | A version 2 backup of members whose labels differ restores, and gate-on siblings are those members. A version 2 file with matching labels, a series-scoped relation, and no memberships can be created. Restore returns `BACKUP_INTEGRITY` and writes nothing. Version 1 still uses the trimmed label check. |
| Browser smoke | Disposable `local/a1-wp4/browser/storyloom.db` on `127.0.0.1:2113`, not `prisma/dev.db`. The confirmed lead, confirmed status banner, and Help preview-versus-confirmation sentences were present. The disposable file has 1 series, 2 memberships, and 0 non-null positions. Integrity `ok`, foreign keys 0. |
| Automated checks | This review re-ran `pnpm typecheck` (exit 0, start 2026-12-18T12:42:19Z) and `pnpm test` with `DATABASE_URL`, `WORDLY_LIBRARY_DIR`, and `WORDLY_SERIES_MEMBERSHIP_READER` unset and provider keys empty. Exit 0: 214 files passed, 1159 tests passed, start 07:42:52, duration 179.40s. The summary reported no skipped tests. `pnpm build` with `WORDLY_DIST_DIR=.next-wp4` exit 0, start 2026-12-18T12:42:50Z, Next.js 16.4.6. Tests use temporary databases. |
| Authoritative database | Not migrated and not a confirmation target. Review fingerprint at 2026-12-18T12:46:01.122Z: sha256 `3eec13163a9255beb53b7ba37b1a15bd35fef65f4758afa3a9bff66dcdaae3bd`, 305045504 bytes, `integrity_check` ok, foreign keys 0, 50 finished migrations, last `20261125180000_manuscript_story_anchors`, no Series tables. The same hash was recorded before and after implementation verification. Inventory comparison against `local/a1-wp4/authoritative-before.json` reported no stored differences. `.env` does not set the reader variable. |

### Known limitation

While the gate is off, live sharing still follows the stored series name. After any Series row exists, a portable backup is version 2, and restore accepts a series-scoped cross-project reference only when both projects share a membership in that file. A label-matched relation without membership can therefore be written to a version 2 file that restore refuses. The authoritative database has no Series tables, so its current portable backups stay version 1. The SQLite snapshot remains the complete copy. This does not block Phase A. Cutover must confirm membership and check version 2 restore before the authoritative reader is turned on.

### Remaining authorization

None for the A1-WP4 cutover, for `pnpm db:deploy` against `prisma/dev.db`, for membership activation on that file, for turning the reader on in the live environment, or for A1-WP5 and A1-WP6. The SQLite snapshot remains the complete persisted-data copy.

## A1-WP4 version 2 backup consistency acceptance (2026-12-18)

Status: accepted by the author on 2026-12-18. Reviewer: author. Scope: the minimum version 2 portable backup consistency correction within A1-WP4. This section does not complete A1-WP4 or A1, does not turn `WORDLY_SERIES_MEMBERSHIP_READER` on for the authoritative application, does not authorize migration or membership activation on `prisma/dev.db`, does not amend `PROJECT_RULES.md`, and does not certify A-G01 through A-G16. The A0 evidence and the A1-WP1, A1-WP2, A1-WP8a, A1-WP3, and A1-WP4 Phase A sections above are unchanged.

Version 2 creation now runs `checkInternalConsistency` after the file schema-parses and before the backup is returned or written. Restore still uses that same function. Version 2 `seriesCompatible` still requires shared membership in the file. Version 1 still uses the trimmed `seriesName`. A matching label is not membership. Historical rows stay in the database.

| Check | Evidence |
|---|---|
| Create-time consistency | `src/server/services/backupService.ts` runs `checkInternalConsistency` on a parsed version 2 file and throws `Workspace backup is not restorable` when the check has errors. Version 1 creation still schema-parses only. |
| Documented invalid exports | `tests/acceptance/series-backup-consistency.test.ts` refuses a version 2 file when label-matched projects share a series-scoped relation without membership, and again after confirmation when a later label-matched project has no membership. Stored relations and records remain. `tests/acceptance/series-membership-reader.test.ts` now expects create to refuse the former create-then-restore-fail case. |
| Diagnostics | The same consistency test reports `references missing record rec_missing_end` for a missing end, and `references record rec_checked_to in another project without a shared series membership` when memberships are removed. Restore of the membership-incompatible file writes nothing. |
| Valid recovery | A valid version 2 backup of two confirmed members that share a series-scoped relation creates and restores. Relation ids and both memberships remain. |
| Version 1 | The same label-matched relation still creates and restores as version 1 when the workspace has no Series rows. Restore creates no membership. |
| Snapshot preservation | `writeFullBackup` of the inconsistent workspace keeps the SQLite snapshot, publishes no `.wordly-backup.json`, and reports that the portable backup was not published. The mirror copy does not run after that failure. |
| Download | `src/app/(site)/backup/[workspaceId]/route.ts` returns the unrestorable message with status 409 and writes no attachment. |
| Automated checks | This review re-ran the targeted set with `DATABASE_URL`, `WORDLY_LIBRARY_DIR`, and `WORDLY_SERIES_MEMBERSHIP_READER` unset and provider keys empty. Exit 0: 5 files, 29 tests passed, start 08:25:40, duration 7.89s. `pnpm test` exit 0: 215 files, 1165 tests passed, start 08:26:19, duration 173.29s. The summary reported no skipped tests. `pnpm typecheck` exit 0. Isolated `pnpm build` with `WORDLY_DIST_DIR=.next-wp4-backup` exit 0, Next.js 16.4.6. Tests use temporary databases. |
| Authoritative database | Not migrated and not a confirmation target. Review fingerprint at 2026-12-18T13:30:01.565Z: sha256 `3eec13163a9255beb53b7ba37b1a15bd35fef65f4758afa3a9bff66dcdaae3bd`, 305045504 bytes, `integrity_check` ok, foreign keys 0, 50 finished migrations, last `20261125180000_manuscript_story_anchors`, no Series tables. The same hash was recorded before this review. `.env` does not set the reader variable. |

### Known residuals

While the gate is off, equal labels still share. A later label-matched project without membership can still receive a series-scoped cross-project write. Version 2 creation now refuses to publish that workspace until the reference is membership-compatible or the workspace has no Series rows. The optional live write restriction was not implemented. Version 1 create still schema-parses only. If `writeFullBackup` has already written an earlier workspace file and a later workspace then fails, that earlier file can remain in the folder while the error says the portable backup was not published. The SQLite snapshot remains the complete copy. The authoritative database has no Series tables, so its current portable backups stay version 1. These residuals do not block this correction. They do not complete A1-WP4.

### Remaining authorization

None for the A1-WP4 cutover, for `pnpm db:deploy` against `prisma/dev.db`, for membership activation on that file, for turning the reader on in the live environment, or for A1-WP5 and A1-WP6. The SQLite snapshot remains the complete persisted-data copy.

## A1-WP4 acceptance (2026-12-18)

Status: accepted by the author on 2026-12-18. Reviewer: author. Scope: A1-WP4, including Phase A, the portable backup consistency correction, and cutover Checkpoints A through K. This section completes A1-WP4. It does not complete A1, does not authorize A1-WP5 or A1-WP6, does not retire the temporary reader switch, and does not certify A-G01 through A-G16. The A0 evidence and the A1-WP1, A1-WP2, A1-WP8a, A1-WP3, A1-WP4 Phase A, and version 2 backup consistency sections above remain in place as historical records of those earlier acceptances.

Confirmed Series membership is the sibling key for the authoritative application while `WORDLY_SERIES_MEMBERSHIP_READER` is exactly `on` and both Series tables are ready. `listSeriesBookProjects` remains the single resolver. A database without the Series tables still uses the stored series name. A partial Series schema fails with `SERIES_SCHEMA_REQUIRED` and is not migrated. A stored label with no membership does not add siblings.

| Check | Evidence |
|---|---|
| Cutover sequence | Checkpoints A through C prepared and migrated a disposable copy. Checkpoints D through F confirmed the approved mapping, restored version 2 backups, and verified the reader on that copy. Checkpoint G migrated `prisma/dev.db`. Checkpoints H and I recorded the author's authoritative confirmation and verified recovery. Checkpoints J and K activated the reader and verified the live application. |
| Authoritative membership | 2 Series rows and 3 memberships. Morrigan Vale Chronicles contains `prj_01M5WK8WZGA82MP7JXFY7VWAWK`. Lantern cycle contains `prj_demo_lantern_archive` and `prj_demo_lantern_book2`. Positions are null. The Salt Archive remains standalone. |
| Reader and rules | `.env` sets `WORDLY_SERIES_MEMBERSHIP_READER=on`. `PROJECT_RULES.md` names confirmed membership as the sibling key when the reader is on and the schema is ready. Help and mapping labels say a stored series name with no membership does not add siblings. The temporary switch remains. |
| Automated checks | Checkpoint K: `pnpm typecheck` pass; `pnpm test` 215 files, 1165 tests passed; MCP acceptance 2 files, 15 tests passed; isolated `pnpm build` with `WORDLY_DIST_DIR=.next-wp4-checkpoint-jk` pass. Tests used disposable databases. |
| Live smoke | Both Lantern books resolve as siblings. The primary Zero draft retains 39 nonempty chapters. Character dossiers, World records, images, and Living World Profiles remain accessible. Assistant series scope and the MCP grant stay inside existing membership and grant boundaries. Manuscript protection, Trash, and workspace boundaries remain intact. Authoritative inventory before and after smoke checks had 0 differences. |
| Recovery | Fresh post-cutover snapshot, recovery copy, and `backups/2026-12-18T14-42-19-790Z-post-cutover-jk/` were verified. Version 2 restores into new databases preserved series ids, memberships, and record hashes. Earlier backups were not overwritten. Nothing was restored over `prisma/dev.db`. |
| Authoritative database | Review fingerprint before this acceptance: sha256 `82d98db97a00163e188ff853d2c156e344af5b41782f058f5ce0d00dcf7c51a7`, 305098752 bytes, `integrity_check` ok, foreign keys 0, 51 finished migrations, last `20261218030000_series_identity`, 2 Series, 3 memberships, 432 records, 1264 revisions. |

### Known limitations

The temporary reader switch remains. Legacy no-Series-table compatibility remains. Template and assignment label workflows do not establish membership. Version 1 recovery creates no memberships. Series Weave remains deferred. Project deletion restrictions remain. Previously accepted backup limitations remain documented. These limitations do not block A1-WP4 acceptance. They do not complete A1.

### Remaining authorization

None for A1-WP6, retirement of the reader switch, or certification of A-G01 through A-G16. The SQLite snapshot remains the complete persisted-data copy.

## A1-WP5 acceptance (2026-12-18)

Status: accepted by the author on 2026-12-18. Reviewer: author. Scope: A1-WP5 only. This section completes A1-WP5. It does not complete A1, does not authorize A1-WP6, does not retire the temporary reader switch, does not add a migration, and does not certify A-G01 through A-G16. The A0 evidence and the earlier A1 sections above remain in place as historical records.

Series position is independent of membership, book designation, publication order, chapter order, and story chronology. `seriesOrderService` is the only position writer. Mapping confirmation remains the only membership-creating write.

| Check | Evidence |
|---|---|
| Atomic ordering | `applySeriesOrder` parks one row at null, writes the neighbor, then writes the parked row inside one `db.$transaction`. The writer never parks at 0 or a negative value. |
| Rollback | Disposable acceptance test aborts the second swap statement. Both stored positions remain unchanged. |
| Stale updates | The transaction compares the stored position with the expected position and refuses a mismatch. A later Place at end of an already positioned book is refused. Concurrent Place at end of two null books serializes to 1 and 2. |
| Isolation | A series in another workspace is not found on read and is refused on write. A trashed book is omitted. A trashed series is not found. |
| Preservation | Position writes do not change `bookName`, title, `seriesName`, assignment revision, revision count, or chapter position. Manuscript inventory hashes stay equal across a swap. |
| Backup | Version 2 restore keeps 2, null, 0, and -4. Version 1 restore creates no memberships. Backup validation was not tightened against historical 0 or negative values. |
| Accessibility and reuse | Controls use `Button` and `ButtonLink`, visible text, and accessible names that include the book title. End controls stay visible and disabled. `Breadcrumbs`, `Banner`, `EmptyState`, and `HelpHint` are the existing components. No theme system was added. |
| Automated checks | `pnpm typecheck` pass. `pnpm test` 217 files, 1179 tests passed, repeated after the status-message correction. Isolated `pnpm build` with `WORDLY_DIST_DIR=.next-wp5` pass. Tests used disposable databases. |
| Browser smoke | Isolated database `local/wp5-smoke/smoke.db` on port 2113. Place at end, Move earlier, Move later, and explicit correction behaved as specified. A foreign series returned 404. Empty series copy rendered. Mapping named a stored -2 value as invalid. Trash omitted the book and kept the stored position. |
| Authoritative database | Review fingerprint before this acceptance: sha256 `82d98db97a00163e188ff853d2c156e344af5b41782f058f5ce0d00dcf7c51a7`, 305098752 bytes, `integrity_check` ok, foreign keys 0, 51 migrations, 2 Series, 3 memberships, all positions null, 432 records, 1264 revisions. No migration ran. |

### Known limitations

The minimum host does not implement the WP6 overview. Disabled ends follow the existing native button pattern. Focus returns to the book row when the equivalent control is no longer enabled. The temporary reader switch remains. These limitations do not block A1-WP5 acceptance. They do not complete A1.

### Remaining authorization

None for A1-WP6, retirement of the reader switch, or certification of A-G01 through A-G16. The SQLite snapshot remains the complete persisted-data copy.

## A1-WP6 acceptance (2026-12-18)

Status: accepted by the author on 2026-12-18. Reviewer: author. Scope: A1-WP6 only. This section completes A1-WP6. It does not complete A1, does not authorize A1-WP7, does not retire the temporary reader switch, does not add a migration, and does not certify A-G01 through A-G16. The A0 evidence and the earlier A1 sections above remain in place as historical records.

The library lists confirmed live series, including a live empty series. Standalone books stay openable. Member rows show compact designation and series position. The overview at `/workspaces/[workspaceId]/series/[seriesId]` reuses `seriesOrderService` and adds covers, counts, and links to each book's Write, Weave, World, and Assistant routes. Designation and series position appear after the page title. A series crumb is added only where a member page already has breadcrumbs. The series eyebrow links to the overview.

| Check | Evidence |
|---|---|
| Scope | Working tree reconciled to the WP6 scope plan, the four presentation decisions, and `docs/development/increments/A1-SERIES-WORKSPACE-DESIGN.md`. No schema, writer, or PDS change. |
| Automated checks | Targeted tests: 6 files, 31 passed. `pnpm typecheck` passed against the committed include rules. `pnpm test`: 219 files, 1185 tests passed. Isolated build `.next-wp6` passed. Tests used disposable databases. |
| Keyboard | Trusted Tab on the disposable server moved focus in document order. Focused links and buttons showed a 3px solid focus outline. Enter opened the series overview and World. Enter on Place at end wrote only the disposable database. Disabled end controls stay visible and are skipped by Tab, which is native button behavior. The earlier failed Tab check used untrusted DOM key events and is not a product defect. |
| Browser smoke | Disposable database on port 2113. Library groups, empty series, standalone access, designation, invalid legacy text, and workspace isolation matched the decisions. |
| Authoritative database | sha256 `82d98db97a00163e188ff853d2c156e344af5b41782f058f5ce0d00dcf7c51a7`, 305098752 bytes, 2 Series, 3 memberships, all positions null, 432 records, 1264 revisions. No migration ran. `WORDLY_SERIES_MEMBERSHIP_READER=on` was left unchanged. |
| Premature server | Before this acceptance, port 2112 was already serving the unaccepted WP6 working tree. At review it was `next dev -H 127.0.0.1 -p 2112`, loading `.env`, compiling the working tree with Turbopack. It was not the isolated production build `.next-wp6`. That early exposure is recorded here and was not authorized by the implementation plan. Acceptance replaces it with the production build of this commit. It does not rewrite `prisma/dev.db`. |

### Known limitations

A1-WP7 lifecycle controls are not present. The temporary reader switch remains. Disabled ordering controls are omitted from the tab sequence. A-G01 through A-G16 remain unverified. These limitations do not block A1-WP6 acceptance. They do not complete A1.

### Remaining authorization

None for A1-WP7, retirement of the reader switch, theme implementation, or certification of A-G01 through A-G16. The SQLite snapshot remains the complete persisted-data copy.

## D0-O03 dual-workstream resolution (2026-12-18)

Status: accepted by the author. Scope: governance coordination only. This section does not rewrite earlier acceptance records, does not authorize theme rollout, does not complete A1, and does not certify A-G01 through A-G16. CURRENT-INCREMENT.md remains the functional record. CURRENT-DESIGN.md is the design record. Each package still needs its own authorization and acceptance. A1-WP7a, if separately authorized by the functional workstream, is not revoked by this resolution.

## UI-01 acceptance (2026-12-18)

Status: accepted by the author only as evidence sufficient for the bounded UI-02 appearance-contract work. This section does not certify palette implementation, theme rendering, gallery behavior, or WCAG conformance. It does not authorize UI-03 or UI-04.

## UI-02 authorization (2026-12-18)

Status: authorized by the author. Scope: typed appearance contracts only. Allowed files: `src/ui/appearanceContract.ts` and `tests/unit/appearance-contract.test.ts`. This authorization does not activate themes, change cookies, add palette CSS, or begin UI-03 or UI-04. Acceptance remains a separate author gate.

## UI-02 acceptance (2026-12-18)

Status: accepted by the author after bounded review and isolated verification. Scope: typed appearance contracts only. The accepted files are `src/ui/appearanceContract.ts` and `tests/unit/appearance-contract.test.ts`. Isolated verification on baseline `37b125ed2ff08f5eaa343f33b781804a64062f34` passed the targeted appearance and theme tests and `pnpm typecheck`. This acceptance does not activate themes, change cookies, add palette CSS, certify WCAG, or begin UI-03 or UI-04. UI-01 remains accepted only as evidence sufficient for this contract work. The author's working-tree `tsc --noEmit` still exits 2 because gitignored `local/a1-wp4/**` rehearsal scripts fail typecheck; that outstanding integration issue is outside UI-02 and is not repaired by this acceptance.

## A1-WP7a acceptance (2026-12-18)

Status: accepted by the author on 2026-12-18. Reviewer: author. Scope: A1-WP7a only. This section completes A1-WP7a. It does not complete A1-WP7 or A1, does not authorize A1-WP7b through A1-WP7f, does not retire the temporary reader switch, does not add a migration, and does not certify A-G01 through A-G16. The A0 evidence, the earlier A1 sections, and the D0-O03, UI-01, and UI-02 sections above remain in place. Design-track files were not rewritten by this acceptance.

The author can create an empty Series, rename a live Series, join a standalone book, and convert a standalone book. The public writer is `seriesLifecycleService`. Mapping confirmation remains the legacy mapping writer and cannot overwrite confirmed membership. `seriesOrderService` remains the position writer. New memberships start unpositioned. Join and convert preview effective series-shared reference availability and leave stored `seriesName`, `worldScope`, relation scope, and template scope unchanged. Home `projectId` stays the ownership location.

| Check | Evidence |
|---|---|
| Scope | Working tree reconciled to the WP7a authorization, W7-D1/D3/D4/D8 Option A, and `local/A1-WP7-SCOPE-PLAN.md`. No schema, transfer, detach, Series Trash, assignment reconciliation, or later WP7 package. |
| Automated checks | Targeted lifecycle, library, and Help tests passed. Review `pnpm typecheck` passed after holding gitignored `local/**/*.ts` helpers. Author verification baseline: `pnpm test` 221 files, 1193 tests passed. Isolated build `.next-wp7a` compiled successfully. Tests used disposable databases. |
| Earlier failures | The first full suite failed because a comment named `seriesIdentityService`. The second full suite, concurrent with the isolated build, failed one assistant `createTestDb` hook timeout. Those failures were superseded by the later 221/1193 pass and are not current blocking defects. |
| Browser smoke | Disposable database on port 2113. Empty create, rename, join with Shared Quay becoming available, convert, leftover `seriesName`, and unpositioned membership matched the package. |
| Authoritative database | Review fingerprint: sha256 `82d98db97a00163e188ff853d2c156e344af5b41782f058f5ce0d00dcf7c51a7`, 305098752 bytes, integrity ok, foreign keys 0, 51 migrations, 2 Series, 3 memberships, 0 positioned memberships, 432 records, 1264 revisions. No migration ran. `WORDLY_SERIES_MEMBERSHIP_READER=on` was left unchanged. Deployment of the accepted build does not create a Series, convert a book, or activate a membership. |

### Known limitations

A1-WP7b through A1-WP7f remain unauthorized. There is no Series Trash, restore, delete, transfer, or detach control. Join and convert preview series-shared World references; the fuller relation and template dependency inventory remains WP7c. An empty workspace cannot write an audit row because `AuditEntry.projectId` is required and this package adds no schema. The temporary reader switch remains. A-G01 through A-G16 remain unverified. These limitations do not block A1-WP7a acceptance. They do not complete A1.

### Remaining authorization

None for A1-WP7b through A1-WP7f, retirement of the reader switch, theme implementation, or certification of A-G01 through A-G16. The SQLite snapshot remains the complete persisted-data copy.

## A1-WP7b acceptance (2026-12-18)

Status: accepted by the author on 2026-12-18. Reviewer: author. Scope: A1-WP7b only. This section completes A1-WP7b. It does not complete A1-WP7 or A1, does not authorize A1-WP7c through A1-WP7f, does not retire the temporary reader switch, does not add a migration, and does not certify A-G01 through A-G16. The A0 evidence, the earlier A1 sections, and the design-track sections remain in place. UI-03 Storybook files were not committed by this acceptance.

The author can trash a live Series, restore it, and permanently delete a trashed Series that has no membership rows. Trash and restore change `Series.trashedAt` only. Member books, stored scopes, memberships, and series positions stay. Permanent deletion of a member project is refused while membership remains. Permanent deletion of a workspace is refused while any Series row remains. Those refusals name the blocking dependency and do not cascade.

| Check | Evidence |
|---|---|
| Scope | Working tree reconciled to the WP7b authorization, W7-D2/D5 Option A, and `local/A1-WP7b-SCOPE-PLAN.md`. No schema, detach, ownership transfer, or later WP7 package. |
| Automated checks | Author verification baseline: `pnpm test` 222 files, 1198 tests passed. Targeted Trash, lifecycle, and Help tests passed. Tests used disposable databases. |
| Isolated build | `.next-wp7b` BUILD_ID `LxDi4zLuu0iPzU05Nci6M` contains the Series Trash and restore routes. Reviewed WP7b source predates that build. Storybook sources were held aside and are not in the application graph. |
| Browser smoke | Disposable database on port 2113. Trash, restore, sharing loss and return, nonempty deletion refusal, and empty-series permanent deletion matched the package. |
| Authoritative database | Review fingerprint: sha256 `82d98db97a00163e188ff853d2c156e344af5b41782f058f5ce0d00dcf7c51a7`, 305098752 bytes. No migration ran. `WORDLY_SERIES_MEMBERSHIP_READER=on` stays unchanged. Deployment does not trash or delete a Series. |

### Known limitations

A1-WP7c through A1-WP7f remain unauthorized. A workspace that still contains a Series cannot be permanently deleted until those Series rows are gone. A Series that still has memberships cannot be emptied here. The fuller dependency inventory remains WP7c. The temporary reader switch remains. A-G01 through A-G16 remain unverified. These limitations do not block A1-WP7b acceptance. They do not complete A1.

### Remaining authorization

None for A1-WP7c through A1-WP7f, retirement of the reader switch, theme implementation, or certification of A-G01 through A-G16. The SQLite snapshot remains the complete persisted-data copy.

## UI-03 authorization (2026-12-18)

Status: authorized by the author. Scope: bounded Storybook appearance and component environment only. The author accepted `local/UI-03-SCOPE-PLAN.md` and all five section 11 decisions, and expressly authorized the governance transition from accepted UI-02 to authorized UI-03. UI-02 remains accepted at `250ccb79cb61157913a0ddd7da5fe4a9f5315c65`. This authorization does not accept UI-03, does not begin UI-04, does not activate themes, does not change cookies, does not add palette CSS, and does not certify WCAG or A-G01 through A-G16. Acceptance remains a separate author gate.

Approved direction: replace the paused custom `/dev/appearance` gallery with `@storybook/nextjs-vite`. Pin `storybook@11.0.7`, `@storybook/nextjs-vite@11.0.7`, `@storybook/addon-a11y@11.0.7`, `@storybook/addon-docs@11.0.7`, and `vite@8.3.5` as development dependencies. Bind Storybook to `127.0.0.1:6006`. Do not change `src/app/layout.tsx`. Do not publish Storybook. Do not open the author database. Do not change live appearance preferences.

Allowed files: `package.json`, `pnpm-lock.yaml`, `.storybook/main.ts`, `.storybook/preview.tsx`, `.storybook/appearanceDecorator.tsx`, `src/storybook/fixtures.ts`, `src/storybook/AppearanceTokens.stories.tsx`, `src/storybook/AppearanceComposition.stories.tsx`, `src/components/ui/**/*.stories.tsx`, `.gitignore`, `docs/development/CURRENT-DESIGN.md`, `docs/development/ACCEPTANCE-REGISTER.md`, and `local/UI-03-IMPLEMENTATION-REPORT.md`. `vitest.config.mts` and `tsconfig.json` stay unchanged unless a separately reviewed need is established. Functional `CURRENT-INCREMENT.md` stays unchanged.

## UI-03 acceptance (2026-12-18)

Status: accepted by the author after final review and isolated verification against `946591e381e95325f91e144f8d99e804bf74918a`. Scope: bounded Storybook appearance and component environment only. The acceptance record is [increments/UI-03-ACCEPTANCE.md](increments/UI-03-ACCEPTANCE.md). UI-02 remains accepted at `250ccb79cb61157913a0ddd7da5fe4a9f5315c65`. This acceptance does not begin UI-04, does not activate themes, does not change cookies, does not add palette CSS, does not certify WCAG, and does not certify A-G01 through A-G16. Earlier A1, D0-O03, UI-01, and UI-02 sections remain in place.

Storybook 11.0.7 serves the representative stories on `127.0.0.1:6006`. The five Storybook packages are development dependencies only. Stories import existing shared components and the UI-02 parsers. Fixtures are synthetic. `src/app/layout.tsx`, live `wordly-theme` handling, and port 2112 are unchanged. `storybook-static/` is gitignored and unpublished.

| Check | Evidence |
|---|---|
| Scope | Working tree reconciled to the UI-03 authorization, the accepted Storybook plan, and `local/UI-03-IMPLEMENTATION-REPORT.md`. No Help, Weave route, layout, cookie, palette, or functional-increment change. |
| Isolated verification | Worktree `C:\repos\WordlyEditor-ui03-accept` at `946591e` with only the UI-03 files applied. No `prisma/dev.db`. Provider keys blank. Typecheck exit 0. Appearance and theme tests passed. Storybook ready at `http://127.0.0.1:6006/` with 56 index entries. `pnpm build-storybook` exit 0. Isolated `pnpm build` exit 0 after a local `node_modules` install. The application route list includes the WP7b Trash routes and does not include `/dev/appearance` or a Storybook route. |
| Full suite | Isolated `pnpm test` on that tree: 221 files passed, 1 failed, 1197 tests passed, 1 failed, 1198 tests total. The suite did not pass entirely. |
| Help route | Clean `946591e` and the UI-03 tree both fail `tests/unit/help.test.ts`: `/projects/[projectId]/plan/weave/build` has no `page.tsx` or `route.ts`. The author accepted that reconciliation. The defect is an existing baseline limitation, not a UI-03 regression. Help and Weave were not changed. |
| Authoritative database | Not opened. No migration ran. |

### Known limitations

The Help route check remains failing on the accepted functional baseline. The accessibility scan did not finish in the earlier browser session, so WCAG is not certified. Family and atmosphere do not change colours before UI-04. `.storybook/storybook.lock` was generated by the Storybook CLI and is included with the accepted Storybook files. These limitations do not block UI-03 acceptance. They do not authorize UI-04.

### Remaining authorization

None for UI-04, palette implementation, theme activation, public Storybook publication, or certification of A-G01 through A-G16.

## A1-WP7c acceptance (2026-12-18)

Status: accepted by the author on 2026-12-18. Reviewer: author. Scope: A1-WP7c only. This section completes A1-WP7c. It does not complete A1-WP7 or A1, does not authorize A1-WP7d through A1-WP7f, does not retire the temporary reader switch, does not add a migration, and does not certify A-G01 through A-G16. The A0 evidence, the earlier A1 sections, and the UI-03 section above remain in place. UI-03 Storybook files were not changed by this acceptance.

The authorization record stays [increments/A1-WP7C-AUTHORIZATION.md](increments/A1-WP7C-AUTHORIZATION.md). The acceptance record is [increments/A1-WP7C-ACCEPTANCE.md](increments/A1-WP7C-ACCEPTANCE.md).

| Check | Evidence |
|---|---|
| Scope | Working tree reconciled to the WP7c authorization, W7-D7 Option A, and `local/A1-WP7c-SCOPE-PLAN.md`. Read-only preview only. No detach, membership write, ownership transfer, copy, unshare, delete, schema change, or later package. |
| Verification baseline | Targeted tests: 13 passed. Full regression: 224 files, 1207 tests, exit 0. Isolated typecheck and production build passed. Build id `pz08OT-xCXOCYyWX0CRLc`. Browser verification used a disposable database on port 2113. |
| Authoritative database | Read-only fingerprint sha256 `82d98db97a00163e188ff853d2c156e344af5b41782f058f5ce0d00dcf7c51a7`, 305098752 bytes, unchanged. No migration. |
| Design workstream | UI-03 remains accepted on its own record. This acceptance appends after that section and does not rewrite it. |

### Known limitations

A1-WP7d through A1-WP7f remain unauthorized. Move-to-book stays unavailable. Leave-shared does not keep sibling availability after membership ends. The preview does not apply a resolution. The empty-Series audit limitation remains. The temporary reader switch remains. A-G01 through A-G16 remain unverified. The full regression ran before a display-only direction label correction; the 13 targeted tests were re-run after that correction and passed. These limitations do not block A1-WP7c acceptance. They do not complete A1.

### Remaining authorization

None for A1-WP7d through A1-WP7f, retirement of the reader switch, UI-04, or certification of A-G01 through A-G16. The SQLite snapshot remains the complete persisted-data copy.

## UI-04 authorization (2026-12-18)

Status: authorized by the author. Scope: four Storybook-only production palettes. The author approved `local/UI-04-SCOPE-PLAN.md` and expressly authorized this record. UI-03 remains accepted at `ea093a460ca7d5f02fec949fda5a45d1798cb510`. UI-02 remains accepted at `250ccb79cb61157913a0ddd7da5fe4a9f5315c65`. This authorization does not accept UI-04, does not begin UI-05 or UI-08, does not activate live themes, does not change cookies, does not edit `src/app/globals.css`, and does not certify WCAG or A-G01 through A-G16.

Approved appearances: Author's Study light and dark, and Literary Atelier light and dark. Source: `local/design-handoff/Narravell-Production-Design-2026-12-18/tokens/color-tokens.json`. The other eight approved appearances stay with UI-08. Density and atmosphere remain outstanding. Existing unapproved colour roles stay provisional. A1-WP7d remains a separate functional package and is not modified by this authorization.

## UI-04 limited acceptance (2026-12-18)

Status: accepted by the author after bounded review and isolated verification against `e297d9c9140e004ed1ae25a51af768921a259584`. Scope: four Storybook-only core palettes. The acceptance record is [increments/UI-04-ACCEPTANCE.md](increments/UI-04-ACCEPTANCE.md). UI-03 remains accepted at `ea093a460ca7d5f02fec949fda5a45d1798cb510`. UI-02 remains accepted at `250ccb79cb61157913a0ddd7da5fe4a9f5315c65`. This limited acceptance does not complete the UI-04 roadmap row, does not implement density or atmosphere, does not begin UI-05 or UI-08, does not activate live themes, does not change cookies, does not edit `src/app/globals.css`, does not certify complete theme integration, does not certify WCAG, and does not certify A-G01 through A-G16. Earlier A1, D0-O03, UI-01, UI-02, UI-03, and UI-04 authorization sections remain in place.

The four approved palettes come from `tokens/color-tokens.json`. Unset family keeps the current live tokens. Existing unapproved colour roles stay provisional. `storybook-static/` is gitignored and unpublished.

| Check | Evidence |
|---|---|
| Scope | Working tree reconciled to the UI-04 authorization, `local/UI-04-SCOPE-PLAN.md`, and `local/UI-04-IMPLEMENTATION-REPORT.md`. No live globals, layout, cookie, Help, or functional-increment change. |
| Isolated verification | Worktree `C:\repos\WordlyEditor-ui04-verify` at `e297d9c` with only the UI-04 files applied. No `prisma/dev.db`. Provider keys blank. Typecheck exit 0. Appearance and theme tests: 2 files, 7 tests passed. `pnpm build-storybook` exit 0. |
| Browser | Storybook on `127.0.0.1:6006` rendered the four appearances with the approved core values. Unset family kept the live workspace `rgb(246, 243, 236)`. Screenshots are in `local/ui-04-screenshots/`. |
| Authoritative database | Not opened. No migration ran. |

### Known limitations

Rendered field borders still use the live `--color-border`. Primary button hover is not theme-aware. Information banners still use the live accent-soft background. Success banners still use `--add-bg`. Keyboard focus and remaining interaction states are not fully validated. Density and atmosphere remain outstanding UI-04 requirements. These limitations do not block this limited acceptance. They do not authorize a colour correction, live theme activation, UI-05, or UI-08.

### Remaining authorization

None for UI-05, UI-08, live theme activation, public Storybook publication, or certification of A-G01 through A-G16. Density and atmosphere remain outstanding UI-04 requirements on the design roadmap.

## UI-04b authorization (2026-12-18)

Status: authorized by the author. Scope: bounded Storybook semantic token correction. The author designated this package UI-04b and expressly authorized this record before implementation. The implementation basis is `local/UI-04-SEMANTIC-TOKEN-CORRECTION-PROPOSAL.md`. UI-04 remains accepted only as the limited core palette slice at `766c42cb2d8c0cc12a81b8acc96b700d478b0208`. UI-03 remains accepted at `ea093a460ca7d5f02fec949fda5a45d1798cb510`. UI-02 remains accepted at `250ccb79cb61157913a0ddd7da5fe4a9f5315c65`. This authorization does not accept UI-04b, does not complete the UI-04 roadmap row, does not implement density or atmosphere, does not begin UI-05 or UI-08, does not activate live themes, does not change cookies, does not edit `src/app/globals.css` or shared component variants, and does not certify WCAG or A-G01 through A-G16.

Approved mappings: field borders to `--color-input-border`, success banners to `--color-ok-soft` and `--color-ok`, and information banners to the approved info pair. Hover, active, selected, disabled, and focus stay on existing tokens unless an approved value already exists. Unapproved colours are not invented. A1-WP7d files stay untouched. Acceptance and commit remain a later author gate.

## A1-WP7d acceptance (2026-12-18)

Status: accepted by the author on 2026-12-18. Reviewer: author. Scope: bounded membership-only Series detachment. This section completes that bounded package. It does not complete the original broader WP7d scope, A1-WP7, or A1. Copy, unshare, ownership transfer, and dependent removal remain outstanding. It does not authorize A1-WP7e or A1-WP7f, does not authorize A2 implementation, does not retire the temporary reader switch, does not add a migration, and does not certify A-G01 through A-G16. The A0 evidence, the earlier A1 sections, and the UI-04 sections above remain in place. UI-04 Storybook files were not changed by this acceptance. The early SL2-018 sequencing amendment stays in force.

The authorization record stays [increments/A1-WP7D-AUTHORIZATION.md](increments/A1-WP7D-AUTHORIZATION.md). The acceptance record is [increments/A1-WP7D-ACCEPTANCE.md](increments/A1-WP7D-ACCEPTANCE.md).

| Check | Evidence |
|---|---|
| Scope | Working tree reconciled to the WP7d authorization, the bounded scope plan, and `local/A1-WP7d-IMPLEMENTATION-REPORT.md`. Membership-only apply. No copy, unshare, ownership transfer, dependent removal, or schema change. |
| Verification baseline | Targeted tests: 21 passed. Full regression: 225 files, 1215 tests, exit 0, run twice. Isolated typecheck and production build passed. Build id `L8NSKTN2FODCYz0vVHJs7`. Browser verification used a disposable database on port 2113. |
| Authoritative database | Read-only fingerprint sha256 `82d98db97a00163e188ff853d2c156e344af5b41782f058f5ce0d00dcf7c51a7`, 305098752 bytes, unchanged through implementation. No migration. Acceptance deploy reads the database and does not detach a book. |
| Design workstream | UI-04 remains on its own record. This acceptance appends after that section and does not rewrite it. |

### Known limitations

Copy, unshare, ownership transfer, and dependent removal remain outstanding. A1-WP7e and A1-WP7f remain unauthorized. Move-to-book stays unavailable. Leave-shared does not keep sibling availability after membership ends. The empty-Series audit limitation remains for a workspace with no project rows; this package audits the leaving project. The temporary reader switch remains. A2 implementation remains unauthorized. A-G01 through A-G16 remain unverified. These limitations do not block the bounded membership-only acceptance. They do not complete A1 or the original broader WP7d scope.

### Remaining authorization

None for A1-WP7e, A1-WP7f, copy, unshare, ownership transfer, dependent removal, A2 implementation, retirement of the reader switch, or certification of A-G01 through A-G16. The SQLite snapshot remains the complete persisted-data copy.

## UI-04b limited acceptance (2026-12-18)

Status: accepted by the author after bounded review. Scope: Storybook semantic mappings for field borders, success banners, and information banners. The acceptance record is [increments/UI-04B-ACCEPTANCE.md](increments/UI-04B-ACCEPTANCE.md). UI-04 remains accepted only as the limited core palette slice at `766c42cb2d8c0cc12a81b8acc96b700d478b0208`. UI-03 remains accepted at `ea093a460ca7d5f02fec949fda5a45d1798cb510`. UI-02 remains accepted at `250ccb79cb61157913a0ddd7da5fe4a9f5315c65`. This limited acceptance does not complete the UI-04 roadmap row, does not implement density or atmosphere, does not begin UI-05 or UI-08, does not activate live themes, does not change cookies, does not edit `src/app/globals.css`, does not certify complete theme integration, does not certify WCAG, and does not certify A-G01 through A-G16. The A1-WP7d acceptance above remains in place.

The four core palette values are unchanged. Field borders use `--color-input-border`. Success banners use `--color-ok-soft` and `--color-ok`. Information banners use `#305E86` / `#E3EDF5` in light and `#A7D0F0` / `#24394A` in dark. Unset family keeps the live tokens.

| Check | Evidence |
|---|---|
| Scope | Reconciled to the UI-04b authorization, `local/UI-04B-IMPLEMENTATION-REPORT.md`, and `local/ui-04b-screenshots/`. No live globals, layout, cookie, or shared-variant change. |
| Palettes | `.storybook/palettes.css` has no diff against the accepted UI-04 palettes. |
| Isolated verification | Worktree `C:\repos\WordlyEditor-ui04b-verify`. No `prisma/dev.db`. Typecheck exit 0. Appearance and theme tests: 2 files, 7 tests passed. `pnpm build-storybook` exit 0. |
| Authoritative database | Not opened. No migration ran. |

### Known limitations

Primary hover, active colour, selected radio colour, disabled colour, secondary separators, and field hover remain unresolved. Keyboard focus visibility was not confirmed. Density and atmosphere remain outstanding UI-04 requirements. These limitations do not block this limited acceptance. They do not complete UI-04, certify WCAG, or authorize the completion proposal as implementation.

### Remaining authorization

None for UI-04 completion, UI-05, UI-08, live theme activation, public Storybook publication, or certification of A-G01 through A-G16. Density and atmosphere remain outstanding UI-04 requirements on the design roadmap.

## UI-04c authorization (2026-12-18)

Status: authorized by the author. Scope: Storybook completion of interaction states, density, atmosphere, and representative appearance previews. The author authorized the calculated candidate values in `local/UI-04-COMPLETION-PROPOSAL.md` for Storybook evaluation only. UI-04b remains accepted at `3e9802db1394c0f2d92c166310be6ad5982cebc4`. UI-04 core palettes remain accepted at `766c42cb2d8c0cc12a81b8acc96b700d478b0208`. This authorization does not accept UI-04c, does not begin UI-05 or UI-08, does not activate live themes, does not change cookies, does not edit `src/app/globals.css` or shared component source, and does not certify WCAG or A-G01 through A-G16. A2 SL2-018 files stay untouched. Acceptance and commit remain a later author gate.

## UI-04c acceptance (2026-12-19)

Status: accepted by the author after review of the supplied UI-04c screenshots. Scope: verified initial Storybook appearance-composition foundation. The acceptance record is [increments/UI-04C-ACCEPTANCE.md](increments/UI-04C-ACCEPTANCE.md). UI-04b remains accepted at `3e9802db1394c0f2d92c166310be6ad5982cebc4`. UI-04 core palettes remain accepted at `766c42cb2d8c0cc12a81b8acc96b700d478b0208`. UI-03 remains accepted at `ea093a460ca7d5f02fec949fda5a45d1798cb510`. UI-02 remains accepted at `250ccb79cb61157913a0ddd7da5fe4a9f5315c65`. This acceptance does not activate production appearance, does not begin UI-05, UI-06, UI-07, or UI-08, does not change live cookies, does not edit `src/app/globals.css`, does not certify WCAG, and does not certify A-G01 through A-G16. Earlier A1, D0, UI-01, UI-02, UI-03, UI-04, UI-04b, and UI-04c authorization sections remain in place. A2 SL2-018 files remain uncommitted and outside this acceptance.

The author accepted four initial appearances, theme-aware interaction candidate tokens, independent appearance dimensions, three density levels, four atmosphere composition levels, demonstrated keyboard focus, and the reported verification of 48 combinations.

| Check | Evidence |
|---|---|
| Scope | Reconciled to the UI-04c authorization, `local/UI-04C-IMPLEMENTATION-REPORT.md`, and `local/ui-04c-screenshots/`. No live globals, layout, cookie, or shared-variant change. |
| Author review | The author reviewed the supplied UI-04c screenshots and accepted the Storybook foundation with the recorded limitations. |
| Prior verification | Appearance and theme tests: 2 files, 7 tests passed. 48/48 combinations matched. Keyboard focus confirmed in headless Chrome. Isolated typecheck exit 0. Static Storybook build exit 0. This acceptance did not repeat that verification. |
| Authoritative database | Not opened. No migration ran. |

### Known limitations

Atmosphere ornamentation is a technical demonstration, not final approved production artwork. Placeholder surfaces are not accepted as completed Narravell workspace designs. Narrow reference-row metadata still requires horizontal scrolling. Typography hierarchy and workspace-specific visual treatments remain part of the redesign. Production appearance integration remains outstanding. WCAG conformance is not certified. These limitations do not block this Storybook foundation acceptance. They do not authorize UI-05, UI-06, UI-08, or live theme activation.

### Remaining authorization

None for UI-05, UI-06, UI-07, UI-08, live theme activation, public Storybook publication, or certification of A-G01 through A-G16. The other eight approved appearances remain with UI-08.

## A2 SL2-018 reference picker acceptance (2026-12-19)

Status: accepted by the author on 2026-12-19. Reviewer: author. Scope: bounded availability-correct shared reference picker. This section completes that picker. It does not complete A1, A2, or SL2-018. Persistent links, backlinks, broader reference-type connectivity, character identity, and participant-aware relationship arcs remain outstanding. It does not authorize A1-WP7e or A1-WP7f, does not retire the temporary reader switch, does not add a migration, and does not certify A-G01 through A-G16. The A0 evidence, the earlier A1 sections, and the UI-04c section above remain in place. Design-track files were not rewritten by this acceptance.

The authorization records stay [increments/A2-SL2-018-AUTHORIZATION.md](increments/A2-SL2-018-AUTHORIZATION.md) and [increments/A2-SL2-018-PICKER-AUTHORIZATION.md](increments/A2-SL2-018-PICKER-AUTHORIZATION.md). The acceptance record is [increments/A2-SL2-018-ACCEPTANCE.md](increments/A2-SL2-018-ACCEPTANCE.md).

World opens **Choose a reference**. The dialog lists references available to the current book, searches title, alias, and category, filters by type, previews a row inside the dialog, and returns `Record.id`. Choosing a reference on that host does not write a link. Availability comes from `listAvailableReferences`, `resolveAvailableReference`, and `listSeriesBookProjects`.

| Check | Evidence |
|---|---|
| Scope | Working tree reconciled to the picker authorizations, section 5 of `local/D1-A2-WORLD-REFERENCE-SPECIFICATION.md`, and `local/A2-SL2-018-IMPLEMENTATION-REPORT.md`. No persistent link write, schema change, or second availability resolver. |
| Verification baseline | This acceptance reused the recorded 2026-12-18 verification and did not repeat it. Targeted tests: 2 files, 7 passed. Isolated typecheck exit 0. Full regression, final source, run alone: 227 files, 1222 tests, exit 0. Isolated build `.next-a2-sl2-018`, BUILD_ID `I9L9ME6W-jIx7ZCip0cTX`. Browser verification used a disposable database on port 2122. Screenshots remain in `local/a2-sl2-018/screenshots/`. |
| Authoritative database | Not migrated and not a verification target. The earlier fingerprint remained length 305098752. Deployment of the accepted build reads `prisma/dev.db` and does not write a link. |
| Design workstream | UI-04c remains accepted on its own record. This acceptance appends after that section and does not rewrite it. |

### Known limitations

Selection on the World hub is UI state and does not create `RecordLink`, `RecordRelation`, or `PlaceRelation`. The World hub host does not pass `sourceRecordId`. Preview is text and does not show a record image. Persistent links, backlinks, and broader reference-type connectivity remain outstanding. Full `pnpm typecheck` was not the gate because root `tsconfig.json` includes pre-existing `local/a1-wp4` scripts. A1 remains incomplete. A-G01 through A-G16 remain unverified. These limitations do not block this bounded picker acceptance. They do not complete A2 or SL2-018.

### Remaining authorization

None for the rest of the SL2-018 minimum, A1-WP7e, A1-WP7f, retirement of the reader switch, or certification of A-G01 through A-G16. The SQLite snapshot remains the complete persisted-data copy.

## UI-05 authorization (2026-12-19)

Status: authorized by the author. Scope: progressive styling of existing application components from the accepted UI-04c Storybook appearance-composition foundation, including bounded appearance settings on the existing shell. UI-04c remains accepted at `142221281e87738f6567129e648211572077b58d`. This authorization does not begin UI-06, UI-07, or UI-08, does not certify WCAG, and does not certify A-G01 through A-G16. Implementation stopped before live appearance files were changed. Uncommitted A2 SL2-018 work still owns `src/help/HelpContent.tsx`, `src/help/outline.ts`, `src/ui/labels.ts`, and `PROGRESS.md`. UI-05 changes the documented theme workflow, and project rules require those files to be updated in the same change. A2 SL2-018 files, `CURRENT-INCREMENT.md`, and `PROGRESS.md` stay untouched. Acceptance and commit remain a later author gate.

## UI-05 resume (2026-12-19)

Status: resumed by the author after A2 picker acceptance. The accepted picker commit is `de3cba76365062c7f42a2223616041562c389d7c`. UI-05 holds temporary ownership of `src/help/HelpContent.tsx`, `src/help/outline.ts`, `src/ui/labels.ts`, and `PROGRESS.md`. Accepted A2 picker documentation stays. Uncommitted A2 connectivity work must not rewrite those files until UI-05 is accepted and committed. This resume does not accept UI-05, does not begin UI-06, UI-07, or UI-08, does not activate the new appearance on the authoritative application, and does not certify WCAG.

## UI-05 acceptance (2026-12-19)

Status: accepted by the author within the verified and author-reviewed UI-05 scope. The acceptance record is [increments/UI-05-ACCEPTANCE.md](increments/UI-05-ACCEPTANCE.md). UI-04c remains accepted at `142221281e87738f6567129e648211572077b58d`. The A2 SL2-018 picker remains accepted at `de3cba76365062c7f42a2223616041562c389d7c`. HEAD at this review is `36dcb43f17e5b18c264bbcf4268cd4ac4fc57622`. This acceptance does not begin UI-06, UI-07, or UI-08, does not certify WCAG, and does not certify A-G01 through A-G16. Earlier UI-05 authorization and resume sections remain in place. Uncommitted A2 connectivity files remain outside this acceptance.

The author accepted four supported appearances, independent appearance controls, existing theme-cookie compatibility, bounded Settings Appearance controls, shared component reuse, and the recorded isolated verification.

| Check | Evidence |
|---|---|
| Scope | Reconciled to the UI-05 authorization, `local/UI-05-IMPLEMENTATION-REPORT.md`, `local/UI-05-ACCEPTANCE-REVIEW.md`, and `local/ui-05/accept/screenshots/`. |
| Author review | The author reviewed the supplied UI-05 screenshots and accepted the live appearance foundation with the recorded limitations. |
| Isolated verification | Full regression: 228 files, 1225 tests, 1224 passed, 1 pre-existing Help route failure. Isolated typecheck exit 0. Isolated build BUILD_ID `7TI_ke6Yw28rZnx6mPvOo`. Isolated application checks used disposable data on port 2113. This acceptance did not repeat that verification. |
| Shared files | UI-05 ownership of Help, labels, and PROGRESS ends with this acceptance and commit. Final A2 connectivity integration may resume. |
| Authoritative database | Not opened. No migration ran. Port 2112 stayed on the accepted picker production build. |

## A2 SL2-018 connectivity acceptance (2026-12-19)

Status: accepted by the author on 2026-12-19. Reviewer: author. Scope: bounded persistent cross-record connectivity. This section completes that slice. It does not complete A1, A2, or SL2-018. Broader reference eligibility, cross-book backlink visibility, cross-project manuscript linking, inline insertion, remaining SL2-018 work, SL2-037, A-G11, and outstanding A1 work remain deferred. It does not authorize A1-WP7e or A1-WP7f, does not retire the temporary reader switch, does not add a migration, and does not certify A-G01 through A-G16. Earlier A1, A2 picker, and UI-05 sections remain in place.

The authorization record stays [increments/A2-SL2-018-CONNECTIVITY-AUTHORIZATION.md](increments/A2-SL2-018-CONNECTIVITY-AUTHORIZATION.md). The acceptance record is [increments/A2-SL2-018-CONNECTIVITY-ACCEPTANCE.md](increments/A2-SL2-018-CONNECTIVITY-ACCEPTANCE.md). The accepted picker remains `de3cba76365062c7f42a2223616041562c389d7c`.

Record pages create, list, navigate, and remove explicit links through the accepted shared picker. The picker returns `Record.id`. Manuscript links use `RecordLink`. Eligible world links use `RecordRelation` or `PlaceRelation`. Explicit links stay separate from computed mentions. Availability comes from `listAvailableReferences`, `resolveAvailableReference`, and `listSeriesBookProjects`.

| Check | Evidence |
|---|---|
| Scope | Reconciled to the connectivity authorization and the corrected candidate on `cursor/a2-connectivity-integration-276d`. Tracked fingerprint `8a9f01dd1ddcd37651f7c25d5637bab816da344c8546c661f8b99d0cce537aec`. Full-tree fingerprint `07a6616a16072f867837ee1fef200b433b6fd16932bf7502234a72eb08aa15be`. No parallel relationship store, schema change, or second availability resolver. |
| Verification baseline | This acceptance reused the recorded isolated verification and did not repeat it. Targeted tests: 5 files, 23 passed. Typecheck exit 0. Full regression reused: 230 files, 1237 tests, exit 0. Isolated build BUILD_ID `VOdOVgbyxGS1LpW3AQwZ9`. Browser verification used a disposable database on port 2124. |
| Authoritative database | Not migrated and not a verification target. Length remained 310050816. |
| Design workstream | UI-05 remains accepted. UI-06 remains unauthorized. Production design documentation remains accepted on its own record. |

### Known limitations

Broader reference-type connectivity, cross-book backlink visibility, cross-project manuscript linking, inline insertion, remaining SL2-018 work, SL2-037, A-G11, and outstanding A1 work remain deferred. These limitations do not block this bounded connectivity acceptance. They do not complete A2 or SL2-018.

### Remaining authorization

None for the rest of the SL2-018 minimum, A1-WP7e, A1-WP7f, retirement of the reader switch, push, deploy, or certification of A-G01 through A-G16. The SQLite snapshot remains the complete persisted-data copy.

## A1-WP7e acceptance (2026-12-19)

Status: accepted by the author on 2026-12-19. Reviewer: author. Scope: bounded assignment, mapping, and template reconciliation. This section completes that bounded package. It does not complete A1-WP7 or A1. Broader WP7d copy, unshare, ownership transfer, and dependent removal remain outstanding. It does not authorize A1-WP7f, the remainder of A1-WP8, reader-switch retirement, remaining SL2-018 work, or SL2-037, does not add a migration, and does not certify A-G01 through A-G16. Earlier A1, A2, and UI-05 sections remain in place.

The authorization record stays [increments/A1-WP7E-AUTHORIZATION.md](increments/A1-WP7E-AUTHORIZATION.md). The acceptance record is [increments/A1-WP7E-ACCEPTANCE.md](increments/A1-WP7E-ACCEPTANCE.md). The accepted implementation baseline is `0cc8bb85b890fabaae06ce4e56cf0759bac181e6`. The accepted candidate fingerprint is `3f71d7a59bf2b66dc12998cbc4c34babe3e66617739aa094792d900900e08ba3`. The verified isolated BUILD_ID is `p1fduIb2FtAnq6_cA-WRk`.

Upgrade keeps book designation and treats `seriesName` as a leftover descriptive label. Mapping confirmation remains available for leftover labels and does not rename a Series or detach a book. Mapping preview distinguishes confirmed membership from unresolved leftover-label proposals. Series-scoped templates continue to follow `listSeriesBookProjects`.

| Check | Evidence |
|---|---|
| Scope | Reconciled to the WP7e authorization, correction authorization, and `local/A1-WP7e-IMPLEMENTATION-REPORT.md`. No schema change, second membership authority, or availability-resolver change. |
| Corrected-candidate verification | Targeted tests: 5 files, 26 passed. Typecheck exit 0. Isolated build BUILD_ID `p1fduIb2FtAnq6_cA-WRk`. Browser verification used a disposable database on port 2126. Isolated Chrome keyboard traversal reached Upgrade and mapping controls. |
| Reused regression evidence | Full regression reused from the pre-correction WP7e tree: 231 files, 1243 tests, exit 0. The later corrections changed mapping presentation and post-confirm refresh, not membership write authority, shared availability, or data integrity. |
| Authoritative database | Not migrated and not a verification target. sha256 remained `8cdace7ce8bcd2381cddd67362bd6ccbef9c030dc7891fcba4c7b569a27c5720`. Port 2112 stayed on the accepted connectivity build. |
| Design workstream | UI-05 remains accepted. UI-06 remains unauthorized. Production design documentation remains accepted on its own record. Shared Help, labels, and PROGRESS stay with the author as later merge owner. |

### Known limitations

`assignmentService` can still write a leftover `seriesName` if a caller submits that change. Broader WP7d operations, A1-WP7f, the remainder of A1-WP8, reader-switch retirement, remaining SL2-018 work, and SL2-037 remain outstanding. A-G01 through A-G16 remain unverified. WCAG conformance is not certified. These limitations do not block this bounded WP7e acceptance. They do not complete A1.

### Remaining authorization

None for A1-WP7f, the remainder of A1-WP8, broader WP7d operations, retirement of the reader switch, remaining SL2-018 work, SL2-037, push, deploy, or certification of A-G01 through A-G16. The SQLite snapshot remains the complete persisted-data copy.

## SL2-030-A acceptance (2026-12-19)

Status: accepted by the author on 2026-12-19. Reviewer: author. Scope: bounded manuscript-independent project creation. This section completes that bounded package. It does not complete SL2-030 or A1. It does not authorize UI-06 implementation, remaining SL2-018 work, SL2-037, or A1-WP7f, does not add a migration, and does not certify A-G01 through A-G16. Earlier A1, A2, UI-05, and WP7e sections remain in place.

The authorization record is [increments/SL2-030-A-AUTHORIZATION.md](increments/SL2-030-A-AUTHORIZATION.md). The acceptance record is [increments/SL2-030-A-ACCEPTANCE.md](increments/SL2-030-A-ACCEPTANCE.md). The accepted implementation baseline is `d6170eb168865492e2cf188f1d3bdee4301bf7c1`. The accepted candidate fingerprint is `eb49abf0bdebe19547ec7739de188d13803253c85f38d4b265ae8dabae5b069d`. The verified isolated BUILD_ID is `QHzzmDXVZK8802upYd7ug`.

Library create offers Build a world, Plan a story, and Write a manuscript as request-time opening choices. World-first and planning-first create write only the Project row and open World or Weave. Manuscript-first create keeps the existing templates and opens Write. Later chapter creation and import keep earlier world and planning identifiers.

| Check | Evidence |
|---|---|
| Scope | Reconciled to the SL2-030-A authorization and the confirmed candidate fingerprint. No schema change. Starting workflow is request-time only. |
| Final targeted verification | Targeted tests: 3 files, 16 passed. Typecheck exit 0. Isolated browser verification used a disposable database on port 2129. World-first and planning-first projects created no manuscript or starter records. Later chapter creation and import preserved earlier identifiers. |
| Reused build evidence | Isolated production build BUILD_ID `QHzzmDXVZK8802upYd7ug`. Source did not change between that build and the accepted fingerprint. |
| Earlier regression evidence | No SL2-030-A full suite was run. The accepted WP7e full regression of 231 files and 1243 tests belongs to baseline `d6170eb` and does not include this package. |
| Authoritative database | Not migrated and not a verification target. Size remained 310050816 bytes, last write 2026-12-19 8:51:23 AM. Port 2112 was not interrupted. |
| Design workstream | UI-05 remains accepted. The UI-06 candidate remains on `design/ui-06-baseline` at `ff648fabdbe72e81a1a09da87eb78afce122288f` and was not merged. Shared Help, labels, styling, and PROGRESS stay with the author as later merge owner. |

### Known limitations

WCAG conformance is not certified. The rest of SL2-030, remaining A1 work, remaining SL2-018 work, and SL2-037 remain outstanding. A-G01 through A-G16 remain unverified. These limitations do not block this bounded SL2-030-A acceptance. They do not complete A1 or SL2-030.

### Remaining authorization

None for the rest of SL2-030, A1 completion, UI-06 implementation, remaining SL2-018 work, SL2-037, push, deploy, or certification of A-G01 through A-G16. The SQLite snapshot remains the complete persisted-data copy.

## UI-06 acceptance (2026-12-19)

Status: accepted by the author on 2026-12-19. Reviewer: author. Scope: bounded reference workspace presentation. This section completes that design package. It does not begin UI-07, UI-08, or UI-09. It does not complete A1, A2, or SL2-018. It does not certify WCAG or A-G01 through A-G16. Earlier A1, A2, UI-05, and WP7e sections remain in place. Historical WP7e acceptance wording is unchanged.

The acceptance record is [increments/UI-06-ACCEPTANCE.md](increments/UI-06-ACCEPTANCE.md). The accepted functional baseline is `d6170eb168865492e2cf188f1d3bdee4301bf7c1`. The reconciled candidate fingerprint before acceptance recording was `e799fb37227527a7e75c6f4ffa5bdd230d020a9646f170e05a7d6c1487246f6f`. The verified isolated BUILD_ID is `lpMy_SuqQLJJn0hn26SQi`.

UI-06 applies collection cards, the secondary table, tabbed character and Living World Profile workspaces, the section navigator, and the optional combined read-only workspace. Sibling shared records use `Edit in {book}` and keep the explicit cross-book editing path. Accepted picker, connectivity, appearance preferences, and WP7e Upgrade and mapping behavior stay in place.

| Check | Evidence |
|---|---|
| Scope | Reconciled to the UI-06 authorization, later correction passes, and accepted WP7e `d6170eb168865492e2cf188f1d3bdee4301bf7c1`. No schema change, shell redesign, or UI-07 work. |
| Reused verification | Full regression: 232 files, 1257 tests, exit 0. Typecheck exit 0. Isolated build BUILD_ID `lpMy_SuqQLJJn0hn26SQi`. |
| Smoke check | 40/40 passed on the reconciled production build at `127.0.0.1:2136` with disposable fixtures. |
| Authoritative database | Not opened. No migration ran. Port 2112 stayed closed. |

### Known limitations

The live Living World Profile save path still accepts a non-integer population amount. That defect is pre-existing, deferred, and needs separate functional authorization. WCAG conformance is not certified. These limitations do not block this bounded UI-06 acceptance.

### Remaining authorization

None for UI-07, UI-08, UI-09, production deployment, authoritative database writes, or a `main` update. The accepted candidate may be published on a dedicated UI-06 transfer branch for local integration.

## Combined UI-06 and SL2-030-A integration (2026-12-19)

Status: isolated integration recorded. Not accepted as a combined release. Reviewer: pending author review. Scope: merge accepted UI-06 transfer `269f4d6b9a48ab13b97e5c161808d72f05e0b06f` into accepted local `main` `ebf6c6d3091b6bd04da34703ac4337621e1cdd33`. This section does not complete A1, SL2-030, A2, or SL2-018. It does not begin UI-07. Historical WP7e, SL2-030-A, and UI-06 acceptance wording stays unchanged.

The merge commit is `809d9d75b218ad70df9242448fc28e2a0c922750`. The common accepted ancestor is `d6170eb168865492e2cf188f1d3bdee4301bf7c1`. Production design documentation was already present and was not duplicated.

| Check | Evidence |
|---|---|
| Affected tests | 14 files, 71 tests, exit 0. |
| Full regression | 233 files, 1264 tests, exit 0. Disposable test databases only. |
| Typecheck | Exit 2. Windows casing collision: `@/components/world/referenceWorkspace` resolves against `ReferenceWorkspace.tsx`. |
| Isolated production build | Turbopack compiled. Typecheck then failed with the same collision. No BUILD_ID. |
| Browser verification | Not run. The isolated production build did not produce a runnable candidate. |
| Transfer typecheck | The accepted UI-06 transfer `269f4d6` fails the same Windows typecheck on this machine. |
| Authoritative database | Not migrated. sha256 remained `8cdace7ce8bcd2381cddd67362bd6ccbef9c030dc7891fcba4c7b569a27c5720`. Port 2112 stayed on PID 20644. |

### Known limitations

The deferred non-integer population save defect remains open. WCAG conformance is not certified. A1, SL2-030, and SL2-018 remain incomplete. Combined deployment is not ready.

### Remaining authorization

Author review of this isolated candidate. A Windows import-path repair, if wanted, needs separate authorization. No push, deploy, UI-07, or authoritative database write.

## Combined WP7e, SL2-030-A, and UI-06 acceptance (2026-12-19)

Status: accepted by the author on 2026-12-19. Reviewer: author. Scope: corrected combined WP7e, SL2-030-A, and UI-06 release, including the Windows compatibility correction. This section accepts that combined release. It does not complete A1, A2, SL2-018, or SL2-030. It does not begin UI-07. Historical WP7e, SL2-030-A, and UI-06 acceptance wording stays unchanged. The earlier combined-integration section remains the record of the failed first combined typecheck and build.

The acceptance record is [increments/COMBINED-UI-06-SL2-030-A-ACCEPTANCE.md](increments/COMBINED-UI-06-SL2-030-A-ACCEPTANCE.md). HEAD before this acceptance commit is `1c6883a5b3972cfe93236583d471751b17120cf0`. The working-tree fingerprint is `215083ddc2b52db1e327cd7062d0acfefb98dc246d1ac8fa89601cf110520208`. The source fingerprint is `f3e73654d75b80df5988d009d240ed2c782d6b7e29b6c431cab0b4ef5a67f373`. The verified isolated BUILD_ID is `mHLLRNtWElXilKjvA0q_d`. The Windows repair renamed the UI-06 directory to `referenceWorkspaceUi` and left `ReferenceWorkspace.tsx` unchanged.

| Check | Evidence |
|---|---|
| Candidate identity | HEAD, working-tree fingerprint, source fingerprint, and isolated BUILD_ID matched the accepted candidate before this recording. |
| Windows compatibility correction | Directory rename plus import-path updates only. Git records `ReferenceWorkspace.tsx` and `referenceWorkspaceUi/` as distinct paths. |
| Reused verification | Affected tests 14 files / 71 passed. Full regression 233 files / 1264 passed. Typecheck exit 0. Isolated build BUILD_ID `mHLLRNtWElXilKjvA0q_d`. |
| Isolated browser checks | Combined release plan on disposable `local/verify/runtime.db` at `127.0.0.1:2138`. |
| Historical records | WP7e, SL2-030-A, and UI-06 acceptance files were not rewritten. |
| Schema | No Prisma schema or migration change against accepted local `main` `ebf6c6d3091b6bd04da34703ac4337621e1cdd33`. |

### Known limitations

Combined keyboard verification is incomplete: Tab and Escape automation did not move focus or close the create dialog. The deferred non-integer population save defect remains open. An unrelated tracked collision remains between `tests/helpers.ts` and `tests/helpers/`. WCAG conformance is not certified. A1, A2, SL2-018, and SL2-030 remain incomplete.

### Remaining authorization

The author authorized integration, publication, and controlled local deployment of this accepted combined release. UI-07 remains unauthorized. The functional increment is not advanced. The temporary series membership reader switch stays. No authoritative manuscript write or schema migration is authorized.

## Character Profile Relationships participant acceptance (2026-12-20)

Status: accepted by the author on 2026-12-20. Reviewer: author. Scope: bounded Character Profile Relationships defect correction. This section accepts that correction only. It does not complete A1, A2, SL2-018, or SL2-037. It does not begin UI-07.

The acceptance record is [increments/CHARACTER-PROFILE-RELATIONSHIPS-ACCEPTANCE.md](increments/CHARACTER-PROFILE-RELATIONSHIPS-ACCEPTANCE.md). HEAD before this acceptance commit is `f814d7d842366adc3dab26a007c90a50ec34dc6e`. The candidate fingerprint is `316b79f51a5a106fc0f8067ecb4cb1a76179ee2cdef1882398697d7bfe0d2832`. The verified isolated BUILD_ID is `V4BBh6gBNmePPYcYeWgm3`.

| Check | Evidence |
|---|---|
| Candidate identity | HEAD, candidate fingerprint, and isolated BUILD_ID matched the accepted candidate before this recording. |
| Participants | The originating character is listed with other eligible same-book and series-shared characters. A new Relationships arc includes that character once. |
| Preserved restrictions | Variant foundations still exclude self. Binary RecordRelation self-links remain prohibited. |
| Reused verification | Affected tests 7 files / 60 passed. Full regression 235 files / 1276 passed. Typecheck exit 0. Isolated build BUILD_ID `V4BBh6gBNmePPYcYeWgm3`. |
| Isolated browser checks | Disposable invented fixtures on `local/character-participant-defect-verify/runtime.db` at `127.0.0.1:2146`. |
| Schema | No Prisma schema or migration change against baseline `f814d7d842366adc3dab26a007c90a50ec34dc6e`. |

### Known limitations

SL2-037 remains deferred. Combined keyboard verification from the previous combined release remains incomplete. The deferred non-integer population save defect remains open. An unrelated tracked collision remains between `tests/helpers.ts` and `tests/helpers/`. WCAG conformance is not certified. A1, A2, SL2-018, and SL2-030 remain incomplete.

### Remaining authorization

The author authorized integration, publication, and controlled local deployment of this accepted defect correction. UI-07 remains unauthorized. Unaccepted WP7d remainder changes stay outside this release. The functional increment is not advanced. The temporary series membership reader switch stays. No authoritative manuscript write or schema migration is authorized.

## A1-WP7d remainder reviewed-removal acceptance (2026-12-20)

Status: accepted by the author on 2026-12-20. Reviewer: author. Scope: corrected bounded A1-WP7d reviewed removal of blocking dependents. This section accepts that slice only. Historical membership-only WP7d acceptance stays unchanged. This section does not complete the original broader WP7d scope, A1-WP7, or A1. It does not begin UI-07.

The acceptance record is [increments/A1-WP7D-REMAINDER-ACCEPTANCE.md](increments/A1-WP7D-REMAINDER-ACCEPTANCE.md). HEAD before this acceptance commit is `f814d7d842366adc3dab26a007c90a50ec34dc6e`. The candidate fingerprint is `5ca7918c1708ee821f9f908f11d1e26f514378769f82ccc9ba2dffe2678cabcf`. The application source fingerprint is `a1b18fdbc9a848cff4992123dae2661f405b621334755aeee5c246e6c1dc42b9`. The verified isolated BUILD_ID is `dcEwxSrt1prsF_o5Nv1uX`.

| Check | Evidence |
|---|---|
| Candidate identity | HEAD, candidate fingerprint, application source fingerprint, and isolated BUILD_ID matched the accepted candidate before this recording. |
| Reviewed removal | Selected blocking pins, board cards, and series-scoped relations can be removed after explicit confirmation. Keep is the default. Membership-only detach stays a separate confirmation. |
| Grouped board cards | A board card that cites both a record and an image is one Keep or Remove decision. Remove submits every citation row. The server still refuses a partial selection and deletes the card once. |
| Keyboard | Trusted Tab, arrow, and Space operate the Keep/Remove radios and confirmation checkbox. Earlier Tab and Space failures came from untrusted browser-automation events. |
| Map-image limitation | Map-image association removal is refused. `WorldMap.imageId` is required. The map, pins, and image stay. |
| Reused verification | Affected tests 5 files / 36 passed. Full regression 234 files / 1279 passed. Typecheck exit 0. Isolated build BUILD_ID `dcEwxSrt1prsF_o5Nv1uX`. |
| Isolated browser checks | Disposable invented fixtures under `local/a1-wp7d-remainder/local/verify/` at `127.0.0.1:2141` and `127.0.0.1:2142`. Trusted keyboard mixed removal, remaining grouped-card and relation removal, and version 2 restore succeeded. |
| Schema | No Prisma schema or migration change against baseline `f814d7d842366adc3dab26a007c90a50ec34dc6e`. |

### Known limitations

Map-image association removal remains refused. Broader WP7d copying, dedicated unsharing, and ownership transfer remain outstanding. Combined keyboard verification from the previous combined release remains incomplete. The deferred non-integer population save defect remains open. An unrelated tracked collision remains between `tests/helpers.ts` and `tests/helpers/`. WCAG conformance is not certified. A1, A1-WP7, A2, SL2-018, and SL2-030 remain incomplete.

### Remaining authorization

The author authorized acceptance recording, commit, and coordinated integration of this accepted package with the separately accepted Character Profile Relationships defect release. UI-07 remains unauthorized. The character participant correction must stay. The functional increment is not advanced. The temporary series membership reader switch stays. Combined integration stops at the coordinated release gate. No push, deploy, authoritative manuscript write, or schema migration is authorized.

## Combined WP7d and Character Profile Relationships acceptance (2026-12-20)

Status: accepted by the author on 2026-12-20. Reviewer: author. Scope: verified combined WP7d reviewed-removal and Character Profile Relationships integration candidate. This section accepts that combined release only. Historical Character Profile Relationships, membership-only WP7d, and WP7d remainder acceptance wording stays unchanged. This section does not complete A1, A1-WP7, A2, SL2-018, SL2-030, or SL2-037. It does not begin UI-07.

The acceptance record is [increments/COMBINED-WP7D-CHARACTER-RELATIONSHIPS-ACCEPTANCE.md](increments/COMBINED-WP7D-CHARACTER-RELATIONSHIPS-ACCEPTANCE.md). The accepted integration commit is `b54231da2754cd577527d11f49eab4671de73c38`. The verified isolated BUILD_ID is `a1wJ5nF39W5F6kR31dZ6f`. The application source fingerprint is `5db04884644978edd1616bad8f2f34d3f214a18b1c2c709dedd7a382ea9e5dd5`.

| Check | Evidence |
|---|---|
| Candidate identity | Integration commit, clean worktree, application source trees, and isolated BUILD_ID matched the accepted candidate before this recording. |
| Character participants | Relationship Participants include the originating character. Adding an arc from Relationships starts a `relationship` arc that includes that character once. Character development keeps `positive_change` and empty participants. |
| Reviewed removal | Selected blocking pins, board cards, and series-scoped relations can be removed after explicit confirmation. Keep is the default. Membership-only detach stays a separate confirmation. |
| Map-image limitation | Map-image association removal remains refused. `WorldMap.imageId` is required. The map, pins, and image stay. |
| Reused verification | Affected tests 8 files / 55 passed. Full regression 236 files / 1291 passed. Typecheck exit 0. Isolated build BUILD_ID `a1wJ5nF39W5F6kR31dZ6f`. |
| Isolated browser checks | Disposable invented fixtures under `local/a1-wp7d-character-integrate/local/verify/` at `127.0.0.1:2147`. Relationship workflows, reviewed removal, subsequent detach, and version 2 restore succeeded. |
| Schema | No Prisma schema or migration change against `7135f39e5e5ea2fd87370d7e03207731b964071d` or `f814d7d842366adc3dab26a007c90a50ec34dc6e`. |

### Known limitations

Map-image association removal remains refused. Broader WP7d copying, dedicated unsharing, and ownership transfer remain outstanding. Combined keyboard verification from the previous combined release remains incomplete. The deferred non-integer population save defect remains open. An unrelated tracked collision remains between `tests/helpers.ts` and `tests/helpers/`. WCAG conformance is not certified. A1, A1-WP7, A2, SL2-018, SL2-030, and SL2-037 remain incomplete.

### Remaining authorization

The author authorized coordinated integration, publication, and controlled local deployment of this accepted combined release. UI-07 remains unauthorized. Ongoing character perspective investigations stay outside this release. The functional increment is not advanced. The temporary series membership reader switch stays. No schema migration, A1 closure, or reference copying is authorized.

## A1-WP7d simple reference-copying acceptance (2026-12-20)

Status: accepted by the author on 2026-12-20. Reviewer: author. Scope: bounded A1-WP7d simple reference copying. This section accepts that bounded slice only. Historical membership-only WP7d and WP7d remainder acceptance wording stays unchanged. This section does not complete the original broader WP7d scope, A1-WP7, or A1. It does not begin UI-07. It does not implement WP7D-COPY-U1 through WP7D-COPY-U9.

The acceptance record is [increments/A1-WP7D-COPY-ACCEPTANCE.md](increments/A1-WP7D-COPY-ACCEPTANCE.md). The accepted application candidate fingerprint is `c5706177f17234008f1b0573f0ad4f1cefff38826e51691620751b94b97b2a77`. The verified isolated BUILD_ID is `LcnVDMIxRhmAR58BOtssE`. The application and test fingerprint is `a21400d67affe4c0b6727644e5fcfc504b8886824a83e77a0bca8a213c9545d8`.

| Check | Evidence |
|---|---|
| Candidate identity | HEAD `85746c02e3e1f051a0cead26cd22e17b4810ba80`, application candidate fingerprint, application/test fingerprint, and isolated BUILD_ID matched the accepted candidate before this recording. |
| Simple copying | Eligible World references can be copied into selected destination books after preview and confirmation. Copies receive new identities, start as drafts, stay destination-local, and record `reference_copy` provenance. |
| Refusal and preservation | Unresolved structured dependencies, alias collisions, repeated live copies, and trashed previous copies refuse the write. Source records, dependents, ownership, canon, protection, and scope stay. |
| Backup compatibility | Format versions 1 and 2 carry `reference_copy` source rows. Older applications that reject unknown source kinds cannot restore those portable backups. Sync bundles do not carry copy provenance. |
| Reused verification | Affected tests 3 files / 20 passed. Full regression 238 files / 1306 passed. Typecheck exit 0. Isolated build BUILD_ID `LcnVDMIxRhmAR58BOtssE`. |
| Isolated browser checks | Disposable invented fixtures under `local/a1-wp7d-copy/local/verify/`. Copy preview, apply, repeat refusal, and destination World list succeeded. |
| Schema | No Prisma schema or migration change against baseline `85746c02e3e1f051a0cead26cd22e17b4810ba80`. |

### Known limitations

WP7D-COPY-U1 through WP7D-COPY-U9 remain deferred. Dedicated unshare-on-detach, ownership transfer, and dependency remapping remain outstanding. Combined keyboard verification from the previous combined release remains incomplete. The deferred non-integer population save defect remains open. An unrelated tracked collision remains between `tests/helpers.ts` and `tests/helpers/`. WCAG conformance is not certified. A1, A1-WP7, A2, SL2-018, SL2-030, and SL2-037 remain incomplete.

### Remaining authorization

The author authorized acceptance recording, coordinated integration, publication, and controlled local deployment of this accepted package. UI-07 remains unauthorized. The deferred copy-usability requirements stay unimplemented. The functional increment is not advanced. The temporary series membership reader switch stays. No schema migration or A1 closure is authorized.

### Release verification

The author confirmed the write pause and the accepted package was published and deployed on 2026-12-20. Published commit `a2d823f1e542f65de00775aeee53768d828b42cf`. Production dist `.next-wp7d-copy-release-deploy`, BUILD_ID `MIgrTwEiMbZ_w7d3V_L3f`. Fresh backup `backups/2026-12-20T16-44-56-618Z-a1-wp7d-copy-release`, snapshot SHA-256 `aa1fd1a3221019b6703c6924a885d3b47a22557eab46bb79294e947f446d2e17`. Post-deploy inventory matched the pre-release inventory. Non-mutating smoke included the Copy references route and did not apply a copy. Rollback predecessor: commit `85746c02e3e1f051a0cead26cd22e17b4810ba80`, dist `.next-wp7d-character-release-deploy`, BUILD_ID `3pe-Gf_VG3RdAEh1t8_R8`. After `reference_copy` rows exist, rollback to that older application needs the pre-copy SQLite snapshot. This release verification does not complete A1, begin UI-07, or advance the functional increment. CHAR-CTX documentation lineage is recorded separately in [CHAR-CTX-BACKLOG-LINEAGE.md](CHAR-CTX-BACKLOG-LINEAGE.md).

## Governance reconciliation (2026-12-20)

Status: documentation-only reconciliation authorized by the author on 2026-12-20. Reviewer: lead coordinator. This section is not acceptance of any later candidate, specification architecture, or increment. Historical acceptance sections above stay unchanged.

| Check | Evidence |
|---|---|
| Published repository baseline | At that reconciliation, local `main` and `origin/main` were `8f49ea8065aee6a8727e1a2b0054f9c33e46e884`. That published identity is now historical. |
| Deployed application commit | Application and test source on published `main` matches `a2d823f1e542f65de00775aeee53768d828b42cf`. Later commits `dd4ddab`, `b0ed267`, and `8f49ea8` are documentation only. |
| Live BUILD_ID | Port 2112 returned HTTP 200 for `/_next/static/MIgrTwEiMbZ_w7d3V_L3f/_buildManifest.js`. Dist `.next-wp7d-copy-release-deploy` BUILD_ID is `MIgrTwEiMbZ_w7d3V_L3f`. |
| A3 specification | Author accepted SHA-256 `bd53d56a605e57cc464f1ebfe5c8d34925bda4c25381df5b6266ade2493f24a0`. Architecture specification SHA-256 `80b30d16add400a8790b48285d9a6968f3681a57a21bf4cc99e875727590d4b2` is returned and not accepted. |
| SL2-008 specification | Author accepted minimum specification SHA-256 `a2f0851ebbcd97f83c60cf2e3df8cead384988089f4ed553dc98dafa6a566cc5`. Historical returned persistence specification SHA-256 `5f6d9bba69d3a2ab8b1cdbb7ed7bfa189d190448612ec05f5de0c7d3a109f09b` is superseded by returned persistence specification SHA-256 `06f0c736fcbae277c3d5c7690d80c22b5555258d1c4397a8b1776664dc7c9da1`, which is not accepted. Accepted glossary direction is distinct from persistence-specification acceptance. |
| WP7f recovery prerequisite | Accepted specification SHA-256 `0ac968420e2d8166bf10702f8abac1391dce570da63d26ee69368cf92f3ea1a4`. At that reconciliation, candidate fingerprint `d599fee82fcc840c3f4a858bbe156eb637fe4dc07036bb7a1c761511d495ba58` was returned and awaiting acceptance. That earlier recording is historical. Ownership-transfer writer remains unauthorized. |
| Incomplete workstreams | A1 remaining WP7d, A2 SL2-006, Series Book Creation, and developer preflight remain unaccepted. |
| Gates | A1 remains incomplete. A-G01 through A-G16 remain unverified. |

This reconciliation does not mark A1, A2, A3, SL2-008, SL2-030, or any A-G gate complete. `PROGRESS.md` was not edited because the A1 remaining WP7d worktree currently owns that file.

## Living World Profile expansion recording (2026-12-20)

Status: documentation-only backlog recording and bounded specification authorization. Reviewer: lead coordinator. This section is not acceptance of a specification, implementation, or increment.

The author authorized recording LWP-EXP-01 through LWP-EXP-10 in [MASTER-BACKLOG.md](MASTER-BACKLOG.md) and authorized bounded architecture and existing-capability specification in `local/spec-lwp-expansion`. Package IDs, priorities, milestones, and locked ADRs stay unchanged. That earlier recording did not authorize implementation, schema change, data migration, existing-record or document modification, A3 narrative-knowledge behavior, SL2-008 glossary persistence, or Narravell redesign. A1 remains incomplete. A-G01 through A-G16 remain unverified.

## Candidate-gate coordination (2026-12-20)

Status: documentation-only recording of later authorizations and baseline-reference corrections. Reviewer: lead coordinator. This section is not acceptance of any candidate, architecture, implementation plan, or increment.

The author authorized bounded preflight corrections, SL2-008 Record-backed `glossary_term` persistence decisions and an implementation plan, conditional A3 Option B approval subject to lossless preservation, Series full-suite failure investigation, continued A1 timeout investigation, WP7f recovery-prerequisite review, and documentation-only governance reconciliation. Published `main` at that recording was `8f49ea8065aee6a8727e1a2b0054f9c33e46e884`. The earlier current-`main` sentence is labeled as the historical recording after CHAR-CTX publication. Production design migration stays frozen. A1 remains incomplete. A-G01 through A-G16 remain unverified.

## Bounded candidate decisions and next-stage work (2026-12-20)

Status: documentation-only recording of later author decisions. Reviewer: lead coordinator. This section is not acceptance of any application candidate, architecture amendment, implementation plan, or increment.

The author accepted the Living World Profile expansion specification at SHA-256 `2cfab193676d479ba5edd7fa6cb232f8560014243d31f5e177fa06d7e8d4dde5` and authorized the first implementation slice only. LWP-EXP remains incomplete. The author accepted the nested-key preserve-or-refuse contract for A3 and authorized a final architecture amendment only. A3 implementation and new data-shape writes remain unauthorized. The accepted Record-backed `glossary_term` persistence direction remains distinct from acceptance of persistence specification SHA-256 `06f0c736fcbae277c3d5c7690d80c22b5555258d1c4397a8b1776664dc7c9da1`, which is not accepted. WP7f recovery-prerequisite candidate fingerprint `d599fee82fcc840c3f4a858bbe156eb637fe4dc07036bb7a1c761511d495ba58` was then returned and awaiting acceptance. That earlier recording is historical. Current published `main` at that recording was `8f49ea8065aee6a8727e1a2b0054f9c33e46e884`. Deployed application commit remains `a2d823f1e542f65de00775aeee53768d828b42cf`. Live production BUILD_ID remains `MIgrTwEiMbZ_w7d3V_L3f`. Existing worktrees retain their recorded starting baselines. A1 remains incomplete. A-G01 through A-G16 remain unverified.

## Bounded candidate decisions (2026-12-20, later)

Status: documentation-only recording of later author decisions. Reviewer: lead coordinator. This section records WP7f recovery-prerequisite acceptance only. It does not complete WP7f or A1, does not accept any other application candidate, and does not advance the increment.

The author accepted the bounded WP7f Option A recovery-prerequisite candidate at fingerprint `d599fee82fcc840c3f4a858bbe156eb637fe4dc07036bb7a1c761511d495ba58`. Accepted specification SHA-256 remains `0ac968420e2d8166bf10702f8abac1391dce570da63d26ee69368cf92f3ea1a4`. Independent isolated recovery verification: `pnpm exec vitest run tests/acceptance/ownership-transfer-recovery.test.ts --maxWorkers=1 --reporter=verbose`; 1 file, 8 tests passed; duration 25.31s; exit 0. Worktree `prisma/dev.db` remained absent. Author database size `311681024` and mtime `2026-12-20 11:40:22` stayed unchanged. The accepted lineage contract and candidate identity stay. Additive Help and `PROGRESS.md` overlap remains for later lead-owned integration reconciliation. Ownership-transfer writer remains unauthorized. Full combined verification remains pending. This acceptance does not deploy.

The author withheld acceptance of A2 candidate fingerprint `e07f79bd85cf62f71cbe6716db47470e67d6052e5dda32ccea8a03a1a301d737` and authorized bounded corrections. The author authorized optional Living World Profile built-in collections from specification section 4.17 where existing collection infrastructure supports them. Current published `main` is `9ebb6410ac06ec5f391aa839e6fdb756747db49c`. Existing worktrees retain starting baseline `8f49ea8065aee6a8727e1a2b0054f9c33e46e884`. A1 remains incomplete. A-G01 through A-G16 remain unverified.

## Candidate and specification acceptance gates (2026-12-20, t206u)

Status: documentation-only recording of later author decisions. Reviewer: lead coordinator. This section records accepted packages and specifications named below. It does not integrate, publish, or deploy those packages. It does not complete A1, A2, A4, LWP-EXP, WP7d, or WP7f. A-G01 through A-G16 remain unverified.

The author accepted the Living World Profile scalar-only first-slice candidate `bc4ec2ecba52552b17db4b1dc48d71d1731545322e6f9e02d8e023b5b179ddbb`. The acceptance record is [increments/LWP-EXP-FIRST-SLICE-ACCEPTANCE.md](increments/LWP-EXP-FIRST-SLICE-ACCEPTANCE.md). Expanded non-character profile definitions and document heading templates are accepted within the authorized first-slice scope. Optional built-in collections are deferred to the next LWP increment, not rejected. All LWP-EXP requirements stay. LWP-EXP remains incomplete. Independent release remains subject to shared-file reconciliation, combined verification, and separate integration and deployment authorization.

The author accepted A2 SL2-006 candidate `7f0c44df7056e643feb4940fd5da39365ccf420c5c8b8cb967108798ea8a2ee9` after the already returned independent review confirmed the named gating conditions. The acceptance record is [increments/A2-SL2-006-IDENTITY-ACCEPTANCE.md](increments/A2-SL2-006-IDENTITY-ACCEPTANCE.md). Targeted regression: 8 files, 77 passed, exit 0. Isolated browser downloads agreed. Machine recovery preserved stored state. The remaining Low residual is context-bundle `records.fields` carrying the stored overlay. Full suite, typecheck, and production build were not run. A2 remains incomplete. Combined verification remains pending.

The author accepted A4 specification SHA-256 `d343c44f6b9a8d08edc0390484d02f3c0901093c3343bd396bb47668db2df9e1` and approved all nine remaining recommendations. The acceptance record is [increments/A4-UNIFIED-PLANNING-ACCEPTANCE.md](increments/A4-UNIFIED-PLANNING-ACCEPTANCE.md). A4-S1a only is authorized. The authorization record is [increments/A4-S1A-AUTHORIZATION.md](increments/A4-S1A-AUTHORIZATION.md). A4 remains incomplete.

The author accepted editorial vocabulary functional specification direction SHA-256 `d05561330591e75d6f248cefaecebf13e57fc88931ae1c98d811f7390516b6b5` and approved the twelve remaining recommendations. Dedicated non-record persistence is accepted in principle. Permanent project deletion removes project-owned editorial rows after applicable existing backup and confirmation. Trash and restore preserve preferences and access. Deleting a member book must not delete series-owned preferences. Detach removes inherited availability rather than deleting authoritative series preferences. Series deletion requires explicit ownership and dependent exception handling. Editorial preference rows do not create an indefinite permanent-deletion block. Final persistence-contract approval, schema change, portable-format bump, and implementation remain unauthorized.

A1 remaining WP7d candidate `b1654f8aa19921858380c90243769103bd20767ef6dfb7ea9d7ed55623515b8b` is not accepted. Series Book Creation candidate `b5d0c52dc5fb08b73d5665737605a9e1e6aefb41fb5b6ffb1251025016811a3b` remains withheld. Developer preflight candidate `af2cd74d76e2c67efb8dccc88363bbceea073bb0f23b2dd2bd400bdcd3b9e8d7` is not accepted pending the final bounded correction. WP7f recovery-prerequisite acceptance remains distinct from ownership-transfer authorization and WP7f completion. Ownership transfer remains withheld. This recording does not merge or deploy.

## Manuscript Review and Analysis backlog recording (2026-12-20, t218u)

Status: documentation-only recording. Reviewer: lead coordinator. This section records author-authorized backlog recording and prioritization. It is not an acceptance of implementation, specification, or increment completion. A-G01 through A-G16 remain unverified.

The author authorized recording of proposed MRA-01 through MRA-20 in [MASTER-BACKLOG.md](MASTER-BACKLOG.md). No new SL2 package is added. Existing editorial vocabulary, glossary, proofreading, style checks, character voice, and continuity architecture stay. Implementation, schema change, dependency change, application-source change, author-database access, and a new implementation workstream remain unauthorized. A bounded capability and architecture audit is queued for the next available specification slot after current acceptance gates have been cleared. That audit is not launched by this recording. Narravell redesign remains frozen. Historical acceptance records stay.

## A4-S1a acceptance (2026-12-20, t219u)

Status: accepted isolated candidate. Reviewer: lead coordinator, reusing the already returned independent review. This section does not integrate, publish, or deploy the candidate. It does not complete A4 or SL2-002. A-G01 through A-G16 remain unverified.

The author accepted A4-S1a candidate `32e3ff3f9853ac4a4decc2df51af23f6a75aaf681d282b222d020cbe159555eb` in `local/spec-a4-unified-planning` on baseline `9ebb6410ac06ec5f391aa839e6fdb756747db49c`. The acceptance record is [increments/A4-S1A-ACCEPTANCE.md](increments/A4-S1A-ACCEPTANCE.md). Accepted scope: membership-correct sibling Weave listing; existing `listSeriesBookProjects` availability contract; series panel showing only other confirmed member books; empty series-panel behavior; preservation of existing setup/payoff writes. Independent targeted regression: 4 files, 25 tests passed, exit 0. Residual findings retained as integration verification requirements: use the established candidate fingerprint; review unused `WEAVE.seriesPanelEmpty`; verify applicable membership-reader configurations; verify rendered series-panel behavior in a browser; verify partial-schema refusal and distinguish listing errors from legitimate empty results. Full regression, typecheck, and production build remain lead-sequenced integration gates. The isolated worktree and candidate stay. Additional A4 slices remain unauthorized. A4 remains incomplete. This recording does not merge or deploy.

## Developer preflight acceptance and isolated LWP/A2/A4 integration authorization (2026-12-20, t221u)

Status: preflight accepted as developer infrastructure; isolated application integration authorized and in progress. Reviewer: lead coordinator. This section does not merge, publish, or deploy. It does not complete A1, A2, A4, LWP-EXP, WP7d, or WP7f. A-G01 through A-G16 remain unverified.

The author accepted developer-preflight candidate `4c4a57bd8f0e3275699f4d8d3654322fb9be84cefed441cc78264acb796e9ce1` after the final independent review confirmed both required safety corrections and no unresolved blocking findings. The acceptance record is [increments/DEV-WORKTREE-PREFLIGHT-ACCEPTANCE.md](increments/DEV-WORKTREE-PREFLIGHT-ACCEPTANCE.md). Low residuals remain: inode `"0"` identity skip, and one uneven guide sentence. The accepted preflight is not application functionality and is not included in the LWP, A2, and A4-S1a integration candidate.

The author authorized one isolated integration candidate containing accepted LWP first slice `bc4ec2ecba52552b17db4b1dc48d71d1731545322e6f9e02d8e023b5b179ddbb`, accepted A2 candidate `7f0c44df7056e643feb4940fd5da39365ccf420c5c8b8cb967108798ea8a2ee9`, and accepted A4-S1a candidate `32e3ff3f9853ac4a4decc2df51af23f6a75aaf681d282b222d020cbe159555eb`. The authorization record is [increments/LWP-A2-A4-INTEGRATION-AUTHORIZATION.md](increments/LWP-A2-A4-INTEGRATION-AUTHORIZATION.md). Worktree `local/integration-lwp-a2-a4`, branch `integration/lwp-a2-a4`, baseline `9ebb6410ac06ec5f391aa839e6fdb756747db49c`. Combined candidate fingerprint after additive Help, labels, and `PROGRESS.md` reconciliation: `6be12b057e63bfc50aaf9e87c26a900c25dcdde466aa4020a6b8a0a819561871`. Targeted regression: 9 files, 74 tests passed, exit 0. Combined verification remains in progress. The combined candidate is not accepted. Application changes are not merged into primary `main`.

## Weave Planning Expansion backlog recording (2026-12-20, t223u)

Status: documentation-only recording. Reviewer: lead coordinator. This section records author-authorized backlog recording and coverage assessment. It is not an acceptance of implementation, specification, or increment completion. A-G01 through A-G16 remain unverified.

The author authorized recording of proposed WPE-01 through WPE-20 in [MASTER-BACKLOG.md](MASTER-BACKLOG.md). No new SL2 package is added. Existing Weave, A4 unified planning contracts, and locked planning ADRs stay. Implementation, schema change, dependency change, application-source change, author-database access, a competing Weave worktree, and expansion of the current A4-S1a integration candidate remain unauthorized. Accepted A4 decisions stay closed. A deeper specification, if required, is queued for the existing A4 agent after current integration responsibilities. Narravell redesign remains frozen. Historical acceptance records stay.

## Manuscript Review and Analysis expansion backlog recording (2026-12-20, t224u)

Status: documentation-only recording. Reviewer: lead coordinator. This section records author-authorized backlog expansion review and recording. It is not an acceptance of implementation, specification, or increment completion. A-G01 through A-G16 remain unverified.

The author authorized recording of proposed MRA-21 through MRA-32 in [MASTER-BACKLOG.md](MASTER-BACKLOG.md). MRA-01 through MRA-20 stay. No new SL2 package is added. Existing editorial vocabulary, glossary, proofreading, style checks, character voice, continuity, revision history, and writing-goal stores stay. Implementation, schema change, dependency change, application-source change, author-database access, a competing analysis worktree, and interruption of active integration or development agents remain unauthorized. The queued capability and architecture audit is not launched by this recording. Narravell redesign remains frozen. Historical acceptance records stay.

## Bounded author decisions (2026-12-20, t243u)

Status: author decisions recorded. Reviewer: lead coordinator. This section does not close any increment, merge, publish, or deploy. A-G01 through A-G16 remain unverified.

The author approved the three-file A2 typecheck-correction direction for candidate `2ae4b213acb8f104cd034fa473652648a021a19f185dae232f437fb91234e1d4`. Accepted A2 identity remains `7f0c44df7056e643feb4940fd5da39365ccf420c5c8b8cb967108798ea8a2ee9` until independent verification confirms the corrected files preserve accepted A2 behavior. The superseding fingerprint is not recorded.

A1 remaining WP7d candidate `b1654f8aa19921858380c90243769103bd20767ef6dfb7ea9d7ed55623515b8b` is withheld. H1 remap-preview correction and the three independent Medium Help corrections are authorized in the existing A1 worktree. Scene-location remap implementation and ownership transfer remain unauthorized.

A3 Slice 0 readiness `626ac9f55a2da087f2fd9d46049ed1c114b621acf6356233595fd0a7ca1d6c19`, review `a5d73daf329f2d52427a141ed6a6eacb962ba31dcbf2124fc496f468513b4e85`, and amendment `5483cae7a6a5bd631c6956d3fee9a1cf64a315bb255900a63b4d2d42cbb6e8c5` are accepted. Slice 0 compatibility enforcement is authorized only after accepted A2 file ownership is released. New knowledge-persistence fields, overlay version bump, schema change, variant-aware expansion, and later slices remain unauthorized.

Record-backed `glossary_term` architecture direction is accepted in principle. Minimum-release policies are resolved. Glossary schema and implementation remain unauthorized.

Both editorial vocabulary Medium recommendations are accepted for persistence contract `46e02d29af88f7bf0f3efc0724aaea614e527126c3dd1813dbb8698372da9896`. Schema change, backup-format bump, and implementation remain unauthorized.

WPE-R1 through WPE-R5 documentation corrections are required. Combined integration verification continues on `37a34b1ab9445d3b2a63b364c2e5cfc776dff24c36adbeb62cfe1651f5ac8865`. The combined candidate is not accepted.

## Weave Planning Expansion documentation correction (2026-12-20, t243u)

Status: documentation-only correction. Reviewer: lead coordinator. This section records the required WPE-R1 through WPE-R5 corrections. It is not an acceptance of the recording, implementation, or increment completion. A-G01 through A-G16 remain unverified.

The corrected recording in [MASTER-BACKLOG.md](MASTER-BACKLOG.md) now states that no Outline surface is offered and unused Outline labels are not rendered; classes WPE-10, WPE-12, and WPE-14 as Partially implemented; and records SL2-006 `ARC_TEMPLATES` as the existing character-arc template store. Accepted A4 decisions stay closed. Implementation remains unauthorized. Independent `/sl-review` of the corrected recording is the next gate. Historical acceptance records stay.

## Final acceptance and verification authorizations (2026-12-20, t256u)

Status: documentation acceptances and A2 identity supersession recorded; remaining verification authorized. Reviewer: lead coordinator. This section does not close any increment, publish, or deploy. A-G01 through A-G16 remain unverified.

The author accepted editorial vocabulary persistence contract SHA-256 `08e2a08e959a7dc4cafa5bcf06bcf9ba4c4a7409b40c3e9153313e3569d9ee14`. The acceptance record is [increments/EDITORIAL-VOCABULARY-PERSISTENCE-ACCEPTANCE.md](increments/EDITORIAL-VOCABULARY-PERSISTENCE-ACCEPTANCE.md). Accepted deletion, retention, unresolved-citation, and recovery decisions stay. The remaining Low wording finding is non-blocking. Implementation, schema change, and backup-format bump remain unauthorized.

The author accepted the corrected Weave Planning Expansion recording. The acceptance record is [increments/WPE-RECORDING-ACCEPTANCE.md](increments/WPE-RECORDING-ACCEPTANCE.md). Independent review found no remaining Blocking, High, or Medium findings. Low observations WPE-R7 and WPE-R8 stay. Implementation remains unauthorized.

The author accepted corrected A2 candidate `2ae4b213acb8f104cd034fa473652648a021a19f185dae232f437fb91234e1d4` as superseding `7f0c44df7056e643feb4940fd5da39365ccf420c5c8b8cb967108798ea8a2ee9`. The supersession record is [increments/A2-SL2-006-IDENTITY-SUPERSESSION.md](increments/A2-SL2-006-IDENTITY-SUPERSESSION.md). The three corrected files in the combined candidate match the reviewed A2 correction. Combined suite 242 files / 1340 tests passed, typecheck exit 0, and production build BUILD_ID `YKS5mryY01L7iabYynwex`. A2 remains incomplete.

Combined candidate `37a34b1ab9445d3b2a63b364c2e5cfc776dff24c36adbeb62cfe1651f5ac8865` remains unaccepted. Remaining browser, residual, and recovery verification is authorized in `local/integration-lwp-a2-a4`. Earlier disposable browser evidence was taken on the pre-correction candidate and is not exact-final-candidate evidence for changed A2 surfaces. A1 refusal-message correction and glossary capability amendment are authorized in their existing worktrees. This recording does not merge, publish, or deploy.

## Combined LWP, A2, and A4-S1a candidate acceptance (2026-12-20, t271u)

Status: accepted. Reviewer: lead coordinator. This section accepts the isolated combined candidate only. It does not complete LWP-EXP, A2, A4, A1, SL2-002, or SL2-006, and it does not merge, publish, or deploy. A-G01 through A-G16 remain unverified.

The author accepted combined candidate `37a34b1ab9445d3b2a63b364c2e5cfc776dff24c36adbeb62cfe1651f5ac8865` in `local/integration-lwp-a2-a4`, verified BUILD_ID `YKS5mryY01L7iabYynwex`. The acceptance record is [increments/LWP-A2-A4-INTEGRATION-ACCEPTANCE.md](increments/LWP-A2-A4-INTEGRATION-ACCEPTANCE.md). Regression: 242 files, 1340 tests passed. Typecheck, production build, required browser verification, and independent review passed. Documented Low residuals are accepted as non-blocking. Application scope is not expanded to resolve them before publication. Accepted A2 identity remains `2ae4b213acb8f104cd034fa473652648a021a19f185dae232f437fb91234e1d4`. Publication preparation is authorized. On 2026-12-20 the author authorized integration and GitHub publication of this accepted combined candidate. Production deployment remains unauthorized.

## Combined LWP, A2, and A4-S1a publication (2026-12-20, t276u)

Status: published to GitHub `main`. Reviewer: lead coordinator. This section records publication of the accepted combined candidate only. It does not complete LWP-EXP, A2, A4, A1, SL2-002, or SL2-006, and it does not deploy. A-G01 through A-G16 remain unverified.

Combined-release publication commit: `d7e71014049f885d04be4e22382c13cbefb02794`. Application commit `6f640a6dad14ae9238927f58ee5404a047309ef2`. Merge commit `447996d6abb67d768277acfbc736426b3259070f`. Accepted application `src`/`tests` identity `82a6bb87bb136977153c13819bab5eebad9c05433ffa4695a09718c340dc2e08` was unchanged. Existing verification and disposable preserve-ID and remapped-ID recovery evidence were reused. Production 2112 was not restarted. The author database was not opened. A2-to-A3 ownership release is recorded in [increments/A3-A2-OWNERSHIP-RELEASE.md](increments/A3-A2-OWNERSHIP-RELEASE.md).

## A3 Slice 0 acceptance (2026-12-21, t30u)

Status: accepted. Reviewer: lead coordinator. This section accepts A3 Slice 0 only. It does not complete A3, CHAR-CTX, or SL2-004, and it does not merge, publish, or deploy. A-G01 through A-G16 remain unverified.

The author accepted A3 Slice 0 candidate `5e34bfc862be151e52019909e7fe59471df4e46a25852d27e23973e93b66079b` in `local/spec-a3-narrative-context`. The acceptance record is [increments/A3-SLICE0-ACCEPTANCE.md](increments/A3-SLICE0-ACCEPTANCE.md). HEAD `9ae81e3195189e2f3b7a9fbd79fef533ace3aed7`. Isolated BUILD_ID `Noy9gEaeeYJzY0sJuXR-N`. Independently located full regression: 245 files, 1363 tests passed, exit 0. Production-mode refusal and success checks passed. Exact fingerprint confirmed. `CHARACTER_DEVELOPMENT_VERSION` remains 1. M2-R1, M2-R2, L3, and L5 remain resolved. L1, L2, L6, and L7 remain accepted non-blocking residuals. L4 remains deferred to coordinated Help integration. The author accepted typecheck exit 0. The retained typecheck log still records no exit code. Isolated integration against current published `main` is authorized. Slice 1 implementation remains unauthorized. Production deployment, production restart, and author-database access remain unauthorized.

## A3 Slice 0 acceptance reconfirmation (2026-12-21, t35u)

Status: accepted. Reviewer: lead coordinator. This section reconfirms A3 Slice 0 acceptance only. It does not complete A3, CHAR-CTX, or SL2-004, and it does not merge, publish, or deploy. A-G01 through A-G16 remain unverified.

The author reconfirmed acceptance of A3 Slice 0 candidate `5e34bfc862be151e52019909e7fe59471df4e46a25852d27e23973e93b66079b` and accepted the independently verified 245 files / 1363 tests, typecheck, production build, and production-mode browser evidence. Residual dispositions stay. Isolated integration candidate `local/integration-a3-slice0` retains the accepted fingerprint on HEAD `9ae81e3195189e2f3b7a9fbd79fef533ace3aed7`. Unchanged Slice 0 evidence is reused. The retained typecheck log still records no exit code. Slice 1 implementation remains unauthorized. The prepared Slice 1 baseline is that isolated integration candidate. Production deployment, production restart, and author-database access remain unauthorized.

## Governance reconciliation (2026-12-21, t46u)

Status: documentation-only recording. Reviewer: lead coordinator. This section records later verified baselines and the already issued A4-S1b authorization. It does not accept any unaccepted candidate, does not publish, deploy, restart production, or open the author database. A-G01 through A-G16 remain unverified.

Published repository baseline, verified on local `main` and `origin/main`: `9ae81e3195189e2f3b7a9fbd79fef533ace3aed7`. Combined-release publication commit remains `d7e71014049f885d04be4e22382c13cbefb02794`. Application commit `6f640a6dad14ae9238927f58ee5404a047309ef2` remains the accepted combined LWP, A2, and A4-S1a release. The earlier current-`main` sentence naming `71d8f2e458a41cbf8e663601cd8cda988771cd13` is historical.

Deployed production identity, verified without restart: PID 37536, port 2112, HTTP 200, BUILD_ID `VzWQDDARb14LtZzX9hnFS`, dist `.next-lwp-a2-a4-release-deploy`. Rollback dist `.next-wp7d-copy-release-deploy` still contains BUILD_ID `MIgrTwEiMbZ_w7d3V_L3f`. The earlier deployed BUILD_ID `MIgrTwEiMbZ_w7d3V_L3f` is historical.

The author authorized A4-S1b on 2026-12-21. Independent source review of candidate `c29757d1fd53637d571e6aabb9bdcf29857379a060aa1a59eb0695f9f271bf6a` found no Blocking or High findings. That candidate is source-reviewed and not accepted. Independent verification remains outstanding.

These distinctions remain in force: source-reviewed is not verified; verified is not accepted; accepted is not integrated, published, or deployed. A3 Slice 0 remains accepted and not published. A1 remains incomplete.

## A1 remaining WP7d and WP7f recovery acceptance and publication (2026-12-21, t53u)

Status: accepted and published. Reviewer: lead coordinator. This section accepts and publishes the combined A1 remaining WP7d and WP7f recovery candidate only. It does not complete A1-WP7, A1-WP7f, or A1. Ownership transfer remains unauthorized. Production deployment requires separate authorization. A-G01 through A-G16 remain unverified.

The author accepted combined candidate `30096bcbe35ff0141d8aced239d142ee7ca363452f91fba069fe1e4623571072` in `local/integration-a1-wp7f`. The acceptance record is [increments/A1-WP7D-WP7F-ACCEPTANCE.md](increments/A1-WP7D-WP7F-ACCEPTANCE.md). Isolated BUILD_ID `zsAQhKX7W5_tpC4YhVE4Z`. Reused serial suite: 246 files, 1391 tests passed, exit 0. Typecheck exit 0. Disposable preserve-ID and remapped-ID recovery passed. Isolated production-mode remap and unshare checks passed. Application commit `38828f0a321b1d85fc2e8e63f4336ff211e5044a`. Merge commit `fc3e5265327aff1ee2c7cbbe1a589a44ba4d3e58`. Production 2112 was not restarted. The author database was not opened.

## Combined Series, A4-S1b, LWP collections, and A3 Slice 0 acceptance and publication (2026-12-21, t54u)

Status: accepted and published. Reviewer: lead coordinator. This section accepts and publishes the combined Series Book Creation, A4-S1b, LWP collections, and A3 Slice 0 candidate only. It does not complete A1, A3, A4, SL2-001, SL2-030, or LWP-EXP. Slice 1 remains unauthorized. Ownership transfer remains unauthorized. Production deployment requires separate authorization. A-G01 through A-G16 remain unverified.

Combined candidate `788b300e6e28919f96b416e49ebfd3b737877db61741a9bef9fbc77e13902ae5` in `local/integration-combined-release` is accepted and published with published A1 remaining WP7d and WP7f. The acceptance record is [increments/COMBINED-SERIES-A4-S1B-LWP-A3-ACCEPTANCE.md](increments/COMBINED-SERIES-A4-S1B-LWP-A3-ACCEPTANCE.md). Isolated BUILD_ID `BM9BNiDmU6jZuygUp9DfQ`. Targeted suite: 17 files, 106 tests passed, exit 0. Disposable combined recovery: 1 file, 1 test passed, exit 0. Serial suite: 254 files, 1437 tests passed, exit 0. Typecheck exit 0. Isolated production build exit 0. Isolated production-mode browser checks covered Series New book, Offices collection display, Weave setup/payoff membership wording, Help, character profile, and context export. Application commit `11e14524dbf2cb0f9956c6b20d7a522a15cedb12`. Merge commit `7ca6fa9f8d3ac6ce751044b75f5ffadccb2731c1`. Production 2112 was not restarted. The author database was not opened.

## Combined next-release acceptance and publication (2026-12-21, t157u)

Status: accepted and published. Reviewer: lead coordinator. This section accepts and publishes the combined sensory, glossary, editorial vocabulary, calendar, Weave citations, and A3 Slice 1 candidate only. It does not complete A1, A3, A4, SL2-008, MRA, TPCE, SL2-011, or SL2-019. Ownership transfer remains unauthorized. Production deployment requires separate authorization. A-G01 through A-G16 remain unverified.

Combined candidate `089cdd7efe3c71e5496730c297a839de921b737bf9d1d1fd838fd2a65e07fd92` in `local/integration-next-release` is accepted and published. The acceptance record is [increments/COMBINED-NEXT-RELEASE-ACCEPTANCE.md](increments/COMBINED-NEXT-RELEASE-ACCEPTANCE.md). Isolated BUILD_ID `riLCoDtCpwQ_crCUsTnQL`. Reused serial suite: 264 files, 1530 tests passed, exit 0. Typecheck exit 0. Isolated production build exit 0. Disposable editorial migration and version 3 restore passed. Isolated production-mode checks covered glossary, calendar month view, sensory analysis, editorial vocabulary, Weave, and the World hub. Application commit `b94a7dd4553297184c189720b4e60f1981724792`. Publication commit `3e8e16937eb9d997d59aa9065cee4dee85dddceb`. Production 2112 was not restarted. The author database was not opened. Deployment requires additive migration `20261221120000_editorial_vocabulary` and portable format version 3.

## Feature-group acceptance (2026-12-21, t220u)

Status: accepted. Publication to `main` withheld. Reviewer: lead coordinator. This section accepts the timeline-filter, series-chronology, series-plan, Weave-progress, and manuscript-review candidate only. It does not complete A1, A3, A4, MRA, TPCE, SL2-011, or SL2-019. Ownership transfer remains unauthorized. A3 Slice 2, calendar-save preservation, and chronology export remain unresolved. Production deployment requires separate authorization. A-G01 through A-G16 remain unverified.

Feature-group candidate `cf857bc90d2e545cc684db08f690e38e3c026ae99cbe560139c9408b74a5cba5` in `local/integration-feature-group` is accepted. The acceptance record is [increments/COMBINED-FEATURE-GROUP-ACCEPTANCE.md](increments/COMBINED-FEATURE-GROUP-ACCEPTANCE.md). Isolated BUILD_ID `f9qn41EZSweVhMQTUrXgv`. Reused serial suite: 272 files, 1558 tests passed, exit 0. Typecheck exit 0. Isolated production build exit 0. No new migration or backup-format change. Isolated browser checks on disposable data passed. Final review found no Blocking or High findings. Application commit `e8b6f71db54d96f708f81188e2b67c430c0474fd`. GitHub publication to `main` is withheld because the primary checkout has overlapping uncommitted work. Production 2112 was not restarted. The author database was not opened.

## Feature-group publication (2026-12-21, t222u)

Status: accepted and published. Reviewer: lead coordinator. This section publishes the reconciled feature group only. It does not complete A1, A3, A4, MRA, TPCE, SL2-011, or SL2-019. Production deployment requires separate authorization. A-G01 through A-G16 remain unverified.

The primary uncommitted chapter, character-profile, and profile-navigation work was preserved on `checkpoint/primary-chapter-profile` at `b730f0393f4a342b18e875d7d24106c764af53f8` and reconciled with the accepted feature group. Reconciled application commit `a7c94861181642b98147eed4936ba7809872250c`. Merge commit `9f91b29b1061fdac9a03b02e4c870ea6e42315f0`. Publication commit `b85063dbf066911daec4f12898ef7d6111336af9`. Isolated BUILD_ID `jHrchv5aOHfGIguG0ZP2P`. Serial suite: 273 files, 1563 tests passed, exit 0. Typecheck exit 0. Isolated production build exit 0. Series chronology indicates confirmed membership only when the membership reader is on and the Series schema is ready. A legacy series-name list stays visible and is not called confirmed membership. The retained medium residual is the timeline filter leaving the previously selected event in the detail pane. Production 2112 was not restarted. The author database was not opened.

Later authorizations, not completed implementation: bounded Option A ownership-transfer writer, with Option C as a reviewed fallback; A3 Slice 2 filtering with no new persistence fields; calendar-save preview that preserves representable dates and confirms before clearing invalid dates; chronology export through an existing export path only after that path's owner is confirmed. Chronology-export implementation stays withheld because that owner is not confirmed.

## Three-slice acceptance and publication (2026-12-22, t253u)

Status: accepted and published. Reviewer: lead coordinator. This section accepts and publishes the ownership-transfer, A3 Slice 2, and calendar-save preview candidate only. It does not complete A1, A3, TPCE, SL2-011, or SL2-019. Chronology export stays withheld. Production deployment requires separate authorization. A-G01 through A-G16 remain unverified.

Combined candidate `6910347e349e51a8430dea990377182c67e92107616f58474e0a7713564a59b9` in `local/integration-three-slices` is accepted. The acceptance record is [increments/COMBINED-THREE-SLICE-ACCEPTANCE.md](increments/COMBINED-THREE-SLICE-ACCEPTANCE.md). Isolated BUILD_ID `k_ihwcZCiQhBBZ0rIXpeV`. Reused serial suite: 276 files, 1594 tests passed, exit 0. Typecheck exit 0. Isolated production build exit 0. No new migration or backup-format change. Isolated browser checks on disposable data confirmed ownership-transfer lineage, drafting and editorial spoiler filtering, and calendar-date preservation. Disposable restore recovered the moved home, historical source home, lineage, and structured date. Final review found no Blocking or High findings. Application commit `79bd0feb390edf078e3a54fe27fd6fe63c24974d`. Merge commit `da03cb8d98eaf570fabb730553240da717734345`. Publication commit `746e916d651de8a4e71f486a5572da1bc45e9de7`. Production 2112 was not restarted. The author database was not opened.

## SL2-018 remainder and Write sensory panel publication (2026-12-22, t288u)

Status: accepted and published. Reviewer: lead coordinator. This section accepts and publishes the combined SL2-018 remainder and Write sensory panel candidate only. It does not complete A1, A2, SL2-018, MRA, A3, A4, TPCE, SL2-011, or SL2-019. Timeline interactive work stays returned. A4-S5 stays out of this release. Chronology export, TPCE-S4, and A4-S6 stay withheld. Production deployment requires separate authorization. A-G01 through A-G16 remain unverified.

Combined candidate `9e286f202ad509473bd066244bd9c9868d7494494edd42093ef6ca9ab7240472` in `local/integration-mra-write-panel` is accepted. The acceptance record is [increments/COMBINED-SL2-018-MRA-ACCEPTANCE.md](increments/COMBINED-SL2-018-MRA-ACCEPTANCE.md). Isolated BUILD_ID `4wvRzUmwWbZnk2QKRodvk`. Full suite: 277 files, 1610 tests passed, exit 0. Typecheck exit 0. Isolated production build exit 0. No new migration or backup-format change. Isolated browser checks on disposable invented data covered the closed-by-default sensory panel, occurrence jump, unsaved-body stale results, Insert reference title, Linked listing on a research note, and nested-record refusal. Combined verification corrected Help and labels so At a glance listing of stored `Linked` rows is described for series-shared sibling pages. Application commit `e6787c9273553372d8331560c64ab925506bfce6`. Merge commit `7ece84b4aff9a7aa23986be0094d03bc042ccea4`. Publication commit `eb98bd10be07a9d90af603bbe52870e11982144a`. Production 2112 was not restarted. The author database was not opened.

## 1c7d178 production deployment acceptance (2026-12-22, t292u / t295u)

Status: deployed and accepted. Reviewer: lead coordinator. This section records the completed production deployment of published `main` `1c7d17868c69b5094cf273198e9306bb72746fe5` and the author's later acceptance of that deployment. It does not complete A1, A4, TPCE, SL2-011, or SL2-019. Chronology export stays withheld. A-G01 through A-G16 remain unverified.

Backup `backups/2026-12-22T14-49-44-086Z-combined-1c7d178-release` restored and matched the pre-deploy inventory. No migration, reset, or reseed ran. Live BUILD_ID `R440masKIy9_1B2lM6tPi`. Previous BUILD_ID `ttnvLMBhlq3drZqEceqii` retained. Writing has resumed. Production remains protected.

## Timeline, A4-S5, and A1 closeout publication (2026-12-22, t295u)

Status: accepted and published. Reviewer: lead coordinator. This section accepts and publishes the combined Timeline, A4-S5, and A1 closeout candidate only. It does not complete A1, A4, TPCE, SL2-011, or SL2-019. Chronology export, TPCE-S4, and A4-S6 stay withheld. A3 Slice 3 writes stay blocked. Production deployment requires separate authorization. A-G01 through A-G16 remain unverified.

Combined candidate `d4d4fbc524c9e7ce35169d7fbecc7f874ea242c1c0c2446502dd483af640ebbd` in `local/integration-timeline-a4-a1` is accepted. The acceptance record is [increments/COMBINED-TIMELINE-A4-A1-ACCEPTANCE.md](increments/COMBINED-TIMELINE-A4-A1-ACCEPTANCE.md). Isolated BUILD_ID `1GeJrhQTfTaTN8bc0GyFq`. Full suite: 280 files, 1622 tests passed, exit 0. Typecheck exit 0. Isolated production build exit 0. No new migration or backup-format change. Isolated browser checks on disposable invented data covered the four timeline orders, calendar-day listing, confirmed-member chronology, character and world planning inspection, and the closed-by-default Write sensory panel. Application commit `acd3b8dfd4f7acf7e80bcba83f7faf8024834772`. Merge commit `e7262ff3df3bf7b63afbba451fa6331a47a90766`. Publication commit `612873ac6bb0a8aca5c58a1c5287eb01da728bb7`. Production 2112 was not restarted. The author database was not opened.

## Three-slice production deployment acceptance (2026-12-22, t257u / t259u)

Status: deployed and accepted. Reviewer: lead coordinator. This section records the completed production deployment of published `main` `ec0b5d1ef1a690e122372f03e198c01e9293d8d2` and the author's later acceptance of that deployment. It does not complete A1, A3, A4, TPCE, SL2-011, or SL2-019. Chronology export stays withheld. A-G01 through A-G16 remain unverified.

Backup `backups/2026-12-22T12-40-53-443Z-combined-ec0b5d1-release` restored and matched the pre-deploy inventory: 2 workspaces, 9 projects, 438 records, 95 trashed, 274 protected, 1292 revisions, 0 invalid hashes, 53 chapters, 146 scenes, 7 links, 97 images, 79 packages, 77 imports, 72 dictionary entries, 52 migrations. No migration, reset, or reseed ran. Live BUILD_ID `ttnvLMBhlq3drZqEceqii`. Previous BUILD_ID `tXymMnyd6Q5ZL108PfW-v` retained. Isolated restore recovered moved home, historical source home, ownership-transfer lineage, and the structured calendar date. Writing has resumed. Production remains protected.


## A1-WP7f completion (2026-12-22, t260u)

Status: accepted. Reviewer: lead coordinator. This section completes A1-WP7f from reused published and deployed ownership-transfer recovery evidence. It does not complete A1-WP8, retire the membership reader switch, close A1, or certify A-G01 through A-G16.

The acceptance record is [increments/A1-WP7F-COMPLETION-ACCEPTANCE.md](increments/A1-WP7F-COMPLETION-ACCEPTANCE.md). Reused evidence: published `main` `ec0b5d1ef1a690e122372f03e198c01e9293d8d2`, live BUILD_ID `ttnvLMBhlq3drZqEceqii`, isolated restore of moved home, historical source home, and lineage, and deploy backup restore matching inventories. Unchanged verification was not repeated.

## A1-WP8 closeout (2026-12-22, t260u)

Status: closed. Reviewer: lead coordinator. This section closes A1-WP8. Portable versions 2 and 3 preserve shipped WP7 lifecycle fields, including ownership-transfer lineage. No format bump was required. This section does not retire the membership reader switch on published `main`, close A1, or certify A-G01 through A-G16.

The closeout record is [increments/A1-WP8-CLOSEOUT.md](increments/A1-WP8-CLOSEOUT.md). Isolated worktree `local/a1-closeout`. Targeted recovery tests: 4 files, 29 tests passed, exit 0. Version 3 restore recovered Series identity, membership, leftover labels, moved home, historical source home, and transfer lineage. Version 1 remains readable and does not invent membership.

## A1 closeout (2026-12-22, t309u)

Status: closed. Reviewer: lead coordinator. This section closes A1 after publication of the WP7f completion and WP8 closeout records. Reader-switch retirement is published on `main` `56299efda8594a281129cfffac57e304401cc086` and deployed in BUILD_ID `rxnAbVnZ-J9HAQ-vgXz-q`. The closeout record is [increments/A1-CLOSEOUT.md](increments/A1-CLOSEOUT.md). WP7D-COPY-U1 through WP7D-COPY-U8 remain deferred. Combined-release Low residuals remain non-blocking. A-G01 through A-G16 remain unverified. Production remains protected.
