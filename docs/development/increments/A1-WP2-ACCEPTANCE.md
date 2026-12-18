# A1-WP2 acceptance

Date: 2026-12-17.

The author authorized formal review, acceptance, and a local commit of A1-WP2 only, if the implementation met the approved requirements. The review accepted the package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md).

This record does not complete A1. It does not authorize A1-WP3 through A1-WP8, membership activation, an authoritative database migration, backup format v2, or certification of A-G01 through A-G16.

Authoritative Series membership activation cannot occur until portable Series backup and restoration are demonstrated.

## What was accepted

A read-only, workspace-scoped preview of legacy `Project.seriesName` values.

- Exact stored names in one workspace form one proposed series. Project ids are kept.
- Null and whitespace-only names stay standalone.
- Names that differ by case or whitespace stay separate and are flagged. They are not merged.
- The same name in another workspace is a separate preview. A mixed input is refused.
- Trashed projects stay visible and are not proposed as members.
- `bookName` stays the stored designation. `seriesPosition` stays null.
- Apply mapping is disabled. There is no confirm form and no write.
- The preview reads `Workspace` and `Project` only. It does not require `Series` or `SeriesMembership`.
- `listSeriesBookProjects` is unchanged and still uses `seriesName`.

## Release authorization

None. No push.
