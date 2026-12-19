# Explicit authorization record

Date: 2026-12-18.

Author instruction: the author explicitly authorized one bounded A2 implementation, the availability-correct SL2-018 reference picker, before A1 closure.

Increment: A1-WP7d membership-only detachment remains accepted. A1 is not complete. This record does not advance A1 to complete. A1-WP7e, A1-WP7f, the remainder of A1-WP8, A1 closure, the rest of the SL2-018 minimum, an authoritative database write, and a schema migration are not authorized.

## Approved decisions

- The early SL2-018 sequencing amendment recorded in `CURRENT-INCREMENT.md` stays in force. This record is the separate A2 implementation authorization that amendment required.
- The author accepts the bounded picker requirements in `local/D1-A2-WORLD-REFERENCE-SPECIFICATION.md` section 5 for a compatibility layout. That acceptance does not approve the rest of that specification, a visual migration, UI-04, or UI-05.
- The picker returns `Record.id`. Display text is resolved at read time.
- Listing and selection use only `listAvailableReferences`, `resolveAvailableReference`, `resolveAvailableImage`, and `listSeriesBookProjects`.
- The picker must not add a second availability or membership resolver, and it must not change `worldScope`, membership, ownership, manuscript prose, canon, protection, or those resolvers.
- Persistent links, backlinks, character identity work, and participant-aware relationship arcs remain subsequent requirements.

## Scope

One reusable reference picker dialog, hosted on the existing World page so an author can open, search, preview, and select an available reference.

The picker:

- Searches title, alias, and category among records available to the current book.
- Filters by the record types the caller allows.
- Lists book-local records in the open project and series-shared records available through the live resolvers.
- Keeps book-scoped records from another book out.
- Works for a standalone book and for a project with no manuscript.
- Shows type, category, alias when it matched, availability, and home book when the home is not the current book.
- Previews the chosen row without editing the record.
- Returns the selected `Record.id`.
- Keeps an already chosen id visible and unavailable for the same caller purpose.
- Supports keyboard movement, Escape, and focus restoration.
- Shows loading, empty, and error states in the dialog.
- Uses the existing dialog, button, search, select, banner, and empty-state patterns.

## Permitted files

- `docs/development/CURRENT-INCREMENT.md`
- `docs/development/increments/A2-SL2-018-PICKER-AUTHORIZATION.md`
- `src/domain/referencePicker.ts`
- `src/server/services/referencePickerService.ts`
- `src/components/references/ReferencePicker.tsx`
- `src/components/references/WorldReferencePickerHost.tsx`
- `src/components/references/ReferencePicker.stories.tsx`
- `src/components/world/WorldReferencePreview.tsx`
- `src/app/projects/[projectId]/world/page.tsx`
- `src/app/projects/[projectId]/world/referencePickerActions.ts`
- `src/ui/labels.ts`
- `src/help/outline.ts`
- `src/help/HelpContent.tsx`
- `src/app/globals.css`
- `PROGRESS.md`
- `tests/unit/reference-picker.test.ts`
- `tests/acceptance/reference-picker.test.ts`
- `tests/unit/help.test.ts` only if a help citation requires it
- `local/A2-SL2-018-IMPLEMENTATION-REPORT.md`
- Disposable databases, screenshots, and `local/a2-sl2-018/` artifacts

Help, labels, World, and `PROGRESS.md` are shared with accepted Series packages. This package does not edit design-track files: `.storybook/**`, `src/storybook/**`, `docs/development/CURRENT-DESIGN.md`, `docs/development/ACCEPTANCE-REGISTER.md`, or shared appearance variant files. A synthetic Storybook example may live beside the new picker component.

## Permitted operations

- Record this authorization.
- Implement the bounded picker, Help, labels, tests, and a synthetic Storybook example.
- Targeted tests, typecheck, the full regression suite, an isolated production build, isolated browser verification, and screenshots on disposable databases.
- Read-only fingerprints of `prisma/dev.db`.
- A separate worktree or equivalent isolation for typecheck, build, and browser verification.

## Isolation

Local workspace `c:\repos\WordlyEditor`. No provider calls. Backup mirror stays unused. Production port 2112 stays on the accepted WP7d build. Tests, builds, and smoke servers use disposable databases and a non-default `WORDLY_DIST_DIR` or an isolated worktree. Do not write `prisma/dev.db`. Do not reset, reseed, restore, or migrate the authoritative database.

## Verification requirements

- Search by title, alias, and category.
- Record-type filtering.
- Book-local and series-shared availability through the live resolvers.
- Stable `Record.id` selection.
- Home-book and availability indicators.
- Preview, selection, and duplicate prevention.
- Keyboard navigation and focus restoration.
- Loading, empty, and error states.
- Standalone book and pre-manuscript project support.
- A former sibling absent after membership ends.
- Responsive layout using existing shared components.

## Exclusions

- Persistent links, backlinks, inline insertion, and grouped relationship surfaces.
- Character identity work and SL2-006.
- Participant-aware relationship arcs and SL2-037.
- The rest of the SL2-018 minimum, SL2-026, A-G11 certification, UI-04, UI-05, Workbench, and a visual migration.
- Schema change or migration.
- Authoritative database writes.
- A1-WP7e and A1-WP7f.
- Reader switch retirement.
- Narravell theme activation.
- Commit, push, or deployment before author review.

## Author review gate

The author. This implementation authorization stops at the review gate and is not itself acceptance. Produce `local/A2-SL2-018-IMPLEMENTATION-REPORT.md` and stop.

## Release authorization

None. No push. No replacement of the accepted build on port 2112.
