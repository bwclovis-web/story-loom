# Explicit authorization record

Date: 2026-12-19.

Author instruction: the author approved and explicitly authorized the bounded A1-WP7d remainder slice: Reviewed Removal of Blocking Dependents.

Increment: A1-WP7d bounded membership-only detachment remains accepted. A1 is not complete. This record does not advance A1 to complete. Copying, dedicated unshare-on-detach, ownership transfer, schema changes, reader-switch retirement, A1-WP7f, the remainder of A1-WP8, A1 closure, an authoritative database write, a commit, a push, and a deploy are not authorized.

Accepted baseline: `f814d7d842366adc3dab26a007c90a50ec34dc6e`.

Dedicated functional worktree: `local/a1-wp7d-remainder`.

## Approved decisions

- W7-D7 Option A remains author-reviewed resolution. This slice collects and applies only reviewed removal of selected blocking dependents.
- Refuse remains the default. Every listed dependent starts as Keep.
- Removal and series detachment stay separate reviewed operations. After removal, the leave preview is rebuilt. Membership is not detached automatically.
- Copy, dedicated unshare-on-detach, ownership transfer, move-to-book, and leave-shared stay later or unavailable.
- `WorldMap.imageId` is required. Removing a map-image association cannot clear that field without deleting the map, its pins, or changing schema. This slice refuses that removal and reports the limitation. It does not delete the map, its pins, or the underlying image.
- `listSeriesBookProjects`, `resolveAvailableReference`, and `resolveAvailableImage` remain the only sibling and availability resolvers.
- `WORDLY_SERIES_MEMBERSHIP_READER=on` stays until a later authorization retires it.

W7-D1, W7-D3, W7-D4, and W7-D8 remain as accepted in WP7a. W7-D2 and W7-D5 remain as accepted in WP7b. Bounded WP7d remains membership-only until this remainder slice is accepted.

## Scope

Reviewed removal of selected blocking dependents on the existing leave route.

The apply:

- Rebuilds the accepted WP7c preview inside the transaction.
- Validates every selected dependent against the current preview, workspace, and this authorized operation.
- Defaults every dependent to Keep and requires explicit selection and confirmation.
- Removes only confirmed blocking pins, board cards, and series-scoped place or record relations.
- Refuses map-image association removal and reports the schema limitation.
- Leaves membership, `worldScope`, record IDs, prose, revisions, images, ownership, protection, and canon unchanged.
- Writes a workspace backup and verifies recoverability before destructive writes.
- Applies all selected removals atomically, or none.
- Audits the write.
- After success, returns to the same leave preview. Existing membership-only detach remains a separate confirmed apply.

## Author experience

- Present each blocking dependent with its affected book, container, dependent type, and cited reference.
- Explain the consequences of removal in author-facing language.
- Distinguish active dependents from trashed dependents.
- Do not silently remove additional dependencies.

## Manuscript-independent operation

Projects and series that contain no manuscript, draft, chapter, or scene remain supported. This package must not require placeholder manuscript content.

## Coordination

UI-07 Storybook prototyping is separately authorized. This functional package does not edit `.storybook/**`, `src/storybook/**`, `CURRENT-DESIGN.md`, or Workbench shell files. Shared Help, labels, styling, and governance files stay author-owned for merge.

## Permitted files

- `docs/development/CURRENT-INCREMENT.md`
- `docs/development/increments/A1-WP7D-REMAINDER-AUTHORIZATION.md`
- `src/domain/seriesDetachPreview.ts`
- `src/server/services/seriesDetachPreviewService.ts`
- `src/server/services/seriesDetachResolveService.ts`
- `src/components/series/SeriesDetachPreview.tsx`
- `src/components/series/SeriesDetachResolveForm.tsx`
- `src/app/(site)/workspaces/[workspaceId]/series/[seriesId]/leave/[projectId]/page.tsx`
- `src/app/(site)/workspaces/[workspaceId]/series/[seriesId]/leave/detach-actions.ts`
- `src/ui/labels.ts`
- `src/help/HelpContent.tsx`
- `src/help/outline.ts`
- `PROGRESS.md`
- `tests/unit/series-detach-preview.test.ts`
- `tests/acceptance/series-detach-resolve.test.ts`
- `tests/unit/help.test.ts`
- Disposable databases and `local/a1-wp7d-remainder/` artifacts

## Exclusions

Copying, dedicated unshare-on-detach, ownership transfer, schema changes, reader-switch retirement, WP7f, remaining WP8, A1 closure, authoritative `prisma/dev.db` writes, port 2112 interruption, commit, push, deploy, and migration.

## Stop

Implementation stops at the author acceptance gate. This authorization does not accept the candidate.

## Bounded usability and keyboard correction

Date: 2026-12-19.

Author instruction: the bounded A1-WP7d reviewed-removal candidate passed functional architecture review. Final acceptance remains withheld pending a bounded usability and keyboard correction. Continue in `local/a1-wp7d-remainder`. Current candidate fingerprint: `0e91f6f6d45669ec1be10038fb9cfeebc5af4a743c9eef611c2f42c85a780609`.

This correction keeps the reviewed-removal operation, Keep as the default, separate membership-only detach, map-image refusal, transaction, audit, backup, and recovery behavior. It may correct confirmed accessibility defects, distinguish the Trash status of a dependent from the Trash status of its cited reference, improve author-facing blocking-dependent presentation, move internal identifiers into secondary disclosure, correct spacing between the membership confirmation checkbox and Leave this series, and group multiple classifications of the same physical board card into one author-facing decision when server-side validation stays complete.

This correction does not authorize copying, unsharing, ownership transfer, schema changes, UI-07, WP7f, remaining WP8, an authoritative database write, a commit, a push, a deploy, or a migration. Implementation stops for final acceptance.

## Acceptance recording and coordinated integration

Date: 2026-12-20.

Author instruction: the author accepted the corrected bounded A1-WP7d reviewed-removal package. Accepted candidate fingerprint `5ca7918c1708ee821f9f908f11d1e26f514378769f82ccc9ba2dffe2678cabcf`. Original baseline `f814d7d842366adc3dab26a007c90a50ec34dc6e`. Verified isolated BUILD_ID `dcEwxSrt1prsF_o5Nv1uX`.

The author authorized acceptance recording, commit, and coordinated integration with the separately authorized Character Profile Relationships defect release. Combined integration must preserve both packages, including shared Help, PROGRESS, and governance records. It must not overwrite the character participant correction or integrate unaccepted UI-07 changes.

This later authorization does not complete A1 or broader WP7d. Copying, dedicated unsharing, ownership transfer, WP7f, remaining WP8, and reader-switch retirement remain unauthorized. It does not authorize a push, deploy, migration, or functional-increment advance. Combined integration stops at the coordinated release gate.
