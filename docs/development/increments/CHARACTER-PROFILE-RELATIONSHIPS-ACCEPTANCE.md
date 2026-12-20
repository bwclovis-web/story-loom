# Character Profile Relationships participant acceptance

Date: 2026-12-20.

The author accepted the bounded Character Profile Relationships defect correction. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md). Design-track status is in [../CURRENT-DESIGN.md](../CURRENT-DESIGN.md).

This record accepts that bounded defect correction only. It does not complete A1, A2, SL2-018, or SL2-037. It does not begin UI-07. It does not retire the temporary series membership reader switch. It does not add a schema migration. It does not certify A-G01 through A-G16.

## What was accepted

The isolated candidate on `cursor/character-participant-defect` from baseline `f814d7d842366adc3dab26a007c90a50ec34dc6e`.

- Relationship Participants list the originating character with the other eligible same-book and series-shared characters.
- Adding an arc from Relationships starts a `relationship` arc that includes that character once.
- Adding an arc from Character development keeps the existing `positive_change` template and empty participants.
- Duplicate participant identifiers are collapsed. Saved arcs keep their stored participants and templates until the author saves.
- Variant foundations still cannot reference the same character. Binary RecordRelation self-links remain prohibited.
- Ownership, availability, protection, canon, and series-sharing rules stay unchanged.

Accepted candidate identity at review:

- Branch: `cursor/character-participant-defect`
- Worktree: `local/character-participant-defect`
- HEAD before this acceptance commit: `f814d7d842366adc3dab26a007c90a50ec34dc6e`
- Candidate fingerprint: `316b79f51a5a106fc0f8067ecb4cb1a76179ee2cdef1882398697d7bfe0d2832`
- Verified isolated BUILD_ID: `V4BBh6gBNmePPYcYeWgm3`

The fingerprint was confirmed again before acceptance documentation was added. The acceptance commit includes that confirmed candidate plus these governance records. Application source after the commit must remain equivalent to the verified candidate source.

## Review residuals

This acceptance reuses the recorded isolated verification. It does not repeat that verification.

- Affected tests: 7 files, 60 tests, exit 0.
- Full regression: 235 files, 1276 tests, exit 0. Disposable test databases only.
- Typecheck: exit 0.
- Isolated production build: exit 0, BUILD_ID `V4BBh6gBNmePPYcYeWgm3`.
- Isolated browser checks used disposable `local/character-participant-defect-verify/runtime.db` on `127.0.0.1:2146`.

## Known limitations

- SL2-037 participant-aware relationship arcs remain deferred.
- Combined keyboard verification from the previous combined release remains incomplete.
- The deferred non-integer population save defect stays open.
- An unrelated tracked collision remains between `tests/helpers.ts` and `tests/helpers/`.
- WCAG conformance is not certified.
- A1, A2, SL2-018, and SL2-030 remain incomplete overall.

## Remaining authorization

The author authorized acceptance recording, commit, local main integration, publication, and controlled local deployment of this accepted defect correction. That authorization does not begin UI-07, does not integrate unaccepted WP7d remainder changes, does not advance the functional increment, does not apply a schema migration, does not retire the series membership reader switch, and does not modify authoritative manuscript content.
