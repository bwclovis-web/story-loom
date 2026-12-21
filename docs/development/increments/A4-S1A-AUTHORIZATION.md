# A4-S1a membership-correct sibling Weave listing authorization

Date: 2026-12-20.

The author accepted A4 specification SHA-256 `d343c44f6b9a8d08edc0390484d02f3c0901093c3343bd396bb47668db2df9e1` and authorized A4-S1a only. Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md). Specification acceptance is recorded in [A4-UNIFIED-PLANNING-ACCEPTANCE.md](A4-UNIFIED-PLANNING-ACCEPTANCE.md).

## Authorized work

Worktree: `local/spec-a4-unified-planning`  
Branch: `spec/a4-unified-planning`  
Baseline: `9ebb6410ac06ec5f391aa839e6fdb756747db49c`

Correct membership-aware sibling Weave listing and its series panel using `listSeriesBookProjects`.

- Sibling beats follow confirmed series membership.
- Standalone books have no series sibling panel of other books.
- Trashed series and trashed projects are excluded from sibling listing.
- No second membership resolver. Leftover `seriesName` is not a membership authority.

## Out of scope

- Setup/payoff writer changes
- Series-owned grids
- A new Series Plan host
- Schema change
- Chronology inference
- Other section 10.1 slices
- CHAR-CTX-05, A2 identity, or A3 knowledge persistence
- Manuscript order, series order, canon, or protection changes

## Shared files

A1 remains owner of Help, labels, and `PROGRESS.md`. A4-S1a may make additive edits to those files in the A4 worktree solely for the membership-correct sibling listing wording. The A1 worktree stays untouched. Later integration reconciles the additive wording.

This authorization does not complete A4, does not authorize later A4 slices, does not migrate the authoritative database, and does not certify A-G01 through A-G16. Commit, push, and deploy remain unauthorized.

The author later accepted A4-S1a candidate `32e3ff3f9853ac4a4decc2df51af23f6a75aaf681d282b222d020cbe159555eb`. The acceptance record is [A4-S1A-ACCEPTANCE.md](A4-S1A-ACCEPTANCE.md). That acceptance does not complete A4, does not authorize later A4 slices, and does not integrate or deploy the candidate.
