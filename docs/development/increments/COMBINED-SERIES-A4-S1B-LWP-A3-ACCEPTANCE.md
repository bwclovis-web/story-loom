# Combined Series, A4-S1b, LWP collections, and A3 Slice 0 acceptance

Date: 2026-12-21.

The author authorized remaining acceptance, integration, and publication gates for Series Book Creation, A4-S1b, LWP collections, and A3 Slice 0, grouped with published A1 remaining WP7d and WP7f. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md).

This record accepts that combined candidate only. It does not complete A1, A3, A4, SL2-001, SL2-030, or LWP-EXP. Slice 1 remains unauthorized. Ownership transfer remains unauthorized. Production deployment requires separate authorization. This record does not restart production, open the author database, or certify A-G01 through A-G16.

## Accepted identity

- Worktree: `local/integration-combined-release`
- Branch: `integration/combined-release`
- Baseline: `efaf36287bb51119ef8fd5025df0fabbfc7199c4`
- Accepted fingerprint: `788b300e6e28919f96b416e49ebfd3b737877db61741a9bef9fbc77e13902ae5`
- Isolated BUILD_ID: `BM9BNiDmU6jZuygUp9DfQ`
- Application commit: `11e14524dbf2cb0f9956c6b20d7a522a15cedb12`
- Merge commit: `7ca6fa9f8d3ac6ce751044b75f5ffadccb2731c1`

## Verification

- Targeted combined suite: 17 files, 106 tests passed, exit 0
- Disposable combined recovery: 1 file, 1 test passed, exit 0
- Serial suite `pnpm exec vitest run --maxWorkers=1 --hookTimeout=30000 --testTimeout=60000`: 254 files, 1437 tests passed, exit 0
- Typecheck exit 0
- Isolated production build exit 0, BUILD_ID `BM9BNiDmU6jZuygUp9DfQ`
- Isolated production-mode browser checks on disposable data covered Series New book, Living World Profile Offices collection display, Weave setup/payoff membership wording, Help wording, character profile, and context export

LWP residuals remain: kind-only records auto-resolve to builtins with empty collections, and the profile panel lists saved collection items without SL2-017 collection editors. Those residuals stay non-blocking for this slice.
