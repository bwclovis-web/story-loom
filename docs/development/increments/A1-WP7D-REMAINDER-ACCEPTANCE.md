# A1-WP7d remainder acceptance

Date: 2026-12-20.

The author accepted the corrected bounded A1-WP7d reviewed-removal package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md). Design-track status is in [../CURRENT-DESIGN.md](../CURRENT-DESIGN.md). The authorization record [A1-WP7D-REMAINDER-AUTHORIZATION.md](A1-WP7D-REMAINDER-AUTHORIZATION.md) stays in place. Historical membership-only WP7d acceptance in [A1-WP7D-ACCEPTANCE.md](A1-WP7D-ACCEPTANCE.md) stays unchanged.

This record accepts that bounded reviewed-removal slice only. It does not complete the original broader WP7d scope, A1-WP7, or A1. Copying, dedicated unshare-on-detach, ownership transfer, A1-WP7f, the remainder of A1-WP8, and reader-switch retirement remain unauthorized. It does not begin UI-07. It does not retire the temporary series membership reader switch. It does not add a schema migration. It does not certify A-G01 through A-G16.

## What was accepted

The isolated candidate on `cursor/a1-wp7d-remainder` from baseline `f814d7d842366adc3dab26a007c90a50ec34dc6e`, after the bounded usability and keyboard correction.

- Reviewed removal of selected blocking pins, board cards, and series-scoped place or record relations on the existing leave route.
- Every blocking dependent defaults to Keep. Removal and membership-only detach stay separate reviewed operations.
- Each blocking row names the dependent, the affected book, the container, the dependent type, and the cited reference. Pins, cards, and relationships are not Trash items. The page says the dependent is still present, and separately says whether the cited reference is in the Trash. Internal identifiers stay under Technical details.
- A board card that cites both a record and an image is one Keep or Remove decision. Remove submits every citation row for that card. The server still refuses a partial selection and still deletes the card once.
- Trusted keyboard Tab, arrow, and Space operate the Keep/Remove radios and confirmation checkbox. Earlier Tab and Space failures came from untrusted browser-automation events. RadioGroup and Checkbox were left unchanged.
- Map-image association removal is refused. `WorldMap.imageId` is required, so clearing it would delete the map, its pins, or need a schema change. The map, pins, and image stay.
- Selected removals are validated against the current preview, workspace, and this operation. Invalid, duplicated, or manipulated identifiers write nothing. All selected removals succeed together or none are applied. A workspace backup is written and checked before and after the destructive write.
- Membership, `worldScope`, record IDs, prose, revisions, images, ownership, protection, and canon stay unchanged by removal. After success the preview refreshes and the book is still in the series.

Accepted candidate identity at review:

- Branch: `cursor/a1-wp7d-remainder`
- Worktree: `local/a1-wp7d-remainder`
- HEAD before this acceptance commit: `f814d7d842366adc3dab26a007c90a50ec34dc6e`
- Candidate fingerprint: `5ca7918c1708ee821f9f908f11d1e26f514378769f82ccc9ba2dffe2678cabcf`
- Application source fingerprint: `a1b18fdbc9a848cff4992123dae2661f405b621334755aeee5c246e6c1dc42b9`
- Verified isolated BUILD_ID: `dcEwxSrt1prsF_o5Nv1uX`

The fingerprint was confirmed again before acceptance documentation was added. The acceptance commit includes that confirmed candidate plus these governance records. Application source after the commit must remain equivalent to the verified candidate source.

## Review residuals

This acceptance reuses the recorded corrected-candidate verification. It does not repeat that verification.

- Affected tests: 5 files, 36 tests, exit 0.
- Full regression: 234 files, 1279 tests, exit 0. Disposable test databases only.
- Typecheck: exit 0.
- Isolated production build: exit 0, BUILD_ID `dcEwxSrt1prsF_o5Nv1uX`.
- Isolated browser checks used disposable databases under `local/a1-wp7d-remainder/local/verify/` on `127.0.0.1:2141` and `127.0.0.1:2142`.
- Trusted keyboard mixed removal kept the grouped card and relation, then remaining grouped-card and relation removal applied. Cited records, images, the map, and membership stayed. Version 2 restore of the post-removal workspace succeeded.

## Known limitations

- Map-image association removal remains refused. Broader WP7d copying, dedicated unsharing, and ownership transfer remain outstanding.
- Combined keyboard verification from the previous combined release remains incomplete.
- The deferred non-integer population save defect stays open.
- An unrelated tracked collision remains between `tests/helpers.ts` and `tests/helpers/`.
- WCAG conformance is not certified.
- A1, A1-WP7, A2, SL2-018, and SL2-030 remain incomplete overall.

## Remaining authorization

The author authorized acceptance recording, commit, and coordinated integration of this accepted package with the separately accepted Character Profile Relationships defect release. That authorization does not begin UI-07, does not overwrite the character participant correction, does not advance the functional increment, does not apply a schema migration, does not retire the series membership reader switch, does not push or deploy, and does not modify authoritative manuscript content. Combined integration stops at the coordinated release gate.
