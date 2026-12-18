# Explicit authorization record

Date: 2026-12-18.

Author instruction: the author accepted `local/A1-WP7c-SCOPE-PLAN.md` and explicitly authorized A1-WP7c implementation only.

Increment: A1-WP7b remains accepted. A1 is not complete. This record does not advance A1 to complete. A1-WP7d through A1-WP7f, A2, an authoritative database write, and a schema migration are not authorized.

## Approved decisions

- W7-D7: Option A. Dependency resolution is author-reviewed. WP7c only previews. It does not collect or apply choices.
- Future resolution options that a later package may offer: refusal, explicit unsharing, copying with a new identity and provenance, or author-approved removal of a blocking dependent.
- Move-to-book remains deferred. Ownership relocation is not authorized under accepted W7-D1 Option A and W7-D3 Option A.
- Leave-shared cannot preserve sibling availability after membership ends.

W7-D1, W7-D3, and W7-D4 remain as accepted in WP7a. W7-D2 and W7-D5 remain as accepted in WP7b.

## Scope

Read-only preview of one live member book leaving its live Series.

The preview:

- Reuses `listSeriesBookProjects`, `resolveAvailableReference`, and `resolveAvailableImage`.
- Does not introduce a second ownership or availability resolver.
- Inspects inbound and outbound cross-book dependencies in the applicable workspace.
- Includes historical or trashed dependent rows where they affect portable backup consistency.
- Classifies each affected dependency as blocking, requiring a later author decision, remaining valid, or informational.
- Displays affected record and project identities, stored reference scope, effective reference availability, current availability versus hypothetical availability following detachment, and an explanation of each consequence.
- Identifies dependencies that would cause a version 2 portable backup to become unrestorable.
- Does not classify same-project references or manuscript dependencies as blocking.
- Records W7-D7 boundaries without implementing any resolution action.

## Permitted files

- `docs/development/CURRENT-INCREMENT.md`
- `docs/development/increments/A1-WP7C-AUTHORIZATION.md`
- `src/domain/seriesDetachPreview.ts`
- `src/server/services/seriesDetachPreviewService.ts`
- `src/components/series/SeriesDetachPreview.tsx`
- `src/app/(site)/workspaces/[workspaceId]/series/[seriesId]/leave/[projectId]/page.tsx`
- `src/app/(site)/workspaces/[workspaceId]/series/[seriesId]/page.tsx`
- `src/ui/labels.ts`
- `src/help/outline.ts`
- `src/help/HelpContent.tsx`
- `PROGRESS.md`
- `tests/acceptance/series-detach-preview.test.ts`
- `tests/unit/series-detach-preview.test.ts`
- `local/A1-WP7c-IMPLEMENTATION-REPORT.md`
- Disposable databases and `local/a1-wp7c/` artifacts

Help, labels, the series overview, and `PROGRESS.md` are shared with later packages. UI-03 excludes Help and labels. This package does not edit UI-03 Storybook files, `package.json`, `pnpm-lock.yaml`, `.storybook/**`, `src/storybook/**`, `CURRENT-DESIGN.md`, or the UI-03 section of `ACCEPTANCE-REGISTER.md`.

## Permitted operations

- Record this authorization.
- Implement the read-only preview, nested page, Help, labels, and tests.
- Targeted tests, typecheck, the full regression suite, an isolated production build, and isolated browser verification.
- Read-only fingerprints of `prisma/dev.db`.
- Disposable databases only.
- A separate worktree or equivalent isolation for typecheck, build, and browser verification while UI-03 files remain on the current working tree.

## Isolation

Local workspace `c:\repos\WordlyEditor`. No provider calls. Backup mirror stays unused. Production port 2112 stays on the accepted WP7b build. Tests, builds, and smoke servers use disposable databases and a non-default `WORDLY_DIST_DIR` or an isolated worktree. Do not write `prisma/dev.db`. Do not reset, reseed, restore, or migrate the authoritative database.

## Verification requirements

- Deterministic, read-only previews.
- Accurate dependency classification.
- Workspace isolation.
- Correct handling of trashed entities.
- Inbound and outbound dependency coverage.
- Consistency with the authoritative resolver.
- Portable backup consistency scenarios.
- No false blockers for valid same-book links.
- Accessible, responsive presentation.
- Existing manuscript and author data preservation.

## Exclusions

- Detach or membership writes.
- Ownership transfer.
- Copy, unshare, delete, or dependency removal.
- Schema change or migration.
- Authoritative database writes.
- Audit schema repair.
- WP7d implementation.
- A2 implementation.
- Reader switch retirement.
- Narravell theme, Storybook, UI-03, UI-04, or Workbench.
- Commit or push.

## Author review gate

The author. This implementation authorization stops at the review gate and is not itself acceptance. Produce `local/A1-WP7c-IMPLEMENTATION-REPORT.md` and stop.

## Release authorization

None. No push.
