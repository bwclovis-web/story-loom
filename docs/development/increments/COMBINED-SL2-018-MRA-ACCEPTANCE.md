# SL2-018 remainder and Write sensory panel acceptance

Date: 2026-12-22.

The author accepted SL2-018 remainder candidate `ea70291389c3e508102fc5574fe3e0f6d6d677470f4eb61d3d4f8ea1c96c7180`, authorized integration with the independently reviewed Write sensory panel candidate `b950b24b432560acbccaff16501f7bbe5ef683f40e9ba740a0eddf2afd0750f7`, one combined verification cycle, and GitHub publication once the remaining gates passed. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md).

This record accepts that combined candidate only. It does not complete A1, A2, SL2-018, MRA, A3, A4, TPCE, SL2-011, or SL2-019. Timeline interactive work stays returned pending the manuscript-order decision. A4-S5 stays out of this release. Chronology export, TPCE-S4, and A4-S6 stay withheld. Production deployment requires separate authorization. This record does not restart production, open the author database, migrate the authoritative database, or certify A-G01 through A-G16.

## Accepted identity

- Worktree: `local/integration-mra-write-panel`
- Branch: `integration/mra-write-panel`
- Baseline: `ec0b5d1ef1a690e122372f03e198c01e9293d8d2`
- Accepted SL2-018 remainder fingerprint: `ea70291389c3e508102fc5574fe3e0f6d6d677470f4eb61d3d4f8ea1c96c7180`
- Reviewed Write sensory panel fingerprint: `b950b24b432560acbccaff16501f7bbe5ef683f40e9ba740a0eddf2afd0750f7`
- Combined fingerprint after Help and label reconciliation: `9e286f202ad509473bd066244bd9c9868d7494494edd42093ef6ca9ab7240472`
- Application commit: `e6787c9273553372d8331560c64ab925506bfce6`
- Merge commit on `main`: `7ece84b4aff9a7aa23986be0094d03bc042ccea4`
- Publication commit: `eb98bd10be07a9d90af603bbe52870e11982144a`
- Isolated BUILD_ID: `4wvRzUmwWbZnk2QKRodvk`

## Review

Independent re-review accepted both source candidates. Combined verification found one Help and label mismatch: the home record page does not render the At a glance strip, while a series-shared sibling page does. Help and labels now describe At a glance listing of stored `Linked` rows for series-shared sibling pages. The inspector Relationships tab lists those rows on the home record page.

## Verification

- Targeted tests after combination: 6 files, 49 tests passed, exit 0
- Full suite on the reconciled fingerprint: 277 files, 1610 tests passed, exit 0
- Typecheck exit 0
- Isolated production build exit 0, BUILD_ID `4wvRzUmwWbZnk2QKRodvk`, directory `.next-combined-sl2-018-mra-verify`
- No Prisma schema, migration, or backup-format change
- Isolated browser checks on disposable `C:/Users/bwclo/AppData/Local/Temp/wordly-combined-sl2-018-mra/combined.db` at `127.0.0.1:2163`:
  - Chapter Write page kept the Sensory analysis panel closed by default.
  - Opening an occurrence used the saved-revision query pins when nested scenes made the composed editor longer than the saved chapter body.
  - Inserting a research-note title marked sensory results stale and disabled jumps. The insertion did not create an explicit link.
  - A research note listed a stored `Linked` association. A nested scene note refused a simple explicit link with the nested-record reason.
  - Help described the closed-by-default sensory panel, Insert reference title, and series-shared At a glance listing.

## Published inventory

Published to `main` at merge `7ece84b4aff9a7aa23986be0094d03bc042ccea4`:

- Remaining SL2-018 simple world links among available standalone references other than glossary terms, distinct nested-record and glossary refusals, inspector listing of stored `Linked` rows, and Insert reference title.
- Closed-by-default read-only Write sensory panel that reuses the existing sensory engine.

## Deployment requirements

Production deployment requires separate authorization.

- Do not restart port 2112 until that authorization
- Do not open, migrate, reset, or reseed the author database
- No schema or backup-format change in this release
- Keep the previous production BUILD_ID until a later authorized deploy retains it
