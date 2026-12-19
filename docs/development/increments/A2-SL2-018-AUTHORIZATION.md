# Explicit authorization record

Date: 2026-12-18.

Author instruction: the author explicitly authorized the bounded A2 SL2-018 availability-correct shared reference picker. The instruction follows the sequencing amendment in `docs/development/CURRENT-INCREMENT.md` and the prepared prompt in `local/A1-WP7d-IMPLEMENTATION-REPORT.md`.

Accepted functional baseline named by the author: `1ccb28b5a3e0ee5a7705eef6e0247c6b9123f25d`.

HEAD when this authorization was recorded: `3e9802db1394c0f2d92c166310be6ad5982cebc4`.

Increment: A1 remains incomplete. This record does not complete A1, A2, or SL2-018. A1-WP7e, A1-WP7f, the remainder of A1-WP8, and A1 closure stay on their own authorizations.

## Approved decisions

- Section 5 of `local/D1-A2-WORLD-REFERENCE-SPECIFICATION.md` is the compatibility layout for this picker. That acceptance does not approve a visual migration, UI-04, UI-05, or the rest of that specification.
- The picker is a dialog. It is not a route and it does not replace the World hub.
- One picker returns `Record.id`. Display text is resolved at read time.
- Listing and selection use only `listAvailableReferences`, `resolveAvailableReference`, `resolveAvailableImage`, and `listSeriesBookProjects`.
- No second availability or membership resolver. No cached sibling set used as an availability authority.
- `PdfReferencePicker` and `ReferenceTaxonomyPicker` keep their jobs.
- Additional UX in the same authorization: each row shows title, record type, category, home book, effective availability, and the stable record id. A preview stays inside the current workflow. Loading, empty, error, selected, and unavailable states are shown. Shared UI components are reused. The component stays free of a theme family so a later Narravell shell can mount it.

## Scope

- Search title, alias, and category among records available to the current book.
- Book-local records in the open project and series-shared records from the current resolvers may appear. Book-scoped records from another book stay out.
- A standalone book, a series member, and a project with references and no manuscript can open the picker.
- Keyboard path: search, type filter, rows, Preview, Select, and Cancel. Escape closes and returns focus to the opener.
- An id already linked for the caller's purpose stays visible and cannot be selected. The current record cannot be selected as its own target. Preview remains available.
- The World hub hosts the dialog. Choosing a reference shows the returned id. It does not write a link.

## Permitted files

- `docs/development/CURRENT-INCREMENT.md`
- `docs/development/increments/A2-SL2-018-AUTHORIZATION.md`
- `src/domain/referencePicker.ts`
- `src/server/services/referencePickerService.ts`
- `src/components/world/referencePicker/**`
- The earlier path `src/components/references/` is ignored by the existing `.gitignore` rule `references/`, which keeps imported reference files out of git. The picker source lives under `src/components/world/referencePicker/` so the reviewable tree can see it. `.gitignore` is unchanged.
- `src/app/projects/[projectId]/world/reference-picker-actions.ts`
- `src/app/projects/[projectId]/world/page.tsx`
- `src/ui/labels.ts`
- `src/help/outline.ts`
- `src/help/HelpContent.tsx`
- `PROGRESS.md`
- `tests/unit/reference-picker.test.ts`
- `tests/acceptance/reference-picker.test.ts`
- `local/A2-SL2-018-IMPLEMENTATION-REPORT.md`
- Disposable databases and `local/a2-sl2-018/` artifacts

This package does not edit `.storybook/**`, `src/storybook/**`, `src/components/ui/**`, `CURRENT-DESIGN.md`, `ACCEPTANCE-REGISTER.md`, `src/app/globals.css`, or the UI-04b files.

## Permitted operations

- Record this authorization before implementation.
- Implement the picker, its World hub host, Help, labels, and tests.
- Synthetic Storybook stories only under `src/components/world/referencePicker/`.
- Targeted tests, typecheck, the full regression suite, an isolated production build, and browser verification on disposable databases.
- A separate worktree or equivalent isolation for typecheck, build, and browser verification.

## Isolation

Local workspace `c:\repos\WordlyEditor`. No provider calls. Backup mirror stays unused. Port 2112 stays on its current process. Tests, builds, and the verification server use disposable databases and a non-default dist directory or an isolated worktree. Do not write `prisma/dev.db`. Do not reset, reseed, restore, or migrate the authoritative database.

## Exclusions

- Persistent cross-record links, backlinks, inline manuscript insertion, character identity changes, and participant-aware relationship arcs.
- The rest of the SL2-018 minimum beyond this picker.
- SL2-026, SL2-006, SL2-037, A-G11 certification, UI-04 palettes, a visual migration, Workbench, and a new shell.
- Schema changes, migrations, authoritative database writes, commits, and pushes.
- Copy, unshare, relocation, or dependent removal.
- Changes to `worldScope`, membership, ownership, the four resolvers, canon, or protection.

## Stop gate

After implementation and the authorized checks, stop for author review. Do not record acceptance. Do not commit, push, or deploy.

## Rollback

Remove the picker files and the World hub button, and delete this authorization paragraph from `CURRENT-INCREMENT.md`. Do not delete the author database. Do not replace the process on port 2112.
