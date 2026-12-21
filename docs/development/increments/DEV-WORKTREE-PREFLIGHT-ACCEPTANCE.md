# Developer worktree preflight acceptance

Date: 2026-12-20.

The author authorized acceptance of the bounded developer-preflight candidate if the final independent review confirmed all required safety corrections and no unresolved blocking findings. Those conditions are confirmed. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md).

This record accepts the version-controlled isolated-worktree guide and reusable read-only preflight only. It is developer infrastructure. It is not application functionality. It does not complete A1, does not authorize schema change, and does not certify A-G01 through A-G16.

## What was accepted

The isolated candidate in `local/dev-worktree-preflight` on `spec/dev-worktree-preflight` from baseline `8f49ea8065aee6a8727e1a2b0054f9c33e46e884`.

- `docs/development/ISOLATED-WORKTREE.md` describes the isolated worktree procedure.
- `scripts/dev-preflight.mjs` inspects the environment and fails verification readiness closed unless an explicit disposable database target is configured and isolated.
- The script stays read-only. It does not install, migrate, seed, restore, or write a database.
- Verification readiness fails closed on hard links (`nlink` greater than 1) and compares device and inode identity.

Accepted candidate identity:

- Worktree: `local/dev-worktree-preflight`
- Branch: `spec/dev-worktree-preflight`
- HEAD: `8f49ea8065aee6a8727e1a2b0054f9c33e46e884`
- Accepted candidate fingerprint: `4c4a57bd8f0e3275699f4d8d3654322fb9be84cefed441cc78264acb796e9ce1`

## Review residuals

This acceptance reuses the already returned independent review. It does not repeat that verification.

- Both t206u corrections are present: the “stated” wording is corrected, and the hard-link check is fail-closed.
- Independent disposable cases matched expected exits, including a disposable `nlink=2` fixture and a post-cleanup pass.
- Low residual: `sameFileIdentity` skips comparison when an inode is `"0"`. On this machine the disposable fixture reported a non-zero inode, and `nlink > 1` still fails closed.
- Low residual: one guide sentence remains grammatically uneven after the required wording correction.

Independent release remains subject to separate developer-infrastructure integration authorization. This recording does not merge, publish, or deploy. The accepted preflight is not included in the LWP, A2, and A4-S1a application integration candidate.
