# A3 Slice 3, cross-book backlinks, and WPE-09 acceptance

Date: 2026-12-22.

The author accepted the three A3 Slice 3 persistence decisions, authorized bounded A3 Slice 3 implementation, authorized WPE-09 board orientation and zoom within the existing Weave architecture, and authorized independent review of cross-book backlinks with inclusion of the verified candidate in the next compatible release. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md).

This record publishes that combined candidate only. It does not complete A3, SL2-018, WPE, A2, A4, TPCE, SL2-011, or SL2-019. Chronology export stays withheld because no suitable existing export path owns it. `acquisitionHistory` stays deferred. Production deployment of this release requires separate authorization. This record does not restart production, open the author database, migrate the authoritative database, or certify A-G01 through A-G16.

## Accepted identity

- Worktree: `local/integration-a3-backlinks-wpe`
- Branch: `integration/a3-backlinks-wpe`
- Baseline: `211171e3037fb25cdc8630b6cbe2ed58ed982777`
- Combined fingerprint: `9c7c9d1b4c3dafc96e64f3e69dce6f6f961011cad7ce98684139d572472acab3`
- Application commit: `49f73cd63d6cbf7e9f20c66ef0c5802756e350d3`
- Merge commit: `d3ba0a2f0c8dea86fa7a695da21f38259f7bc9f8`
- Publication commit: `6a86a990191721a9e25870a171fc6347c0d2ead1`
- Isolated BUILD_ID: `1LBST3g1xfAZiXfw52q9B`

## Review

Independent review accepted A3 Slice 3 `e79bd62839d24d8b777978f534f84edaac6a59f366d8423d0e12c9940ccc5ad0`, cross-book manuscript backlinks `eac5053024220bbc9fb812bff8762b6643a7d8e6e5489123fc88c93b3168decc`, and WPE-09 `8cbce64453c05e899ee18f8e0af240cb88f98af45562ee86634ca14ab668517d`. Independent combined review accepted fingerprint `9c7c9d1b4c3dafc96e64f3e69dce6f6f961011cad7ce98684139d572472acab3`. Residual Low notes remain non-blocking: Help run-on for sibling manuscript backlinks, reader knowledge still using this-book matching, CLI dry-run restore not listing unresolved named-book IDs, and sibling incoming coverage inserting a stored `RecordLink` directly.

## Verification

- Targeted tests after combination: 15 files, 137 tests passed, exit 0
- Full suite: 282 files, 1631 tests passed, exit 0
- Typecheck exit 0
- Isolated production build exit 0, BUILD_ID `1LBST3g1xfAZiXfw52q9B`, directory `.next-combined-a3-backlinks-wpe`
- No Prisma schema migration or backup-format bump. Overlay version stays 1.
- Isolated browser checks on disposable invented data at `127.0.0.1:2190`:
  - Plot grid swapped to threads as rows and zoomed to 125%. Threads-as-rows sticky corner computed z-index 8 against chapter header 5.
  - Character knowledge showed later-book and named-book persistence, including unresolved ID `prj_missing_named`.
  - Shared quay incoming links listed the sibling manuscript chapter with owning book Second Combined Book and opened that chapter in the storing book.

## Published inventory

- A3 Slice 3: knowledge items may store `persistMode` and `persistBookProjectIds`. Missing persistence stays this book only. Later-book carry uses narrative book order. Named-book IDs remap on restore; unresolved IDs stay stored, are reported, and are excluded from effective knowledge. Older writers that omit stored persist keys are refused, or the stored keys stay.
- Cross-book backlinks: incoming explicit links list sibling-book manuscript `RecordLink` rows, name the owning book, and open the manuscript in the storing book. Manuscript-link creation stays same-project. Book-scoped world relationships from another book stay hidden.
- WPE-09: plot grid keeps scenes as rows by default. Session-only orientation can swap to threads as rows. Session-only zoom applies to the plot grid and freeform canvas. No new persistence.

## Deployment requirements

Production deployment remains unauthorized. When later authorized: backup first, verify restore, preserve inventories, retain the previous production dist, do not migrate, reset, or reseed the author database, rebuild on the serving checkout, and restart port 2112 only after the author confirms a write pause.
