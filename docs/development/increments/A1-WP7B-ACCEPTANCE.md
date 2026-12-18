# A1-WP7b acceptance

Date: 2026-12-18.

The author authorized the final acceptance review of A1-WP7b. The review found no blocking defects and accepted the package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). The implementation report remains under `local/A1-WP7b-IMPLEMENTATION-REPORT.md`.

This record completes A1-WP7b. It does not complete A1-WP7 or A1. It does not authorize A1-WP7c through A1-WP7f, does not retire the temporary membership reader switch, does not certify A-G01 through A-G16, and does not add a schema migration.

Approved decisions for this package remain W7-D2 Option A and W7-D5 Option A. W7-D1, W7-D3, and W7-D4 remain as accepted in WP7a.

## What was accepted

Series Trash, restoration, and protected deletion.

- Trash a live Series by setting `Series.trashedAt` only. Restore clears that flag and returns the same series id, memberships, and positions.
- Preview shows member books that stay and series-shared World references that lose or regain availability. Confirmation is required. A stale preview writes nothing.
- Permanent deletion, through `trashService` after a full backup, is allowed only for a trashed Series with zero membership rows, including memberships of trashed books.
- Permanent deletion of a member project is refused while membership remains. Permanent deletion of a workspace is refused while any Series row remains. The refusal names the blocking dependency. Memberships are not removed, and deletion does not cascade into member books.
- Version 2 backup and restoration keep a trashed Series trashed, keep memberships, and do not untrash member books. A restored Series is stored with `trashedAt` absent, which restores as null.

## Review residuals

The author verification baseline is `pnpm test`: 222 files and 1198 tests passed. The isolated production build is `.next-wp7b`, BUILD_ID `LxDi4zLuu0iPzU05Nci6M`. Reviewed WP7b source files predate that build id, and the build contains the Trash and restore routes. Storybook sources were held aside for that build and were not part of the application graph. `tsconfig.json` gained and then lost Next.js include lines for `.next-wp7b`; the current file does not contain those lines. None of those residuals is a blocking defect.

## Known limitations

- A1-WP7c through A1-WP7f remain unauthorized. There is no detach, ownership transfer, or full dependency inventory.
- A workspace that still contains a Series cannot be permanently deleted until those Series rows are gone. A Series that still has memberships cannot be emptied in this package.
- Trash and restore preview series-shared World references. Pins, cards, and series-scoped relations follow the existing sibling rule and are not rewritten.
- An empty Series in a workspace with no project rows cannot write an audit row, because `AuditEntry.projectId` is required and this package adds no schema.
- The temporary membership reader switch remains.
- A-G01 through A-G16 remain unverified.

## Release authorization

None. No push. A1-WP7c remains unauthorized.
