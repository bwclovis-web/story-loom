# LWP, A2, and A4-S1a isolated integration authorization

Date: 2026-12-20.

The author authorized one isolated integration candidate containing the accepted Living World Profile first slice, A2 character identity, and A4-S1a packages. Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md).

This authorization creates the isolated candidate only. It does not merge application changes into primary `main`, publish, deploy, or complete LWP-EXP, A2, A4, A1, or SL2-002. It does not certify A-G01 through A-G16.

## Authorized candidate

- Worktree: `local/integration-lwp-a2-a4`
- Branch: `integration/lwp-a2-a4`
- Baseline: `9ebb6410ac06ec5f391aa839e6fdb756747db49c`

Integrate one accepted package at a time, in this order:

1. Living World Profile first slice `bc4ec2ecba52552b17db4b1dc48d71d1731545322e6f9e02d8e023b5b179ddbb`
2. A2 character identity `7f0c44df7056e643feb4940fd5da39365ccf420c5c8b8cb967108798ea8a2ee9`
3. A4-S1a `32e3ff3f9853ac4a4decc2df51af23f6a75aaf681d282b222d020cbe159555eb`

Reconcile Help, labels, and `PROGRESS.md` additively. Do not include unfinished A1, A3, glossary, Series Book Creation, editorial vocabulary, Narravell design changes, or the accepted developer preflight.

## Verification

Lead-sequenced verification uses disposable databases only. Required gates: applicable targeted regressions, full regression suite, typecheck, production build, applicable backup and restore verification, remapped-ID recovery, existing record and document preservation, and browser verification of LWP, A2, and A4-S1a. Retained A4-S1a findings stay verification requirements.

Return the combined candidate through independent review for author acceptance. No publication or deployment is authorized.
