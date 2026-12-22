# Timeline, A4-S5, and A1 closeout acceptance

Date: 2026-12-22.

The author accepted the completed production deployment of published `main` `1c7d17868c69b5094cf273198e9306bb72746fe5` and authorized final review, combined verification, and publication of the compatible Timeline, A4-S5, and A1 closeout changes as they became ready. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md).

This record accepts that combined candidate only. It does not complete A1, A4, TPCE, SL2-011, or SL2-019. Chronology export, TPCE-S4, and A4-S6 stay withheld. A3 Slice 3 writes stay blocked pending the outstanding data-shape and recovery decisions. Cross-book backlinks stay prepared and unimplemented. Production deployment of this release requires separate authorization. This record does not restart production, open the author database, migrate the authoritative database, or certify A-G01 through A-G16.

## Accepted identity

- Worktree: `local/integration-timeline-a4-a1`
- Branch: `integration/timeline-a4-a1`
- Baseline: `1c7d17868c69b5094cf273198e9306bb72746fe5`
- Combined fingerprint: `d4d4fbc524c9e7ce35169d7fbecc7f874ea242c1c0c2446502dd483af640ebbd`
- Application commit: `acd3b8dfd4f7acf7e80bcba83f7faf8024834772`
- Merge commit on `main`: `e7262ff3df3bf7b63afbba451fa6331a47a90766`
- Publication commit: `612873ac6bb0a8aca5c58a1c5287eb01da728bb7`
- Isolated BUILD_ID: `1GeJrhQTfTaTN8bc0GyFq`

## Review

Independent re-review accepted the Timeline candidate `e2df64078917c4410a4eaebbceef85f094951e8b0240faa2b1681694f9ec9cad`, the A4-S5 candidate `87eecdcdcbe4e075290db6923af055c579dfb82d96589492c040f8d98fbcd653`, and the A1 closeout candidate `e81adfdd0552b9b183c7bfab8c03ae122145533c2010b6e47fe84ea96b6c2608`. Independent combined review accepted fingerprint `d4d4fbc524c9e7ce35169d7fbecc7f874ea242c1c0c2446502dd483af640ebbd`. Combined type fixes for A4-S5 against current domain types did not change inspection behavior. Residual Low notes remain non-blocking: chronology Help under-describes incomplete Series schema, leftover chronology fallback UI, revelation Help omitting book order, leftover gated-reader test titles, and a stale `seriesName` schema comment.

## Verification

- Targeted tests after combination: 15 files, 100 tests passed, exit 0
- Full suite: 280 files, 1622 tests passed, exit 0
- Typecheck exit 0
- Isolated production build exit 0, BUILD_ID `1GeJrhQTfTaTN8bc0GyFq`, directory `.next-integration-timeline-a4-a1`
- No Prisma schema migration or backup-format bump. Schema comments only.
- Isolated browser checks on disposable invented data at `127.0.0.1:2174`:
  - Timeline event detail named story chronology, manuscript order, story-time anchors, and revelation order.
  - Calendar month listing showed a complete structured date on its day and kept an unknown date off day cells.
  - Series chronology listed confirmed members and showed no membership for a leftover-label standalone book.
  - Character and world planning used `ProjectPageHeader` with crumbs and labeled approved series plans as Intention.
  - The Write sensory panel stayed closed by default. Opening an occurrence selected the saved passage.

## Published inventory

Published to `main` at merge `e7262ff3df3bf7b63afbba451fa6331a47a90766`:

- Interactive Timeline and Calendar distinction of story chronology, manuscript order, story-time anchors, and revelation order, plus calendar-day listing of complete structured dates.
- Read-only A4-S5 character and world planning inspection.
- A1 closeout retirement of `WORDLY_SERIES_MEMBERSHIP_READER` and the runtime `seriesName` membership fallback. Sibling listing uses confirmed Series membership only.

## Deployment requirements

Production deployment requires separate authorization.

- Do not restart port 2112 until that authorization
- Do not open, migrate, reset, or reseed the author database
- No schema migration or backup-format change in this release
- Keep the previous production BUILD_ID until a later authorized deploy retains it
