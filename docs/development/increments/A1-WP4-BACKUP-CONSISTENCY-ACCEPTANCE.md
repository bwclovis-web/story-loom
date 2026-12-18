# A1-WP4 version 2 backup consistency acceptance

Date: 2026-12-18.

The author authorized final review, evidence-supported acceptance, and a local commit of the targeted A1-WP4 portable backup consistency correction. The review accepted the correction. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md).

This record does not complete A1-WP4 or A1. It does not turn `WORDLY_SERIES_MEMBERSHIP_READER` on for the authoritative application, does not migrate `prisma/dev.db`, does not activate membership on that database, does not amend `PROJECT_RULES.md`, and does not certify A-G01 through A-G16. A1-WP5 and A1-WP6 remain unauthorized.

A1-WP4 Phase A was already accepted. Its acceptance record remains in place. The approved A1 series workspace design record remains in place.

## What was accepted

The minimum version 2 portable backup consistency correction.

- Version 2 creation runs the same `checkInternalConsistency` used on restore before the file is returned or written. An inconsistent file is refused.
- Both documented invalid export scenarios are rejected before publication: a Series row with no memberships and a label-matched series-scoped relation, and a confirmed Series followed by a later label-matched project with no membership.
- Diagnostics distinguish a missing record from a present record whose projects do not share a membership. Messages use ids only.
- A valid version 2 backup of confirmed members that share a series-scoped relation remains recoverable.
- Version 1 compatibility is preserved. A workspace with no Series rows still writes version 1, and restore still uses the trimmed series name.
- If a full backup has already written the SQLite snapshot and a portable workspace file then fails, the snapshot is kept and the failure says the portable backup was not published.
- Historical records, relations, and other stored rows stay in the database. Restore validation is unchanged except for those more accurate messages. Membership is not inferred from `seriesName`.

## Known residuals

While the gate is off, live sharing still follows the stored series name. After any Series row exists, a portable backup is version 2. A later label-matched project without membership can still receive a series-scoped cross-project write. Version 2 creation now refuses that unrestorable file. The optional write restriction was not implemented. Version 1 create still schema-parses only. The authoritative database has no Series tables, so its current portable backups stay version 1. The SQLite snapshot remains the complete copy. These residuals do not block this correction. Cutover remains unauthorized.

## Release authorization

None. No push. No authoritative migration. No membership activation. No reader switch.
