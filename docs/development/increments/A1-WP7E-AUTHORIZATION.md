# Explicit authorization record

Date: 2026-12-19.

Author instruction: the author reviewed the WP7e implementation plan and explicitly authorized A1-WP7e — assignment, mapping, and template reconciliation.

Increment: A1-WP7d bounded membership-only detachment remains accepted. A1 is not complete. This record does not advance A1 to complete. Broader WP7d remainder, A1-WP7f, the remainder of A1-WP8, reader-switch retirement, remaining SL2-018 work, SL2-037, an authoritative database write, and a schema migration are not authorized.

Accepted baseline: `0cc8bb85b890fabaae06ce4e56cf0759bac181e6`.

## Approved decisions

- W7-D6 default: keep book designation on Upgrade this project.
- Treat `Project.seriesName` as a legacy descriptive label.
- Do not allow Upgrade to create, join, or leave a Series.
- Preserve existing stored labels.
- Direct authors to the authoritative Series membership workflow.

W7-D1, W7-D3, W7-D4, and W7-D8 remain as accepted in WP7a. W7-D2 and W7-D5 remain as accepted in WP7b. Bounded WP7d remains membership-only.

## Scope

Reconcile Upgrade this project, mapping confirmation, and series-scoped templates with confirmed membership authority.

- Upgrade keeps `bookName`, draft kind, groups, and `worldScope`.
- Upgrade shows a stored `seriesName` as a leftover label and does not offer it as the way to join or leave a Series.
- Changing book designation, or writing a leftover label through the existing assignment writer, does not create or remove membership.
- Mapping confirmation remains available for leftover labels. It does not rename a Series and does not detach a book.
- Series-scoped templates and categories continue to follow `listSeriesBookProjects`. A book with no live membership does not see sibling templates.
- Upgrade, mapping confirmation, template availability, and reference availability work for a project or Series member with no manuscript, draft, chapter, or scene.
- No schema migration.
- No new world entity.

## Manuscript-independent operation

Projects and series that contain no manuscript, draft, chapter, or scene remain supported. This package must not require placeholder manuscript content.

## Permitted files

- `docs/development/CURRENT-INCREMENT.md`
- `docs/development/increments/A1-WP7E-AUTHORIZATION.md`
- `src/app/projects/[projectId]/upgrade/page.tsx`
- `src/app/projects/[projectId]/upgrade/UpgradeClient.tsx`
- `src/ui/labels.ts`
- `src/help/HelpContent.tsx`
- `PROGRESS.md`
- `tests/acceptance/series-assignment-reconciliation.test.ts`
- `local/A1-WP7e-IMPLEMENTATION-REPORT.md`
- Disposable databases and `local/a1-wp7e/` artifacts

Correction authorization, 2026-12-19: the author withheld final acceptance pending bounded mapping presentation corrections and keyboard verification. Permitted correction files also include:

- `src/domain/seriesMappingPreview.ts`
- `src/app/(site)/workspaces/[workspaceId]/series-mapping/page.tsx`
- `src/app/(site)/workspaces/[workspaceId]/series-mapping/actions.ts`
- `src/components/library/SeriesMappingPreview.tsx`
- `tests/unit/seriesMappingPreview.test.ts`

The leftover-label preview token and confirmation apply path stay the membership write authority. Presentation may distinguish confirmed membership from unresolved leftover-label proposals.

Help, labels, and `PROGRESS.md` are shared with the independent UI-06 design workstream. This package edits those files only in the functional worktree `local/a1-wp7e`. It does not modify the UI-06 worktree. `src/help/outline.ts` and `src/app/globals.css` stay unchanged unless a later merge checkpoint requires them. The designated integration owner for a later shared-file merge is the author.

## Permitted operations

- Record this authorization.
- Implement the bounded WP7e reconciliation, Help, labels, and tests.
- Targeted tests, typecheck, the full regression suite, an isolated production build, isolated browser smoke, and portable backup restoration on disposable databases.
- Read-only confirmation that port 2112 was not interrupted.

## Isolation

Local workspace worktree `c:\repos\WordlyEditor\local\a1-wp7e` on branch `cursor/a1-wp7e`. No provider calls. Backup mirror stays unused. Production port 2112 stays on the accepted connectivity build. Tests, builds, and smoke servers use disposable databases and a non-default `WORDLY_DIST_DIR`. Do not write `prisma/dev.db`. Do not reset, reseed, restore, or migrate the authoritative database.

## Verification requirements

Disposable fixtures:

- A standalone project without a manuscript.
- A standalone project with a leftover `seriesName`.
- A Series member without a manuscript.
- A Series member with a manuscript.
- Mapping confirmation.
- Upgrade designation changes.
- Series-scoped template availability.
- Portable recovery compatibility.

Reuse applicable accepted WP7a–WP7d, WP4 reader, and A2 connectivity evidence where HEAD, command, isolation target, and scope still match. Run heavyweight verification sequentially.

## Exclusions

- Broader WP7d copy, unshare, ownership transfer, and dependent removal.
- A1-WP7f and the remainder of A1-WP8.
- Reader-switch retirement.
- Remaining SL2-018 features and SL2-037.
- A new independent world entity.
- Schema change or migration.
- Authoritative database writes.
- UI-06 implementation.
- Commit, push, or deploy.

## Author review gate

The author. This implementation authorization stops at the review gate and is not itself acceptance. Produce `local/A1-WP7e-IMPLEMENTATION-REPORT.md` and stop.

## Release authorization

None. No push.
