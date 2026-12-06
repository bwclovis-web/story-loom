# Acceptance register
Status at packaging: historical source audit only; no new runtime evidence.

| Gate | Requirement | Status |
|---|---|---|
| A0-G01 | Current repository baseline established | Source baseline established |
| A0-G02 | Existing implementation reconciled | Partial |
| A0-G03 | Test baseline executed and documented | Outstanding |
| A0-G04 | Existing project data inventoried | Outstanding |
| A0-G05 | Backup and recovery demonstrated | Outstanding |
| A0-G06 | Critical defects identified and assessed | Partial |
| A0-G07 | Migration risks documented | Partial |
| A0-G08 | Author-readiness requirements reconciled | Partial |
| A0-G09 | Exact A1 scope established | Partial |
| A0-G10 | Author acceptance recorded | Outstanding |

For each requirement add evidence: ADR, package, commit, source path/symbol, test/command, environment/target (sanitized), expected/actual, exit code, coverage, status, reviewer/date. Never treat source support as PASS. Use AUTHOR-READINESS.md for A-G01–16.

## v3.1 author-readiness reconciliation

On 2026-12-05 the author authorized a documentation-only amendment to Master Development Backlog v3.1. A-G11 now includes the A2 reference-connectivity minimum in AUTHOR-READINESS.md and ../architecture/ux/REFERENCE-CONNECTIVITY.md. No gate status changes. A-G11 remains Unverified. A0-G08 remains Partial: the requirement text is reconciled, and runtime evidence is still outstanding. This entry does not authorize A0.2 execution, A1, implementation, schema change, or data migration.

Definition of done: traceable requirements; relevant tests pass; compatibility and restore verified; permissions enforced; usable workflow; applicable accessibility; accurate failure states; help/PROGRESS updates for behavior changes; no blocking regressions; author acceptance. Corruption, lost identity/relationships, unrecoverable migration, unauthorized canon/prose, leakage and wrong-draft export block affected release.
