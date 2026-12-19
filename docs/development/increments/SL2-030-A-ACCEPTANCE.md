# SL2-030-A acceptance

Date: 2026-12-19.

The author accepted the bounded SL2-030-A manuscript-independent project creation package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). The authorization record [SL2-030-A-AUTHORIZATION.md](SL2-030-A-AUTHORIZATION.md) stays in place.

This record completes bounded SL2-030-A. It does not complete SL2-030 or A1. It does not authorize UI-06 implementation, remaining SL2-018 work, SL2-037, or A1-WP7f. It does not certify A-G01 through A-G16 and does not add a schema migration.

## What was accepted

Library create offers three request-time starting workflows.

- Build a world writes only the Project row and opens World.
- Plan a story writes only the Project row and opens Weave.
- Write a manuscript keeps the existing templates and opens Write.
- An omitted start still defaults to the manuscript workflow.
- World-first and planning-first create no manuscript content and no unintended starter records.
- Later chapter creation and chapter import keep earlier world and planning identifiers.
- The create dialog uses author-facing start descriptions, compact template columns where width permits, and a separately scrolling body so Create and Cancel stay visible.
- Escape closes the dialog and returns focus to New project. A second submit is ignored while create is in progress.

Accepted candidate identity at review:

- Branch: `cursor/sl2-030-a`
- Worktree: `local/sl2-030-a`
- Accepted implementation baseline: `d6170eb168865492e2cf188f1d3bdee4301bf7c1`
- Accepted candidate fingerprint: `eb49abf0bdebe19547ec7739de188d13803253c85f38d4b265ae8dabae5b069d`
- Verified isolated BUILD_ID: `QHzzmDXVZK8802upYd7ug`

The fingerprint was confirmed again before acceptance documentation was added. The acceptance commit includes that confirmed candidate plus these governance records.

## Review residuals

This acceptance reuses the recorded isolated verification. It does not repeat that verification.

Final targeted verification after the presentation refinements:

- Targeted tests: 3 files, 16 tests, passed (`project-starts`, `project-templates`, `help`).
- Typecheck exit 0.
- Isolated browser verification used disposable `local/sl2-030-a/local/sl2-030-a-verify/runtime.db` on `127.0.0.1:2129`.
- World-first and planning-first projects remained empty of manuscript and starter records. Manuscript-first projects kept the template chapter. Later chapter creation and import preserved earlier identifiers.

Reused build evidence:

- Isolated production build BUILD_ID `QHzzmDXVZK8802upYd7ug`. Source did not change between that build and the accepted fingerprint.

Earlier regression evidence:

- No SL2-030-A full suite was run. The accepted WP7e full regression of 231 files and 1243 tests belongs to baseline `d6170eb` and does not include this package.

## Known limitations

- WCAG 2.2 AA is not certified. ADR-119 names that conformance as a target.
- Template radios follow native radio Tab behavior: Tab lands on the selected template, and the other templates are reached with arrow keys.
- The rest of SL2-030 remains outstanding.
- A1 remains incomplete.
- Help, labels, styling, and `PROGRESS.md` remain shared with the independent UI-06 design workstream. The UI-06 candidate stays on `design/ui-06-baseline` at `ff648fabdbe72e81a1a09da87eb78afce122288f` and was not merged. The designated later shared-file merge owner is the author.
- A-G01 through A-G16 remain unverified.

## Release authorization

None. No push. No deploy. No authoritative database migration.
