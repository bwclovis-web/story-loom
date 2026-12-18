# A1-WP4 acceptance

Date: 2026-12-18.

The author formally accepted A1-WP4, including Phase A, the portable backup consistency correction, and cutover Checkpoints A through K. The review accepted the package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Private cutover reports remain under `local/`.

This record completes A1-WP4. It does not complete A1. It does not authorize A1-WP5 or A1-WP6, does not retire the temporary membership reader switch, does not certify A-G01 through A-G16, and does not modify the approved architecture or the approved Series workspace design.

A1-WP4 Phase A and the version 2 portable backup consistency correction were already accepted. Those acceptance records remain in place. The approved A1 series workspace design record remains in place.

## What was accepted

Confirmed Series membership is the authoritative sibling key for the authoritative application.

- Checkpoints A through C preserved the working database, snapshotted it, and migrated a disposable copy. The only pending migration was `20261218030000_series_identity`.
- Checkpoints D through F confirmed the approved mapping on a disposable rehearsal copy, restored version 2 backups, and verified the reader on that copy.
- Checkpoint G migrated `prisma/dev.db` with `pnpm db:deploy`. The result was 51 migrations and empty Series tables.
- Checkpoints H and I recorded the author's mapping confirmation on the authoritative database and verified recovery. The confirmed state is 2 Series rows, 3 memberships, and null positions. The Salt Archive remains standalone.
- Checkpoint J set `WORDLY_SERIES_MEMBERSHIP_READER=on` in the existing environment configuration and applied the approved `PROJECT_RULES.md` reader-authority amendment. Help and mapping labels now say sibling sharing follows confirmed membership.
- Checkpoint K verified typecheck, the full suite, MCP acceptance, an isolated production build, reader-on smoke checks, unchanged authoritative inventory, and fresh post-cutover recovery artifacts.

`listSeriesBookProjects` remains the single sibling resolver. A database without the Series tables still uses the stored series name. A partial Series schema fails closed and is not migrated by a read. A ready schema with the reader on uses live membership only. A stored label with no membership does not add siblings. Workspace isolation, authorization, and protection boundaries stay in force.

## Known limitations

- The temporary membership reader switch remains. Retirement needs a later authorization.
- Legacy compatibility remains for a database that does not have the Series tables.
- Series template and assignment workflows still write labels and do not establish membership.
- A version 1 restore creates no memberships. With the reader on, that restored copy does not share until the author confirms the mapping. The SQLite snapshot remains the complete recovery path.
- Series Weave remains deferred. `listSeriesWeaveBeats` stays workspace-wide.
- Permanent delete of a project that has a membership remains constrained by `ON DELETE RESTRICT`. Soft trash still hides the project.
- Previously accepted backup limitations remain: version 1 create still schema-parses only; a failed later workspace export can leave an earlier portable file in the folder while the SQLite snapshot stays; version 2 creation refuses a series-scoped cross-project reference whose projects do not share a membership.

## Release authorization

None. No push. A1-WP5 and A1-WP6 remain unauthorized.
