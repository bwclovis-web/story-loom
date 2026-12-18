# Explicit authorization record

Date: 2026-12-18.

Author instruction: the author accepted `local/A1-WP7d-SCOPE-PLAN.md` and explicitly authorized A1-WP7d implementation only.

Increment: A1-WP7c remains accepted. A1 is not complete. This record does not advance A1 to complete. A1-WP7e, A1-WP7f, A2 implementation, an authoritative database write, and a schema migration are not authorized.

## Approved decisions

- Bounded WP7d acceptance-scope refinement: membership-only detachment.
- WP7c `author_decision` rows represent effective availability changes. They are displayed, require explicit author confirmation, and do not automatically block apply.
- Blocking dependencies, failed resolution, unknown dependencies, and unrestorable backup conditions block apply.
- Copy, unshare, and dependent removal remain outstanding backlog requirements.
- Move-to-book remains unavailable. Leave-shared cannot preserve sibling availability after membership ends.
- W7-D7 Option A remains author-reviewed resolution. This package does not collect or apply a resolution choice.

W7-D1, W7-D3, W7-D4, and W7-D8 remain as accepted in WP7a. W7-D2 and W7-D5 remain as accepted in WP7b.

## Scope

Confirmed transactional detach of one live member book from its live Series.

The apply:

- Reuses `previewDetachFromSeries`, `listSeriesBookProjects`, `resolveAvailableReference`, and `resolveAvailableImage`.
- Revalidates dependencies inside the apply transaction.
- Rejects stale confirmations and changed availability consequences.
- Removes only the confirmed membership.
- Preserves project identity, manuscripts, revisions, record ownership, stored scopes, legacy labels, and other members' positions.
- Keeps the detached book accessible as standalone.
- Preserves version 2 backup and restoration.
- Writes an audit row on the leaving book and a workspace backup in the same transaction.
- Does not copy, unshare, relocate, delete, or rewrite references.

## Permitted files

- `docs/development/CURRENT-INCREMENT.md`
- `docs/development/increments/A1-WP7D-AUTHORIZATION.md`
- `src/domain/seriesDetachPreview.ts`
- `src/server/services/seriesDetachPreviewService.ts`
- `src/server/services/seriesDetachApplyService.ts`
- `src/components/series/SeriesDetachPreview.tsx`
- `src/app/(site)/workspaces/[workspaceId]/series/[seriesId]/leave/[projectId]/page.tsx`
- `src/app/(site)/workspaces/[workspaceId]/series/[seriesId]/leave/detach-actions.ts`
- `src/app/(site)/workspaces/[workspaceId]/series/[seriesId]/page.tsx`
- `src/ui/labels.ts`
- `src/help/outline.ts`
- `src/help/HelpContent.tsx`
- `PROGRESS.md`
- `tests/acceptance/series-detach-apply.test.ts`
- `tests/unit/series-detach-preview.test.ts`
- `local/A1-WP7d-IMPLEMENTATION-REPORT.md`
- Disposable databases and `local/a1-wp7d/` artifacts

Help, labels, the series overview, and `PROGRESS.md` are shared with later packages. This package does not edit UI-03 Storybook files, `package.json`, `pnpm-lock.yaml`, `.storybook/**`, `src/storybook/**`, `CURRENT-DESIGN.md`, or the UI-03 section of `ACCEPTANCE-REGISTER.md`.

## Permitted operations

- Record this authorization.
- Record the approved early SL2-018 picker sequencing amendment in `CURRENT-INCREMENT.md`. That amendment does not authorize A2 implementation.
- Implement confirmed membership-only detach, Help, labels, and tests.
- Targeted tests, typecheck, the full regression suite, an isolated production build, isolated browser smoke, and portable backup restoration on disposable databases.
- Read-only fingerprints of `prisma/dev.db`.
- A separate worktree or equivalent isolation for typecheck, build, and browser verification.

## Isolation

Local workspace `c:\repos\WordlyEditor`. No provider calls. Backup mirror stays unused. Production port 2112 stays on the accepted WP7c build. Tests, builds, and smoke servers use disposable databases and a non-default `WORDLY_DIST_DIR` or an isolated worktree. Do not write `prisma/dev.db`. Do not reset, reseed, restore, or migrate the authoritative database.

## Verification requirements

- Preview remains read-only until a confirmed apply.
- Apply refused when a blocking dependency remains.
- Author-decision availability changes displayed and confirmed, and not treated as automatic blockers.
- Stale token and changed availability consequences refused.
- Workspace isolation.
- Membership-only write.
- Portable backup restoration after a successful detach.
- Existing manuscript and author data preservation.

## Exclusions

- Copy, unshare, relocate, or dependent removal.
- Ownership transfer.
- Schema change or migration.
- Authoritative database writes.
- Audit schema repair.
- WP7e and WP7f.
- A2 implementation.
- Reader switch retirement.
- Narravell theme, Storybook, UI-03, UI-04, or Workbench.
- Commit or push.

## Author review gate

The author. This implementation authorization stops at the review gate and is not itself acceptance. Produce `local/A1-WP7d-IMPLEMENTATION-REPORT.md` and stop.

## Release authorization

None. No push.
