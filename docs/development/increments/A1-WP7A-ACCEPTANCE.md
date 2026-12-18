# A1-WP7a acceptance

Date: 2026-12-18.

The author authorized the final acceptance review of A1-WP7a. The review found no blocking defects and accepted the package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). The implementation report remains under `local/A1-WP7a-IMPLEMENTATION-REPORT.md`.

This record completes A1-WP7a. It does not complete A1-WP7 or A1. It does not authorize A1-WP7b through A1-WP7f, does not retire the temporary membership reader switch, does not certify A-G01 through A-G16, and does not add a schema migration or a theme system.

Approved decisions for this package remain W7-D1 Option A, W7-D3 Option A, W7-D4 Option A, and W7-D8 Option A. Remaining W7 decisions stay deferred.

## What was accepted

Series creation and membership management on the accepted WP6 library and overview.

- Create an empty Series in a workspace. Creating it does not create a manuscript or a membership.
- Rename a live Series. The series id and member books stay. Stored `seriesName` values stay.
- Join one standalone live book from the same workspace. Convert one standalone live book into a new Series. The project id stays.
- New memberships start with series position unset. Existing WP5 ordering controls remain the position writer.
- Preview, explicit confirmation, stale-preview refusal, and one transaction. A book that already belongs to a series is refused.
- Join and convert preview which series-shared World references would become available. Stored World, relation, and template scopes stay as they are.
- Mapping confirmation cannot overwrite a confirmed membership. Membership is not inferred from `seriesName`.

## Review residuals

The first full suite failed because `seriesLifecycleService.ts` mentioned `seriesIdentityService` in a comment. That comment was rewritten. A later full suite, concurrent with the isolated production build, failed one assistant hook with a `createTestDb` timeout. The later isolated full suite passed: 221 files and 1193 tests. Those earlier failures are preserved as history and are not current blocking defects.

At review, port 2112 was still serving the accepted WP6 production build. This acceptance replaces that process with the production build of the accepted WP7a commit. The replacement uses the verified authoritative database and does not create a Series, convert a book, activate a membership, or migrate `prisma/dev.db`.

## Known limitations

- A1-WP7b through A1-WP7f remain unauthorized. There is no Series Trash, restore, delete, transfer, or detach control.
- Join and convert preview series-shared World references. The fuller relation and template dependency inventory remains WP7c.
- An empty workspace cannot write an audit row, because `AuditEntry.projectId` is required and this package adds no schema.
- The temporary membership reader switch remains.
- A-G01 through A-G16 remain unverified.

## Release authorization

None. No push. A1-WP7b remains unauthorized.
