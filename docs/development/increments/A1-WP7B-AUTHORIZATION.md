# Explicit authorization record

Date: 2026-12-18.

Author instruction: the author accepted `local/A1-WP7b-SCOPE-PLAN.md` and explicitly authorized A1-WP7b implementation only.

Increment: A1-WP7a remains accepted. A1 is not complete. This record does not advance A1 to complete. A1-WP7c through A1-WP7f, A2, an authoritative database write, and a schema migration are not authorized.

## Approved decisions

- W7-D2: Option A. Use the existing reversible Series Trash state. No separate archive schema.
- W7-D5: Option A. Permanent deletion is permitted only for a trashed Series with zero membership rows, including memberships of trashed books.

Permanent deletion of a member project is refused while a Series membership remains. Permanent deletion of a workspace is refused while any Series row remains. The refusal names the blocking dependency. Memberships are not silently removed. Foreign keys are not bypassed. Deletion does not cascade into member books.

W7-D1, W7-D3, and W7-D4 remain as accepted in WP7a.

## Permitted operations

- Trash a live Series, restore a trashed Series, and permanently delete an empty trashed Series through `trashService`.
- Bounded availability previews, explicit confirmation, stale-preview refusal, and transactional writes.
- Refusal of member-project and workspace permanent deletion when Series dependencies remain.
- Reuse of existing Trash and Series UI components.
- Help, `PROGRESS.md`, `PROJECT_RULES.md`, and this authorization record.
- Targeted tests, typecheck, the full regression suite, an isolated production build, and isolated browser verification.
- Read-only fingerprints of `prisma/dev.db`.
- Disposable databases only.

## Environment

Local workspace `c:\repos\WordlyEditor`. No provider calls. Backup mirror stays unused. Production port 2112 stays on the accepted WP7a build. No commit, push, or deploy.

## Allowed targets

- Source, tests, Help, and the governance files named above.
- Disposable databases and `local/a1-wp7b/` artifacts.
- `local/A1-WP7b-IMPLEMENTATION-REPORT.md`.

## Exclusions

- Schema change or migration.
- Writes to `prisma/dev.db`.
- Detach, ownership transfer, or comprehensive dependency resolution.
- WP7c through WP7f.
- Assignment or template reconciliation.
- Reader switch retirement.
- A2 implementation.
- Narravell theme, Storybook, UI-03, UI-04, or Workbench.
- Commit or push.

## Acceptance reviewer

The author. This implementation authorization stops at the review gate and is not itself acceptance.

## Release authorization

None. No push.
