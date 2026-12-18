# A1-WP4 Phase A acceptance

Date: 2026-12-18.

The author authorized review, evidence-supported acceptance, and a local commit of A1-WP4 Phase A only. The review accepted the package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md).

This record does not complete A1-WP4 or A1. It does not turn `WORDLY_SERIES_MEMBERSHIP_READER` on for the authoritative application, does not migrate `prisma/dev.db`, does not activate membership on that database, does not amend `PROJECT_RULES.md`, and does not certify A-G01 through A-G16. A1-WP5 and A1-WP6 remain unauthorized.

A1-WP3 was already accepted. Its acceptance record remains in place.

## What was accepted

The temporary gated Series membership reader, default off.

- `WORDLY_SERIES_MEMBERSHIP_READER` enables membership-based sibling resolution only when the value is exactly `on`. Unset and every other value keep exact `seriesName` matching.
- While the gate is off, confirmed `SeriesMembership` rows do not change sibling resolution.
- When the gate is on in a disposable environment, a database without either Series table keeps the legacy label reader, a partial Series schema fails with `SERIES_SCHEMA_REQUIRED` and is not migrated, and a ready schema uses confirmed live membership only.
- An unconfirmed label, a standalone project, a trashed project, and a series in the Trash do not supply active siblings. Cross-workspace access stays prohibited.
- `listSeriesBookProjects` remains the single sibling resolver. `seriesPosition` does not sort the list.
- Series-shared reference availability, assistant series scope, and manuscript protection follow that resolver and do not gain a permission.
- Help distinguishes the mapping preview from confirmation. After confirmation, the mapping page says membership was saved and that sibling sharing still follows the stored series name.
- `prisma/schema.prisma` changed comments only. No migration was added.

## Known limitation

A version 2 portable file is written when the workspace has any Series row. Restore then accepts a series-scoped cross-project reference only when both projects share a membership in that file. While the gate is off, live sharing still follows the stored label, so such a reference can be created between label-matched projects that do not share a membership. Create still writes the file. Restore then returns `BACKUP_INTEGRITY` and writes nothing. The SQLite snapshot remains the complete copy. The authoritative database has no Series tables, so its current portable backups stay version 1. This limitation does not block Phase A acceptance. Cutover must confirm membership, then check version 2 restore, before the reader is turned on for the authoritative process.

## Release authorization

None. No push. No authoritative migration. No reader switch.
