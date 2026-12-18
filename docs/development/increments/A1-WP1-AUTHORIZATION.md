# Explicit authorization record

Date: 2026-12-17.

Author instruction: the author approved the overall A1 planning direction and architectural resolutions C1 through C5, subject to the limitations in that instruction, and explicitly authorized A1-WP1 only.

Increment: A0 remains the current accepted increment. This record does not advance `CURRENT-INCREMENT.md` to A1. A1-WP1 is a bounded package inside the proposed A1 plan. A1 acceptance, WP2 through WP8, and an authoritative database migration are not authorized.

## Approved decisions

- D1: Series and SeriesMembership use the shape in `local/A1-SCOPE-PLAN.md`, plus the workspace-integrity column required below. A Series belongs to exactly one workspace. A Project has zero or one SeriesMembership. Empty Series are valid. `seriesPosition` stays nullable.
- D2: No backfill. No existing reader changes. `listSeriesBookProjects` continues to use `seriesName`.
- D3: Future reference ownership will be metadata on existing records. Physical `projectId` relocation is not authorized.
- D4: Independent publication order stays deferred. No publication-order column or workflow in WP1.
- D5: Duplicate non-null series positions must be refused. Future reordering must be atomic. WP1 adds the refusal constraint and does not add a reorder workflow.
- D6: Authoritative migration and membership activation require separate authorization.
- D7: Narravell shell changes remain outside A1.
- C1: The transition direction is approved. WP1 does not activate the membership reader and does not amend the live sibling contract. `seriesName` remains the sibling key.
- C2 through C5: Approved as planning direction for later packages. They are not implemented in WP1.

## Permitted operations

- Additive Prisma schema for Series and SeriesMembership, one new migration, and the minimum internal service needed to create those rows in tests.
- Workspace-integrity enforcement, one-membership enforcement, duplicate-position refusal, and delete restrictions that cannot cascade into Projects, manuscript records, revisions, or references.
- Targeted tests, `pnpm typecheck`, `pnpm test`, and `pnpm build`.
- A disposable rehearsal database created with the existing SQLite online backup from `prisma/dev.db`. The new migration may be applied only to that disposable file.
- Read-only fingerprints of `prisma/dev.db` before and after the work.
- This authorization record and the WP1 implementation report under `local/`.

## Environment

Local workspace `c:\repos\WordlyEditor`. No provider calls. Backup mirror stays unused. No commit, push, or deploy.

## Allowed targets

- Source, tests, and the one new migration folder.
- `local/a1-wp1/` disposable copies and inventories.
- `docs/backup-format.md` only to state that format v1 still omits Series rows.
- `docs/development/CURRENT-INCREMENT.md` only to point at this record without advancing the increment.

## Exclusions

- Writes to `prisma/dev.db`, including `pnpm db:deploy` and `pnpm db:migrate:dev` against that file.
- Backfill, reader switch, public membership workflow, navigation, UI, ownership transfer, detachment, lifecycle, Narravell, backup format v2, Help changes, and `PROGRESS.md` changes.
- Automatic progression to WP2.
- Using the sole preservation backup, or any existing backup, as the migration target.

## External transmission

Not permitted. No provider calls and no push.

## Acceptance reviewer

The author. The implementation authorization above stopped at the review gate and was not itself acceptance.

## Acceptance addendum

On 2026-12-17 the author authorized formal review, acceptance, and a local commit of A1-WP1 if the implementation satisfied the approved scope and verification requirements. The review accepted the package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). This addendum does not authorize A1-WP2 through A1-WP8, an authoritative database migration, completion of A1, or certification of A-G01 through A-G16.

Authoritative Series membership activation cannot occur until portable Series backup and restoration are demonstrated.

## Release authorization

None. No push.
