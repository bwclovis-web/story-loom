# A1-WP5 acceptance

Date: 2026-12-18.

The author authorized the final acceptance review of A1-WP5. The review found no blocking defects and accepted the package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). The implementation report remains under `local/A1-WP5-IMPLEMENTATION-REPORT.md`.

This record completes A1-WP5. It does not complete A1. It does not authorize A1-WP6, does not retire the temporary membership reader switch, does not certify A-G01 through A-G16, and does not add a schema migration or a theme system.

The approved Series workspace design remains in place. The only design change in this package is the author-approved SQLite clarification: Move earlier and Move later exchange two valid positions in one transaction by parking one row at null. Atomicity takes precedence over the earlier single-statement wording.

## What was accepted

Author-controlled series book ordering on the minimum host `/workspaces/[workspaceId]/series/[seriesId]`.

- Place at end, Move earlier, Move later, and explicit correction of an invalid legacy position update `SeriesMembership.seriesPosition` only.
- A valid position is an integer of 1 or greater. Null means unpositioned. Stored 0 and negative values stay until the author corrects that book.
- Move earlier and Move later park one row at null, write the neighbor, then write the parked row, inside one transaction. A failure rolls the transaction back. The writer does not park at 0 or a negative value.
- A stale expected position, a duplicate assigned position, a foreign workspace, a missing membership, and a trashed book or series are refused and write nothing.
- The audit action is `series.membership.move`.
- The host reuses `Breadcrumbs`, `Button`, `ButtonLink`, `Banner`, `EmptyState`, and `HelpHint`. It does not add library series grouping, project-page series chrome, or the WP6 overview collection.
- `listSeriesBookProjects` keeps its `bookName`, title, and id order. Version 2 backup still restores historical 0, negative, and null positions. Version 1 restore still creates no memberships.

## Known limitations

- A1-WP6 remains unauthorized. The host has no library series link, mini covers, chapter counts, or Write, Weave, World, and Assistant collection links.
- Disabled ends use the existing native disabled button pattern, matching Book order.
- After a correction that leaves the later control disabled, focus returns to that book's row. The live region still repeats the resulting position.
- The temporary membership reader switch remains.
- A-G01 through A-G16 remain unverified.

## Release authorization

None. No push. A1-WP6 remains unauthorized.
