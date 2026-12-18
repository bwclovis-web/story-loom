# Explicit authorization record

Date: 2026-12-18.

Author instruction: the author accepted the six-package A1-WP7 structure as the development approach and explicitly authorized A1-WP7a implementation only.

Increment: A1-WP6 remains accepted. A1 is not complete. This record does not advance A1 to complete. A1-WP7b through A1-WP7f, A2, an authoritative database write, and a schema migration are not authorized.

## Approved decisions

- W7-D1: Option A. Keep the existing home `projectId` ownership location. No ownership column or relocation.
- W7-D3: Option A. Preserve `Project.seriesName` unchanged. Confirmed membership remains authoritative.
- W7-D4: Option A. Preserve `worldScope`, relation scope, and template scope.
- W7-D8: Option A. Implementation and verification use disposable databases only.

The remaining W7 decisions are deferred to their respective WP7 packages. They do not authorize those packages.

## Permitted operations

- Create an empty Series, rename a live Series, join a standalone book, and convert a standalone book to a new Series.
- Preview, explicit confirmation, stale-preview refusal, transactional writes, and version 2 recovery checks on disposable databases.
- Reuse of the accepted WP5 ordering controls and the accepted WP6 Series workspace.
- Help, `PROGRESS.md`, `PROJECT_RULES.md`, and this authorization record.
- Targeted tests, typecheck, the full regression suite, an isolated production build, and isolated browser verification.
- Read-only fingerprints of `prisma/dev.db`.

## Environment

Local workspace `c:\repos\WordlyEditor`. No provider calls. Backup mirror stays unused. Production port 2112 stays on the accepted WP6 build. No commit, push, or deploy.

## Allowed targets

- Source, tests, Help, and the governance files named above.
- Disposable databases and `local/a1-wp7a/` artifacts.
- `local/A1-WP7a-IMPLEMENTATION-REPORT.md`.

## Exclusions

- Schema change or migration.
- Writes to `prisma/dev.db`.
- Ownership transfer, detach, Series Trash, or permanent deletion.
- Assignment or template reconciliation.
- Reader switch retirement.
- A2 implementation.
- Narravell theme, global shell, or Workbench.
- Commit or push.

## Acceptance reviewer

The author. This implementation authorization stops at the review gate and is not itself acceptance.

## Release authorization

None. No push.
