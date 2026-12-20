# Combined WP7d remainder and Character Profile Relationships acceptance

Date: 2026-12-20.

The author accepted the verified combined WP7d reviewed-removal and Character Profile Relationships integration candidate. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md). Design-track status is in [../CURRENT-DESIGN.md](../CURRENT-DESIGN.md).

This record accepts the combined release only. Historical Character Profile Relationships acceptance stays unchanged in [CHARACTER-PROFILE-RELATIONSHIPS-ACCEPTANCE.md](CHARACTER-PROFILE-RELATIONSHIPS-ACCEPTANCE.md). Historical membership-only WP7d acceptance stays unchanged in [A1-WP7D-ACCEPTANCE.md](A1-WP7D-ACCEPTANCE.md). Historical WP7d remainder acceptance stays unchanged in [A1-WP7D-REMAINDER-ACCEPTANCE.md](A1-WP7D-REMAINDER-ACCEPTANCE.md). This record does not complete A1, A1-WP7, A2, SL2-018, SL2-030, or SL2-037. It does not begin UI-07. It does not retire the temporary series membership reader switch. It does not add a schema migration. It does not certify WCAG or A-G01 through A-G16.

## What was accepted

The isolated combined candidate that contains accepted Character Profile Relationships participant correction and accepted bounded A1-WP7d reviewed removal.

- Merge commit `b54231da2754cd577527d11f49eab4671de73c38` keeps parents `7135f39e5e5ea2fd87370d7e03207731b964071d` and `513d7c5e7a5213b3a533a57b477abe64d292e7c2`.
- Accepted character participant behavior stays: Relationship Participants include the originating character, and adding an arc from Relationships starts a `relationship` arc that includes that character once.
- Accepted WP7d reviewed-removal behavior stays: Keep is the default; a board card that cites both a record and an image is one decision; membership-only detach stays a separate confirmation.
- Map-image association removal remains refused. `WorldMap.imageId` is required. The map, pins, and image stay.
- Shared Help, PROGRESS, and governance records keep both packages.

Accepted candidate identity at review:

- Branch: `cursor/a1-wp7d-character-integrate`
- Worktree: `local/a1-wp7d-character-integrate`
- Accepted integration commit: `b54231da2754cd577527d11f49eab4671de73c38`
- Application source trees: `src` `4f193e98f2a3d10b8e009978aefc4e1358cd94d5`, `tests` `f0afb129a065e881e15f58475311395206b6c87d`
- Application source fingerprint: `5db04884644978edd1616bad8f2f34d3f214a18b1c2c709dedd7a382ea9e5dd5`
- Verified isolated BUILD_ID: `a1wJ5nF39W5F6kR31dZ6f`

The accepted commit, clean integration worktree, and unchanged application source were confirmed again before acceptance documentation was added. The acceptance commit includes that confirmed candidate plus these governance records. Application source after the commit must remain equivalent to the verified source trees.

## Review residuals

This acceptance reuses the recorded combined verification. It does not repeat that verification.

- Affected tests: 8 files, 55 tests, exit 0.
- Full regression: 236 files, 1291 tests, exit 0. Disposable test databases only.
- Typecheck: exit 0.
- Isolated production build: exit 0, BUILD_ID `a1wJ5nF39W5F6kR31dZ6f`.
- Isolated browser checks used disposable invented fixtures under `local/a1-wp7d-character-integrate/local/verify/` on `127.0.0.1:2147`.
- Relationship participant workflows, reviewed dependent removal, subsequent membership-only detach, and version 2 restore succeeded on that isolated runtime.

## Known limitations

- Map-image association removal remains refused. Broader WP7d copying, dedicated unsharing, and ownership transfer remain outstanding.
- Combined keyboard verification from the previous combined release remains incomplete.
- The deferred non-integer population save defect stays open.
- An unrelated tracked collision remains between `tests/helpers.ts` and `tests/helpers/`.
- WCAG conformance is not certified.
- A1, A1-WP7, A2, SL2-018, SL2-030, and SL2-037 remain incomplete overall.

## Remaining authorization

The author authorized coordinated integration, publication, and controlled local deployment of this accepted combined release. That authorization does not begin UI-07, does not integrate ongoing character perspective investigations, does not advance the functional increment, does not apply a schema migration, does not retire the series membership reader switch, does not complete A1, and does not begin reference copying.
