# Explicit authorization record

Date: 2026-12-19.

Author instruction: the author authorized bounded SL2-030-A manuscript-independent project creation, then authorized bounded create-dialog presentation refinements on the existing candidate.

Increment: A1-WP7e remains accepted. A1 is not complete. SL2-030 as a whole is not complete. This record does not advance A1, does not authorize the rest of SL2-030, and does not authorize UI-06 implementation. An authoritative database write, a schema migration, a commit, a push, and a deploy were not authorized by the implementation instruction. Acceptance and local integration are recorded separately.

Accepted baseline: `d6170eb168865492e2cf188f1d3bdee4301bf7c1`.

## Scope

Library create offers three request-time starting workflows: Build a world, Plan a story, and Write a manuscript. These are opening choices, not stored project types.

- World-first create writes only the Project row and opens World.
- Planning-first create writes only the Project row and opens Weave.
- Neither start scaffolds a manuscript, draft, chapter, scene, starter World record, or Weave grid.
- Manuscript-first create keeps the existing templates and opens Write.
- A project title remains required. A book designation stays optional. Create does not join a Series.
- Later manuscript work uses Write chapter creation and the existing import paths. Existing world, planning, reference, and series identifiers stay unchanged.

Presentation refinements authorized on the existing candidate:

- Author-facing descriptions for the three start cards.
- Compact multi-column manuscript template choices where width permits.
- Create and Cancel stay visible at short desktop heights and narrow viewports.
- Independent dialog scrolling, keyboard traversal, focus containment, Escape, focus return, and duplicate-submission prevention.
- Preserve Narravell typography, live theme tokens, and selectable card presentation.

## Manuscript-independent operation

World-first and planning-first projects contain no manuscript content and no unintended starter records. Later manuscript creation and import remain available.

## Permitted files

- `docs/development/CURRENT-INCREMENT.md`
- `docs/development/increments/SL2-030-A-AUTHORIZATION.md`
- `src/app/(site)/actions.ts`
- `src/app/globals.css`
- `src/components/library/LibraryDialogs.tsx`
- `src/components/ui/RadioGroup/RadioGroup.tsx`
- `src/components/ui/RadioGroup/radioGroupVariants.ts`
- `src/domain/projectStarts.ts`
- `src/help/HelpContent.tsx`
- `src/help/outline.ts`
- `src/server/services/projectCreateService.ts`
- `src/ui/labels.ts`
- `PROGRESS.md`
- `tests/unit/project-starts.test.ts`
- Disposable databases and `local/sl2-030-a/` artifacts

Help, labels, styling, and `PROGRESS.md` are shared with the independent UI-06 design workstream. This package edits those files only in the functional worktree `local/sl2-030-a`. It does not modify the UI-06 worktree. The designated later shared-file merge owner is the author.

## Permitted operations

- Record this authorization.
- Implement the bounded create workflows, presentation refinements, Help, labels, and tests.
- Targeted tests, typecheck, an isolated production build, and isolated browser checks on disposable databases.
- Read-only confirmation that the authoritative database was not a verification target.

## Isolation

Local workspace worktree `c:\repos\WordlyEditor\local\sl2-030-a` on branch `cursor/sl2-030-a`. Tests, builds, and smoke servers use disposable databases and a non-default dist directory. Do not write `prisma/dev.db`. Do not reset, reseed, restore, or migrate the authoritative database. Do not interrupt port 2112.

## Out of scope

The rest of SL2-030, A1 completion, UI-06 implementation, schema change, authoritative database migration, push, and deploy.
