# Explicit authorization record

Date: 2026-12-19.

Author instruction: the author approved the early A2 connectivity sequencing amendment and authorized the bounded persistent SL2-018 cross-record connectivity slice immediately after that amendment.

Increment: A1 remains incomplete. The accepted picker commit is `de3cba76365062c7f42a2223616041562c389d7c`. This record does not complete A1, A2, or SL2-018. A1-WP7e, A1-WP7f, the remainder of A1-WP8, and A1 closure stay on their own authorizations.

## Sequencing amendment

The author permits a later, separately authorized A2 slice for persistent SL2-018 cross-record connectivity before A1 closure. That slice may create, list, navigate, and remove explicit links among currently eligible records, using the accepted shared picker and the existing `RecordLink`, `RecordRelation`, and `PlaceRelation` stores. It must keep stable record IDs, distinguish explicit links from computed mentions, preserve series and standalone availability, and work without a manuscript. It must not add a parallel relationship store, change `worldScope`, membership, ownership, or the availability resolvers, widen relationship endpoints beyond the current eligible types, add inline manuscript insertion, or implement SL2-037 participant-aware arcs. Broader reference-type connectivity, including research notes, magic systems, glossary entries, and other structured worldbuilding records, stays deferred. It is not rejected and it is not completed.

## Approved decisions

- Reuse the accepted shared picker. It returns `Record.id`.
- Store relationships in `RecordLink`, `RecordRelation`, or `PlaceRelation` according to the endpoints those writers already support.
- A simple reference-to-reference link between currently eligible `RecordRelation` endpoints uses the existing `custom` label `Linked`.
- Manuscript chapters and scenes continue to use `RecordLink`.
- Place-to-place typed edges continue to use `PlaceRelation`.
- Availability continues through `listAvailableReferences`, `resolveAvailableReference`, `resolveAvailableImage`, and `listSeriesBookProjects`.
- Computed mentions stay computed on read. Creating a mention does not create an explicit link. Creating an explicit link does not rewrite prose.

## Scope

- Create an explicit link from the open record through the shared picker.
- Show outgoing explicit links.
- Show incoming explicit links and backlinks.
- Present computed mentions separately from explicit links.
- Navigate directly to a linked record.
- Refuse a duplicate link.
- Remove an explicit link without deleting either record.
- Show title, type, home book, and effective availability.
- Work on a standalone book and on a project with no manuscript.
- Show empty, error, unavailable, and confirmation states.

## Permitted files

- `docs/development/CURRENT-INCREMENT.md`
- `docs/development/increments/A2-SL2-018-CONNECTIVITY-AUTHORIZATION.md`
- `src/domain/referenceConnectivity.ts`
- `src/server/services/referenceConnectivityService.ts`
- `src/components/world/referencePicker/**`
- `src/app/projects/[projectId]/records/**`
- `src/app/projects/[projectId]/world/reference-picker-actions.ts`
- `src/components/MentionedByPanel.tsx`
- `src/ui/labels.ts`
- `src/help/outline.ts`
- `src/help/HelpContent.tsx`
- `PROGRESS.md`
- `tests/unit/reference-connectivity.test.ts`
- `tests/acceptance/reference-connectivity.test.ts`
- `local/A2-SL2-018-CONNECTIVITY-IMPLEMENTATION-REPORT.md`
- Disposable databases and `local/a2-sl2-018-connectivity/` artifacts

This package does not edit `.storybook/**`, `src/storybook/**`, `docs/development/CURRENT-DESIGN.md`, `src/app/globals.css`, or live appearance files.

## Isolation

Local workspace `c:\repos\WordlyEditor`. No provider calls. Backup mirror stays unused. Port 2112 stays on the accepted picker build. Tests, builds, and browser verification use disposable databases and a non-default dist directory. Do not write `prisma/dev.db`. Do not reset, reseed, restore, or migrate the authoritative database.

## Exclusions

- Widening `RecordRelation` or `PlaceRelation` endpoints.
- Broader reference-type connectivity.
- Inline manuscript insertion.
- Character identity changes and SL2-006.
- Participant-aware relationship arcs and SL2-037.
- SL2-026, A-G11 certification, schema change, migration, authoritative database writes, commit, and push.

## Stop gate

After implementation and the authorized checks, stop for author review. Do not record acceptance. Do not commit, push, or deploy.
