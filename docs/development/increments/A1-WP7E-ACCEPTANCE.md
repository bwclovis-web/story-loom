# A1-WP7e acceptance

Date: 2026-12-19.

The author accepted the corrected A1-WP7e assignment, mapping, and template reconciliation package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). The authorization record [A1-WP7E-AUTHORIZATION.md](A1-WP7E-AUTHORIZATION.md) stays in place. The implementation report remains under `local/A1-WP7e-IMPLEMENTATION-REPORT.md`.

This record completes bounded A1-WP7e. It does not complete A1-WP7 or A1. It does not authorize broader WP7d copy, unshare, ownership transfer, or dependent removal, A1-WP7f, the remainder of A1-WP8, reader-switch retirement, remaining SL2-018 work, or SL2-037. It does not certify A-G01 through A-G16 and does not add a schema migration.

W7-D6 remains the approved default: Upgrade keeps book designation, treats `seriesName` as a leftover descriptive label, and does not create, join, or leave a Series. Confirmed membership stays authoritative. Leftover-label confirmation stays the existing mapping workflow.

## What was accepted

Assignment, mapping, and template reconciliation with confirmed membership.

- Upgrade this project keeps `bookName`, draft kind, groups, and `worldScope`.
- A stored series name is shown as a leftover label. Upgrade does not offer it as the way to join or leave a Series.
- Changing book designation does not create or remove membership.
- Mapping confirmation remains available for leftover labels. Confirmation does not rename a Series and does not detach a book. Stored leftover labels stay.
- Mapping preview distinguishes confirmed Series membership from unresolved leftover-label proposals. A confirmed member with a blank leftover label is not listed as standalone. An already confirmed mapping is not shown again as a new unconfirmed proposal. Unresolved leftover groups remain available.
- Successful confirmation refreshes proposal counts, membership classifications, and confirmed Series information.
- Series-scoped templates and categories continue to follow `listSeriesBookProjects`.
- Upgrade, mapping, templates, and reference availability work when a project or Series member has no manuscript, draft, chapter, or scene.
- Version 1 and version 2 portable recovery remain compatible.

Accepted candidate identity at review:

- Branch: `cursor/a1-wp7e`
- Worktree: `local/a1-wp7e`
- Accepted implementation baseline: `0cc8bb85b890fabaae06ce4e56cf0759bac181e6`
- Accepted candidate fingerprint: `3f71d7a59bf2b66dc12998cbc4c34babe3e66617739aa094792d900900e08ba3`
- Verified isolated BUILD_ID: `p1fduIb2FtAnq6_cA-WRk`

## Review residuals

This acceptance reuses the recorded isolated verification. It does not repeat the full regression suite.

Corrected-candidate verification:

- Targeted tests: 5 files, 26 tests, passed.
- Typecheck exit 0.
- Isolated production build exit 0, BUILD_ID `p1fduIb2FtAnq6_cA-WRk`.
- Browser verification used disposable `local/a1-wp7e-verify/runtime.db` on `127.0.0.1:2126`.
- Isolated Chrome keyboard traversal reached the remaining Upgrade controls and mapping confirmation actions.

Reused regression evidence:

- Full regression from the pre-correction WP7e tree: 231 files, 1243 tests, passed. The later corrections changed mapping presentation and post-confirm refresh. They did not change membership write authority, shared availability resolvers, or data integrity.

The earlier incomplete Tab traversal was a browser-automation limitation. Isolated Chrome keyboard traversal succeeded on the corrected build.

## Known limitations

- `assignmentService` can still write `seriesName` if a caller submits a changed leftover label. Upgrade no longer offers that control. Membership still does not follow that write.
- Broader WP7d copy, unshare, ownership transfer, and dependent removal remain outstanding.
- A1-WP7f and the remainder of A1-WP8 remain unauthorized.
- The temporary membership reader switch remains.
- Remaining SL2-018 work and SL2-037 remain deferred.
- A-G01 through A-G16 remain unverified.
- ADR-119 names WCAG 2.2 AA as a target. This acceptance does not certify that conformance.
- Help, labels, and `PROGRESS.md` remain shared with the independent UI-06 design workstream. The designated later shared-file merge owner is the author.

## Release authorization

None. No push. No deploy. No authoritative database migration.
