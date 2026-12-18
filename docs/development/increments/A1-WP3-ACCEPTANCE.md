# A1-WP3 acceptance

Date: 2026-12-17.

The author authorized final review and evidence-supported acceptance of A1-WP3, and a local commit when that acceptance was supported. The review accepted the package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md).

This record does not complete A1. It does not authorize A1-WP4, membership activation on `prisma/dev.db`, an authoritative database migration, or certification of A-G01 through A-G16.

A1-WP8a was already accepted at `e6fb18ba7c61cb938a8ec6e2560c1a1fe5557c32` before this package. Its acceptance record remains in place.

## What was accepted

Reviewed activation of Series membership from the legacy mapping preview, on databases that already have both Series tables.

- The author checks "I confirm this mapping." and submits "Confirm and apply this mapping." A post without that confirmation does not write.
- Apply runs in one transaction. One series is created for each exact stored name. Membership is created only for proposed live projects. `seriesPosition` stays null.
- Standalone projects and projects in the Trash are not given membership. Similar names stay separate and are not trimmed.
- The same confirmation again writes nothing.
- A changed project set or assignment revision is refused and writes nothing.
- A database without the Series tables, or with a partial Series schema, refuses confirmation and is not migrated.
- Stored `seriesName` and `bookName` stay as they are. Project ids, records, revisions, and images are not rewritten by the apply.
- `listSeriesBookProjects` still uses `seriesName`.
- A version 2 backup of an applied workspace restores the same series ids and memberships into a database that already has the Series tables.

## Release authorization

None. No push. No authoritative migration.
