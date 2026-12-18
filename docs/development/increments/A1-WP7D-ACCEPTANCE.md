# A1-WP7d acceptance

Date: 2026-12-18.

The author authorized the final acceptance review of the bounded A1-WP7d membership-only detachment. The review found no blocking defects and accepted that bounded package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). The implementation report remains under `local/A1-WP7d-IMPLEMENTATION-REPORT.md`. The authorization record [A1-WP7D-AUTHORIZATION.md](A1-WP7D-AUTHORIZATION.md) stays in place.

This record completes the bounded membership-only detachment. It does not complete the original broader WP7d scope. Copy, unshare, ownership transfer, and dependent removal remain outstanding requirements. It does not complete A1-WP7 or A1. It does not authorize A1-WP7e or A1-WP7f, does not retire the temporary membership reader switch, does not certify A-G01 through A-G16, and does not add a schema migration.

The early SL2-018 reference-picker sequencing amendment recorded in `CURRENT-INCREMENT.md` stays in force. This acceptance does not authorize A2 implementation.

W7-D7 Option A remains author-reviewed resolution for a later package. This package does not collect or apply a resolution choice. Move-to-book remains unavailable. Leave-shared does not keep sibling availability after membership ends. W7-D1, W7-D3, and W7-D4 remain as accepted in WP7a. W7-D2 and W7-D5 remain as accepted in WP7b.

UI-04 remains the current design package. This acceptance does not change Storybook files, `CURRENT-DESIGN.md`, or the UI-04 sections of the acceptance register.

## What was accepted

Confirmed membership-only Series detachment.

- The existing leave route requires an explicit confirmation before apply.
- Apply rebuilds the accepted WP7c preview inside one transaction and refuses a stale preview token.
- Blocking dependencies, unknown dependency classes, and a backup that would be unrestorable refuse the operation. Nothing is written in those cases.
- Apply deletes only the confirmed `SeriesMembership` row.
- Project identity, manuscripts, revisions, record ownership, stored scopes, book designations, leftover series labels, and other members' stored positions stay.
- The detached book remains openable as a standalone book.
- A version 2 portable backup taken after detach restores onto a disposable database with the membership removed and the remaining position unchanged. Version 1 remains readable and creates no membership.
- Copy, unshare, relocation, and dependent removal are named and not applied.

## Review residuals

The author verification baseline is 21 targeted tests and `pnpm test` with 1215 tests passed. The full suite passed twice, including a re-run after overlapping UI-04 file timestamps. Isolated typecheck in `C:/Users/bwclo/AppData/Local/Temp/wp7d-verify` exited 0. The isolated production build is `.next-wp7d` in that worktree, BUILD_ID `L8NSKTN2FODCYz0vVHJs7`. Browser verification used a disposable database on port 2113. `tsconfig.json` still shows its pre-existing CRLF-only local difference and is not part of this acceptance. The success path opens the detached book; `SERIES_DETACH.resultDetached` is defined and is not shown as a banner. None of those residuals is a blocking defect.

## Known limitations

- Copy, unshare, ownership transfer, and dependent removal remain outstanding. The original broader WP7d scope is not complete.
- A1-WP7e and A1-WP7f remain unauthorized.
- Move-to-book is unavailable because home `projectId` remains the ownership location.
- Leave-shared cannot preserve sibling availability after membership ends.
- An empty Series in a workspace with no project rows still cannot write an audit row. This package writes the audit row on the leaving project.
- The temporary membership reader switch remains. Apply refuses unless it is exactly `on`.
- A2 implementation remains unauthorized. The SL2-018 sequencing amendment only permits a later separate authorization.
- A-G01 through A-G16 remain unverified.

## Release authorization

None. No push. Acceptance may replace the process on port 2112 with the verified WP7d build. That replacement reads `prisma/dev.db` and does not detach a book, migrate the database, or change author content.
