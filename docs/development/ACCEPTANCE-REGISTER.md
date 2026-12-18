# Acceptance register

Status: A0 complete and accepted by the author on 2026-12-17. Reviewer: author. Baseline: HEAD `94c60388408adda0dfa843b0160efb5979a2ff08` on `main`, plus the uncommitted A0.3b and A0.5 working tree. A1 is not authorized. A-G01 through A-G16 are not certified.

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
