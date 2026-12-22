# Ownership transfer, A3 Slice 2, and calendar-save preview acceptance

Date: 2026-12-22.

The author authorized final acceptance, integration, and GitHub publication of combined candidate `6910347e349e51a8430dea990377182c67e92107616f58474e0a7713564a59b9` once the remaining gates passed. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md).

This record accepts that candidate only. It does not complete A1, A3, TPCE, SL2-011, or SL2-019. Chronology export stays withheld. Production deployment requires separate authorization. This record does not restart production, open the author database, migrate the authoritative database, or certify A-G01 through A-G16.

## Accepted identity

- Worktree: `local/integration-three-slices`
- Branch: `integration/three-slices`
- Baseline: `aab45dc91fc9ac60ef7c437ddaec621b771c0ef6`
- Accepted fingerprint: `6910347e349e51a8430dea990377182c67e92107616f58474e0a7713564a59b9`
- Application commit: `79bd0feb390edf078e3a54fe27fd6fe63c24974d`
- Merge commit on `main`: `da03cb8d98eaf570fabb730553240da717734345`
- Publication commit: `746e916d651de8a4e71f486a5572da1bc45e9de7`
- Isolated BUILD_ID: `k_ihwcZCiQhBBZ0rIXpeV`

## Review

Final review found no Blocking or High findings.

Retained non-blocking residuals:

- Medium: live-writer recovery proof remains partial for restore after images or proofread-run moves, a second transfer, batch transfer, a trashed former home, and permanent-deletion refusal. The disposable restore after the isolated browser transfer preserved the moved home, historical `Source.projectId`, `record.ownership_transfer` lineage, and the structured date.
- Medium: transfer preview availability is a formula, not a post-transfer `resolveAvailableReference`.
- Medium: an ID-less calendar delete plus rename of a survivor to the removed row's unique name fails closed as invalid until confirmation. The author form sends IDs.
- Medium: ordinary earlier Assist questions that are not complete units of the currently allowed context are omitted. Filtering stays fail-closed.
- Low: Assist has no Planning selector and stays drafting or editorial by scope. Transfer destination uses native radios. A service-level calendar save can omit a preview token when no dates would be cleared; the author UI requires preview first.

## Verification

- Reused serial suite after type fixes: 276 files, 1594 tests passed, exit 0
- Typecheck exit 0, reconfirmed on the accepted fingerprint
- Isolated production build exit 0, BUILD_ID `k_ihwcZCiQhBBZ0rIXpeV`, directory `.next-three-slices-verify`
- No Prisma schema, migration, or backup-format change
- Isolated browser checks on disposable `local/verify/three-slices-browser.db` at `127.0.0.1:2157`:
  - Transfer preview of Harbor Light to Harbor Ledger wrote nothing. Confirmed apply moved `rec_three_harbor_light` to `prj_three_harbor`, kept revision 1, and appended one `record.ownership_transfer` lineage row. Historical source home stayed Salt Ledger.
  - Editorial and drafting context export omitted unstructured dossier prose and later-series plan text. Planning included both.
  - Calendar rename Frost to Deepfrost kept the Pact sealed date at day 12 of the surviving month ID. Preview of removing that month listed Pact sealed as invalid, left Confirm calendar save disabled until the clear tick, and wrote nothing.
- Disposable restore into `local/verify/three-slices-restore.db` recovered moved home `prj_three_harbor`, historical source home `prj_three_salt`, lineage count 1, and event day 12 / month position 1.

## Published inventory

Published to `main` at merge `da03cb8d98eaf570fabb730553240da717734345`:

- Bounded Option A ownership-transfer writer. Reviewed `Record.projectId` relocation, viewing-book bind, glossary refusal, preserved identity and historical provenance, and `record.ownership_transfer` lineage. No schema change, format bump, or new Source kinds.
- A3 Slice 2 story-point, conversation-history, dossier, and mode-aware context rules. No new persistence fields. A3 Slice 3 remains unauthorized.
- Calendar-save preview that preserves representable dates and requires explicit confirmation before clearing invalid dates.
- Chronology export remains withheld. No confirmed owner exists among context export, PDF compile, and dictionary export.

## Deployment requirements

Production deployment remains unauthorized. When later authorized:

- No new migration. Do not reset or reseed the author database.
- Portable format stays version 3 when editorial rows exist. Versions 1 and 2 stay readable.
- Take a fresh backup, verify restore, and compare inventories before replacing the running server.
- Build to a new `WORDLY_DIST_DIR`. Keep the previous published dist until the new process is confirmed.
- During this publication, port 2112 was still the previously published server, BUILD_ID `tXymMnyd6Q5ZL108PfW-v`. This publication did not restart it.
