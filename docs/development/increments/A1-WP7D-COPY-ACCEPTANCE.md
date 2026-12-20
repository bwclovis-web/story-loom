# A1-WP7d simple reference-copying acceptance

Date: 2026-12-20.

The author accepted the bounded A1-WP7d simple reference-copying package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md). Design-track status is in [../CURRENT-DESIGN.md](../CURRENT-DESIGN.md). The authorization record [A1-WP7D-COPY-AUTHORIZATION.md](A1-WP7D-COPY-AUTHORIZATION.md) stays in place. Historical membership-only WP7d acceptance in [A1-WP7D-ACCEPTANCE.md](A1-WP7D-ACCEPTANCE.md) stays unchanged. Historical WP7d remainder acceptance in [A1-WP7D-REMAINDER-ACCEPTANCE.md](A1-WP7D-REMAINDER-ACCEPTANCE.md) stays unchanged.

This record accepts that bounded simple-copying slice only. It does not complete the original broader WP7d scope, A1-WP7, or A1. Dependency remapping, dedicated unshare-on-detach, ownership transfer, A1-WP7f, the remainder of A1-WP8, and reader-switch retirement remain unauthorized. It does not begin UI-07. It does not implement WP7D-COPY-U1 through WP7D-COPY-U9. It does not retire the temporary series membership reader switch. It does not add a schema migration. It does not certify A-G01 through A-G16.

## What was accepted

The isolated candidate on `cursor/a1-wp7d-copy` from baseline `85746c02e3e1f051a0cead26cd22e17b4810ba80`.

- World → Copy references lets the author select eligible World references and destination books, review a preview, and confirm.
- Each copy receives a new record identity and initial revision. The source record, source revisions, ownership, canon, protection, and scope stay.
- Copies start as drafts, stay destination-local, and record source identity, source revision, and original canon status as `reference_copy` provenance.
- Unresolved structured dependencies, alias collisions, repeated live copies, and trashed previous copies refuse the write. Title collisions require a reviewed rename.
- `listAvailableReferences` and `resolveAvailableReference` remain the availability resolvers.
- Restore validation still rejects unknown source kinds. Format versions 1 and 2 both carry `reference_copy` source rows. A portable backup that contains `reference_copy` needs an application that accepts that kind. Sync bundles do not carry source kinds.

Accepted candidate identity at review:

- Branch: `cursor/a1-wp7d-copy`
- Worktree: `local/a1-wp7d-copy`
- HEAD before this acceptance commit: `85746c02e3e1f051a0cead26cd22e17b4810ba80`
- Accepted application candidate fingerprint: `c5706177f17234008f1b0573f0ad4f1cefff38826e51691620751b94b97b2a77`
- Documentation-updated working-tree fingerprint before this acceptance recording: `943fd337c15fa107dbb8517b766855050ce055904a025d11903a45230e9ac138`
- Application and test fingerprint: `a21400d67affe4c0b6727644e5fcfc504b8886824a83e77a0bca8a213c9545d8`
- Verified isolated BUILD_ID: `LcnVDMIxRhmAR58BOtssE`

The application candidate fingerprint and application/test fingerprint were confirmed again before acceptance documentation was added. The later documentation-only Master Backlog recording of WP7D-COPY-U1 through WP7D-COPY-U9 did not change application or test files. The acceptance commit includes that confirmed candidate plus these governance records. Application source after the commit must remain equivalent to the verified candidate source.

## Review residuals

This acceptance reuses the recorded final-verification evidence. It does not repeat that verification.

- Affected tests: 3 files, 20 tests, exit 0.
- Full regression: 238 files, 1306 tests, exit 0, `--maxWorkers 2`. Disposable test databases only.
- Typecheck: exit 0.
- Isolated production build: exit 0, BUILD_ID `LcnVDMIxRhmAR58BOtssE`.
- Isolated browser checks used disposable invented fixtures under `local/a1-wp7d-copy/local/verify/`.
- Final verification covered multi-reference and multi-destination apply, refuse-with-no-writes, later image-copy rollback, Trash restore refusal, permanent delete then later copy, version 1 portable restore of `reference_copy`, older SOURCE_KINDS rejection, version 2 schema parse, SQLite snapshot retention, and sync-bundle exclusion of provenance.

## Known limitations

- WP7D-COPY-U1 through WP7D-COPY-U9 remain deferred usability requirements. They are not part of this release.
- Dedicated unshare-on-detach, ownership transfer, and dependency remapping remain outstanding.
- An older application that rejects unknown `SOURCE_KINDS` cannot restore a portable backup that contains `reference_copy`. After copies exist, rollback to that older application needs the pre-copy SQLite snapshot. Do not restore a post-copy portable backup into the older application.
- Combined keyboard verification from the previous combined release remains incomplete.
- The deferred non-integer population save defect stays open.
- An unrelated tracked collision remains between `tests/helpers.ts` and `tests/helpers/`.
- WCAG conformance is not certified.
- A1, A1-WP7, A2, SL2-018, SL2-030, and SL2-037 remain incomplete overall.

## Remaining authorization

The author authorized acceptance recording, coordinated integration, publication, and controlled local deployment of this accepted package. That authorization does not begin UI-07, does not implement the deferred copy-usability requirements, does not advance the functional increment, does not apply a schema migration, does not retire the series membership reader switch, and does not complete A1. CHAR-CTX documentation integration was a separate documentation step after successful deployment and is recorded in [../CHAR-CTX-BACKLOG-LINEAGE.md](../CHAR-CTX-BACKLOG-LINEAGE.md).

The write pause was confirmed and the accepted package was published and deployed on 2026-12-20. Published commit `a2d823f1e542f65de00775aeee53768d828b42cf`. Production dist `.next-wp7d-copy-release-deploy`, BUILD_ID `MIgrTwEiMbZ_w7d3V_L3f`. Fresh backup `backups/2026-12-20T16-44-56-618Z-a1-wp7d-copy-release`. Rollback predecessor: commit `85746c02e3e1f051a0cead26cd22e17b4810ba80`, dist `.next-wp7d-character-release-deploy`, BUILD_ID `3pe-Gf_VG3RdAEh1t8_R8`. After copies exist, that older application needs the pre-copy SQLite snapshot. This release does not complete A1 or advance the functional increment.
