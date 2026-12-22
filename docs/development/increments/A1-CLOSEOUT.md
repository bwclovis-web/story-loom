# A1 closeout

Date: 2026-12-22.

The author authorized publication of the A1-WP7f completion and A1-WP8 closeout records, and authorized formal A1 closure only when all applicable acceptance gates are satisfied. Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md). Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md).

This record closes A1. It does not certify A-G01 through A-G16, restart production, migrate the authoritative database, or complete A2, A3, A4, TPCE, SL2-011, SL2-018, or SL2-019.

## Applicable A1 gates

- A1-WP1 through A1-WP6 are accepted.
- A1-WP7a through A1-WP7e are accepted.
- Bounded A1-WP7d remainder operations that A1 required are accepted: reviewed removal, simple reference copying, dedicated unshare, reviewed remapping, and identity-preserving ownership transfer.
- A1-WP7f completion is accepted from published and deployed ownership-transfer recovery evidence. The record is [A1-WP7F-COMPLETION-ACCEPTANCE.md](A1-WP7F-COMPLETION-ACCEPTANCE.md).
- A1-WP8 is closed. Portable versions 2 and 3 preserve shipped WP7 lifecycle fields, including ownership-transfer lineage. The record is [A1-WP8-CLOSEOUT.md](A1-WP8-CLOSEOUT.md).
- `WORDLY_SERIES_MEMBERSHIP_READER` and the runtime `seriesName` membership fallback are retired on published `main` `56299efda8594a281129cfffac57e304401cc086` and deployed in BUILD_ID `rxnAbVnZ-J9HAQ-vgXz-q`. Sibling listing uses confirmed Series membership only. A missing Series schema returns no siblings. An incomplete Series schema fails with `SERIES_SCHEMA_REQUIRED` and does not invent membership.

## Residuals that do not block A1 closure

- WP7D-COPY-U1 through WP7D-COPY-U8 remain deferred copy-surface usability work.
- Combined-release Low notes remain non-blocking: chronology Help under-describes incomplete Series schema, leftover chronology fallback UI, revelation Help omitting book order, leftover gated-reader test titles, and a stale `seriesName` schema comment.
- A-G01 through A-G16 remain unverified Milestone A author-readiness gates. A1 package acceptance never certified those gates.

## Deployment

Published `main` `56299efda8594a281129cfffac57e304401cc086` is deployed. Production remains protected. This closeout does not restart port 2112.
