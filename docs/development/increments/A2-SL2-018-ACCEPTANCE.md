# A2 SL2-018 reference picker acceptance

Date: 2026-12-19.

The author accepted the bounded A2 SL2-018 shared reference picker documented in `local/A2-SL2-018-IMPLEMENTATION-REPORT.md`. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). The authorization records [A2-SL2-018-AUTHORIZATION.md](A2-SL2-018-AUTHORIZATION.md) and [A2-SL2-018-PICKER-AUTHORIZATION.md](A2-SL2-018-PICKER-AUTHORIZATION.md) stay in place.

This record completes that bounded picker. It does not complete A1, A2, or SL2-018. It does not authorize A1-WP7e or A1-WP7f, does not retire the temporary membership reader switch, does not certify A-G01 through A-G16, and does not add a schema migration.

The picker returns `Record.id`. Listing and selection use `listAvailableReferences`, `resolveAvailableReference`, and `listSeriesBookProjects`. Choosing a reference on the World hub does not write a link.

## What was accepted

Availability-correct shared reference picker on the World hub.

- World opens **Choose a reference**.
- The dialog searches title, alias, and category, filters by type, previews inside the dialog, and returns `Record.id`.
- Book-local records and series-shared records available to the current book may appear. A book-scoped record from another book stays out.
- A standalone book and a project with no manuscript can open the picker.
- Same-titled records stay distinct by type, category, home book, and id.
- An already chosen id stays visible and cannot be selected again. Preview remains available.
- Escape closes the dialog and returns focus to the opener.

## Review residuals

This acceptance reuses the recorded verification in `local/A2-SL2-018-IMPLEMENTATION-REPORT.md`. It does not repeat that verification.

- Targeted picker tests: 2 files, 7 tests, passed.
- Isolated typecheck exit 0.
- Full regression, final source, run alone: 227 files, 1222 tests, passed.
- Isolated production build `.next-a2-sl2-018`, BUILD_ID `I9L9ME6W-jIx7ZCip0cTX`, exit 0.
- Browser verification used disposable `local/a2-sl2-018/browser.db` on `127.0.0.1:2122`. Screenshots remain in `local/a2-sl2-018/screenshots/`.
- Full `pnpm typecheck` was not the gate, because root `tsconfig.json` includes pre-existing `local/a1-wp4` scripts.
- `tsconfig.json` still shows its pre-existing CRLF-only local difference and is not part of this acceptance.

## Known limitations

- Selection on the World hub is UI state for this host. It does not create `RecordLink`, `RecordRelation`, or `PlaceRelation`.
- The World hub host does not pass `sourceRecordId`. **This record** is implemented in the dialog and covered by the unit test.
- Preview is text resolved at read time. It does not show a record image.
- `resolveAvailableImage` is unused because this picker shows a text preview.
- Persistent links, backlinks, broader reference-type connectivity, character identity, and participant-aware relationship arcs remain outstanding.
- Two authorization records name different file layouts. The accepted implementation follows `A2-SL2-018-AUTHORIZATION.md` and `src/components/world/referencePicker/`.
- A1 remains incomplete. A-G01 through A-G16 remain unverified.

## Release authorization

None. No push. Acceptance may replace the process on port 2112 with the verified picker build. That replacement reads `prisma/dev.db` and does not create a link, migrate the database, or change author content.
