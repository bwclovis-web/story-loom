# A1-WP7c acceptance

Date: 2026-12-18.

The author authorized the final acceptance review of A1-WP7c. The review found no blocking defects and accepted the package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). The implementation report remains under `local/A1-WP7c-IMPLEMENTATION-REPORT.md`. The authorization record [A1-WP7C-AUTHORIZATION.md](A1-WP7C-AUTHORIZATION.md) stays in place.

This record completes A1-WP7c. It does not complete A1-WP7 or A1. It does not authorize A1-WP7d through A1-WP7f, does not retire the temporary membership reader switch, does not certify A-G01 through A-G16, and does not add a schema migration.

W7-D7 Option A remains author-reviewed dependency resolution for a later package. WP7c only previews. Move-to-book remains unavailable. Leave-shared does not keep sibling availability after membership ends. W7-D1, W7-D3, and W7-D4 remain as accepted in WP7a. W7-D2 and W7-D5 remain as accepted in WP7b.

UI-03 remains the accepted design package. This acceptance does not change Storybook files, `CURRENT-DESIGN.md`, or the UI-03 section of the acceptance register.

## What was accepted

Read-only Series detachment dependency preview.

- The series overview links each live member to `/workspaces/[workspaceId]/series/[seriesId]/leave/[projectId]`.
- The preview reuses `listSeriesBookProjects`, `resolveAvailableReference`, and `resolveAvailableImage`.
- It names affected records and projects, stored scope, current availability, and hypothetical availability after membership would end.
- Blocking means a cross-book pin, card, map image, or series-scoped relation that would make a version 2 portable backup unrestorable.
- Same-project manuscript and reference dependents stay remaining valid.
- Trashed dependent rows are included when backup consistency requires them.
- A foreign workspace, trashed series, trashed book, or non-member is refused. Nothing is written.
- Refusal, unsharing, copy with a new identity and provenance, and author-approved removal are named and not applied.

## Review residuals

The author verification baseline is 13 targeted tests and `pnpm test` with 1207 tests passed. The full suite ran before a display-only correction that labels a leaving book's series-scoped relation as outbound. The 13 targeted tests were re-run after that correction and passed. The isolated production build is `.next-wp7c` in the verification worktree, BUILD_ID `pz08OT-xCXOCYyWX0CRLc`. `tsconfig.json` still shows its pre-existing CRLF-only local difference and is not part of this acceptance. None of those residuals is a blocking defect.

## Known limitations

- A1-WP7d through A1-WP7f remain unauthorized. There is no detach apply, ownership transfer, copy, unshare, or dependency removal.
- Move-to-book is unavailable because home `projectId` remains the ownership location.
- Leave-shared cannot preserve sibling availability after membership ends.
- An empty Series in a workspace with no project rows still cannot write an audit row. This package writes no audit row.
- The temporary membership reader switch remains.
- A-G01 through A-G16 remain unverified.

## Release authorization

None. No push. Acceptance may replace the process on port 2112 with the verified WP7c build. That replacement reads `prisma/dev.db` and does not detach a book, migrate the database, or change author content.
