# UI-06 acceptance

Date: 2026-12-19.

The author accepted the bounded UI-06 reference workspace package after the reconciled production-build smoke check passed. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Design-track status is in [../CURRENT-DESIGN.md](../CURRENT-DESIGN.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md).

This record accepts UI-06 only. It does not begin UI-07, UI-08, or UI-09. It does not complete A1, A2, or SL2-018. It does not certify WCAG or A-G01 through A-G16. It does not authorize production deployment, an authoritative database write, or a `main` update.

The accepted functional baseline is `d6170eb168865492e2cf188f1d3bdee4301bf7c1`. The reconciled candidate fingerprint before acceptance recording was `e799fb37227527a7e75c6f4ffa5bdd230d020a9646f170e05a7d6c1487246f6f`. The verified isolated BUILD_ID is `lpMy_SuqQLJJn0hn26SQi`.

## What was accepted

Bounded reference workspace presentation on the accepted WP7e baseline.

- World hub collection cards with the existing secondary table.
- Tabbed character-development and Living World Profile workspaces on their separate schemas.
- Markdown section navigator.
- Optional read-only Document and profile combined workspace, with tab fallback when two usable panes cannot fit.
- Sibling shared-record strip uses the existing `Edit in {book}` wording and still opens the owning book.
- Explicit `Edit here (cross-book)` remains the accepted cross-book editing path.
- Accepted reference picker and connectivity stay in place.
- UI-05 appearance preferences stay in place.
- Help describes the accepted collection, sibling, Upgrade, and mapping behavior.

WP7e membership, mapping, assignment, and template behavior remain as accepted on `d6170eb`. Historical WP7e acceptance wording is unchanged.

## Review residuals

This acceptance reused the recorded isolated verification and did not repeat the full suite.

- Full regression reused: 232 files, 1257 tests, exit 0.
- Typecheck reused: exit 0.
- Isolated production build reused: BUILD_ID `lpMy_SuqQLJJn0hn26SQi`.
- Final smoke check: 40/40 passed on `127.0.0.1:2136` with disposable `local/ui-06-integration.db`.
- Port 2112 stayed closed. `prisma/dev.db` was not opened.

## Known limitations

- The live Living World Profile save path still accepts a non-integer population amount. That defect is pre-existing, deferred, and needs separate functional authorization.
- Combined workspace uses the tab fallback when two usable panes cannot fit.
- Font files for Inter, Literata, Source Serif 4, and family heading faces are not bundled.
- WCAG conformance is not certified.
- SL2-030-A is not part of this acceptance.

## Release authorization

The accepted candidate may be committed and published on a dedicated UI-06 transfer branch for local integration. Do not advance or push `main`. No migration. No deployment. UI-07, UI-08, and UI-09 remain unauthorized.
