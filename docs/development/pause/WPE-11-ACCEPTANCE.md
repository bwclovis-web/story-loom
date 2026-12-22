# WPE-11 acceptance (t344u)

Date: 2026-12-22
Author instruction: t344u
Status: accepted within authorized read-only Outline scope. Not published. Not deployed.
Governance files CURRENT-INCREMENT.md and ACCEPTANCE-REGISTER.md were not updated; recording was not separately authorized.

## Scope accepted

- Read-only Outline presentation of existing Weave beat identities and planning data.
- Hierarchical presentation, expandable sections, navigation to existing beats and manuscript records.
- Repeated presentation of the same beat identity across different groupings.
- Session-only Outline selection via `?surface=outline`. `preferredSurface` is not persisted for Outline.
- No schema change, additional planning store, duplicate beats, or implementation expansion.

## Deferred

- Chapter-linked beats appearing under Unplaced when a chapter has scenes: deferred usability improvement.
- Keyboard Enter/Space accessibility on Outline disclosure buttons: verify during combined browser verification.

## Evidence reused

- Targeted tests: `pnpm exec vitest run tests/unit/weave-outline-view.test.ts tests/acceptance/weave-outline.test.ts tests/unit/help.test.ts tests/acceptance/weave-structure-planning.test.ts` against isolated `local/impl-wpe-11/local/verify/wpe-11-lead.db`; 4 files, 24 passed.
- Isolated browser on port 2188: Outline rendered; Structures collapse hid the panel; beat link returned to Beat sheet; Chapter 1 opened the record page; Story grid still rendered; beat count stayed 1.
- Candidate worktree: `local/impl-wpe-11` / `impl/wpe-11`, HEAD `a210f9fff1f0261258022340a66da07cfa49a7dc`, uncommitted.

## Integration later

Help, labels, and PROGRESS.md reconcile during the combined WPE-11 and MRA-07 release, after MRA-07 acceptance.
