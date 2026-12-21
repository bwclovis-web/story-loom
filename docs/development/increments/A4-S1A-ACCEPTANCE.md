# A4-S1a membership-correct sibling Weave listing acceptance

Date: 2026-12-20.

The author accepted the independently reviewed A4-S1a candidate. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md). The accepted specification SHA-256 remains `d343c44f6b9a8d08edc0390484d02f3c0901093c3343bd396bb47668db2df9e1`. The implementation authorization remains [A4-S1A-AUTHORIZATION.md](A4-S1A-AUTHORIZATION.md).

This record accepts membership-correct sibling Weave listing only. It does not complete A4 or SL2-002. It does not authorize later A4 slices, setup/payoff writer changes, series-owned grids, a Series Plan host, schema change, or chronology inference. It does not certify A-G01 through A-G16.

## What was accepted

The isolated candidate in `local/spec-a4-unified-planning` on `spec/a4-unified-planning` from baseline `9ebb6410ac06ec5f391aa839e6fdb756747db49c`.

- Sibling Weave listing follows confirmed series membership through the existing `listSeriesBookProjects` availability contract.
- The series panel shows only other confirmed member books.
- Empty series-panel behavior hides the panel when no other-book beats exist.
- Existing setup/payoff writes stay.

Accepted candidate identity:

- Worktree: `local/spec-a4-unified-planning`
- Branch: `spec/a4-unified-planning`
- HEAD: `9ebb6410ac06ec5f391aa839e6fdb756747db49c`
- Accepted candidate fingerprint: `32e3ff3f9853ac4a4decc2df51af23f6a75aaf681d282b222d020cbe159555eb`

The established fingerprint method is the candidate identity. The earlier agent-reported hash is not the accepted identity.

## Review residuals retained as integration verification requirements

This acceptance reuses the already returned independent review. It does not repeat that verification.

- Independent targeted regression: 4 files, 25 tests passed, exit 0.
- Use the established candidate fingerprint.
- Review unused `WEAVE.seriesPanelEmpty`.
- Verify applicable membership-reader configurations.
- Verify rendered series-panel behavior in a browser.
- Verify partial-schema refusal and distinguish listing errors from legitimate empty results.
- Full regression, typecheck, and production build remain lead-sequenced integration gates.

The isolated worktree and candidate stay. Independent release remains subject to shared-file reconciliation, combined verification, and separate integration and deployment authorization. This recording does not merge, publish, or deploy.
