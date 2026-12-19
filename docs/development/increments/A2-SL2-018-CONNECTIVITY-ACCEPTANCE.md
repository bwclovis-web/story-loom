# A2 SL2-018 connectivity acceptance

Date: 2026-12-19.

The author accepted the bounded A2 SL2-018 persistent cross-record connectivity slice as implemented and verified. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). The authorization record [A2-SL2-018-CONNECTIVITY-AUTHORIZATION.md](A2-SL2-018-CONNECTIVITY-AUTHORIZATION.md) stays in place. The accepted picker remains [A2-SL2-018-ACCEPTANCE.md](A2-SL2-018-ACCEPTANCE.md) at `de3cba76365062c7f42a2223616041562c389d7c`.

This record completes that bounded connectivity slice. It does not complete A1, A2, or SL2-018. It does not authorize A1-WP7e or A1-WP7f, does not retire the temporary membership reader switch, does not certify A-G01 through A-G16, and does not add a schema migration.

## What was accepted

Persistent explicit links among currently eligible records, using the accepted shared picker and the existing relationship stores.

- Record pages create, list, navigate, and remove explicit links. The picker returns `Record.id`.
- Manuscript chapters and scenes store links in `RecordLink`. A simple link between currently eligible character, organization, and place records stores a `RecordRelation` labelled `Linked`. Place-to-place typed edges stay in `PlaceRelation`.
- Outgoing and incoming explicit links stay separate from computed mentions.
- Availability continues through `listAvailableReferences`, `resolveAvailableReference`, and `listSeriesBookProjects`.
- Series-shared records stay readable and read-only in a sibling book. Manuscript links stay in the current book.
- Standalone books and books with no manuscript can use eligible links.
- The shared picker is portaled to the document body, keeps Cancel and the other actions visible at desktop, short desktop, and narrow sizes, and returns focus to the opener.
- Manuscript **Choose a reference** stays reachable above the write footer after scrolling.

Accepted candidate identity at review:

- Branch: `cursor/a2-connectivity-integration-276d`
- Worktree: `local/a2-sl2-018-connectivity-correction/integrate`
- Tracked fingerprint: `8a9f01dd1ddcd37651f7c25d5637bab816da344c8546c661f8b99d0cce537aec`
- Full-tree fingerprint: `07a6616a16072f867837ee1fef200b433b6fd16932bf7502234a72eb08aa15be`
- Verified production build: `VOdOVgbyxGS1LpW3AQwZ9`

## Review residuals

This acceptance reuses the recorded isolated verification. It does not repeat that verification.

- Targeted Help, picker, and connectivity tests: 5 files, 23 tests, passed.
- Typecheck exit 0.
- Full regression reused from the pre-correction functional tree: 230 files, 1237 tests, passed.
- Isolated production build exit 0, BUILD_ID `VOdOVgbyxGS1LpW3AQwZ9`.
- Browser verification used disposable `local/a2-sl2-018-connectivity-correction/verify/final-runtime.db` on `127.0.0.1:2124`.
- The independently accepted source-completeness repair restores the two Weave build pages. Those pages are part of the accepted candidate tree.

## Known limitations

- Broader reference-type connectivity remains deferred, including research notes, glossary entries, magic systems, and other records outside the current endpoints.
- Cross-book backlink visibility remains deferred.
- Cross-project manuscript linking remains deferred.
- Inline manuscript insertion remains deferred.
- Remaining SL2-018 work, including advanced embedded views, remains deferred.
- SL2-037 participant-aware relationship arcs remain deferred.
- A-G11 remains unverified.
- Outstanding A1 work remains outstanding, including A1-WP7e, A1-WP7f, the remainder of A1-WP8, and A1 closure.
- ADR-119 names WCAG 2.2 AA as a target. This acceptance does not certify that conformance.

## Release authorization

None. No push. No deploy. No authoritative database migration.
