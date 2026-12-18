# A1-WP8a acceptance

Date: 2026-12-17.

The author authorized formal review, acceptance, and a local commit of A1-WP8a only, if the implementation met the approved scope and verification requirements. The review accepted the package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md).

This record does not complete A1. It does not complete the rest of A1-WP8. It does not authorize A1-WP3, membership activation, an authoritative database migration, or certification of A-G01 through A-G16.

Portable Series backup and restoration are demonstrated for disposable membership activation. Authoritative membership activation and migration of `prisma/dev.db` remain unauthorized.

## What was accepted

Early portable recovery of `Series` and `SeriesMembership` inside `wordly.workspace-backup`.

- Version 1 when both Series tables are absent, and when both exist but the workspace has no Series rows. No series keys are added to the version 1 schema.
- Version 2 when the workspace has one or more Series rows, including an empty series and a series in the Trash. Both arrays are present. Memberships may be empty.
- Series id, workspace id, verbatim name, `createdAt`, and `trashedAt` when set. Membership identity is `projectId`. `seriesPosition` may be null or any integer, including 0. `createdAt` is kept.
- Version selection and the exported series rows come from one read of the workspace, its projects, the schema probe, and the memberships.
- A partial Series schema fails backup creation and fails version 2 restore. Restore does not fall back to version 1 and does not create the tables.
- Duplicate memberships, cross-workspace memberships, dangling references, and duplicate non-null positions are rejected before any write.
- `seriesName` is restored as a label and is not turned into membership.
- `listSeriesBookProjects` still uses `seriesName`.
- The SQLite snapshot remains the complete persisted-data copy. `WeaveBuildRun`, proofread suggestion text, and the sync bundle are unchanged.

## Release authorization

None. No push.
