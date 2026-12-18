# Current increment

Architecture v1.0 / backlog v3.1. A0 is complete and accepted on 2026-12-17. A1 is not complete. The v3.1 amendment (2026-12-05) stays a documentation-only prioritization. It does not authorize the rest of A1, further schema changes, or an authoritative data migration.

A1-WP1, additive Series identity, was implemented, verified, and accepted by the author on 2026-12-17. The authorization is [increments/A1-WP1-AUTHORIZATION.md](increments/A1-WP1-AUTHORIZATION.md). Acceptance evidence is in [ACCEPTANCE-REGISTER.md](ACCEPTANCE-REGISTER.md). That acceptance does not authorize A1-WP2 through A1-WP8, does not migrate the authoritative database, and does not certify A-G01 through A-G16.

A1-WP2, the read-only legacy series mapping preview, was implemented, reviewed, and accepted by the author on 2026-12-17. The acceptance record is [increments/A1-WP2-ACCEPTANCE.md](increments/A1-WP2-ACCEPTANCE.md). Evidence is in [ACCEPTANCE-REGISTER.md](ACCEPTANCE-REGISTER.md). That acceptance does not authorize A1-WP3 through A1-WP8, does not activate Series membership, does not migrate the authoritative database, and does not certify A-G01 through A-G16.

A1-WP8a, the early portable Series recovery slice, was implemented, reviewed, and accepted by the author on 2026-12-17. The acceptance record is [increments/A1-WP8A-ACCEPTANCE.md](increments/A1-WP8A-ACCEPTANCE.md). Evidence is in [ACCEPTANCE-REGISTER.md](ACCEPTANCE-REGISTER.md). That acceptance does not complete A1-WP8 or A1, does not authorize A1-WP3, does not activate Series membership, does not migrate the authoritative database, and does not certify A-G01 through A-G16.

A1-WP3, reviewed transactional membership activation, was implemented, verified, and accepted by the author on 2026-12-17. The acceptance record is [increments/A1-WP3-ACCEPTANCE.md](increments/A1-WP3-ACCEPTANCE.md). Evidence is in [ACCEPTANCE-REGISTER.md](ACCEPTANCE-REGISTER.md). That acceptance does not complete A1, does not authorize A1-WP4, does not migrate the authoritative database, does not activate membership on that database, and does not certify A-G01 through A-G16.

A1-WP4 Phase A, the temporary gated Series membership reader, was implemented, verified, and accepted by the author on 2026-12-18. The acceptance record is [increments/A1-WP4-PHASE-A-ACCEPTANCE.md](increments/A1-WP4-PHASE-A-ACCEPTANCE.md). Evidence is in [ACCEPTANCE-REGISTER.md](ACCEPTANCE-REGISTER.md). That acceptance did not by itself complete A1-WP4 or A1.

The A1-WP4 version 2 portable backup consistency correction was implemented, verified, and accepted by the author on 2026-12-18. The acceptance record is [increments/A1-WP4-BACKUP-CONSISTENCY-ACCEPTANCE.md](increments/A1-WP4-BACKUP-CONSISTENCY-ACCEPTANCE.md). Evidence is in [ACCEPTANCE-REGISTER.md](ACCEPTANCE-REGISTER.md). That acceptance did not by itself complete A1-WP4 or A1.

A1-WP4, including Phase A, the portable backup consistency correction, and cutover Checkpoints A through K, was implemented, verified, and accepted by the author on 2026-12-18. The acceptance record is [increments/A1-WP4-ACCEPTANCE.md](increments/A1-WP4-ACCEPTANCE.md). Evidence is in [ACCEPTANCE-REGISTER.md](ACCEPTANCE-REGISTER.md). The authoritative database has the Series schema, confirmed membership, and `WORDLY_SERIES_MEMBERSHIP_READER=on`. That acceptance does not complete A1, does not retire the temporary reader switch, does not authorize A1-WP5 or A1-WP6, and does not certify A-G01 through A-G16.

A bounded Series workspace design specification for A1-WP5 and A1-WP6 was approved on 2026-12-18. The record is `local/D1-SERIES-WORKSPACE-APPROVAL.md`. That approval remains the design basis for those packages. Narravell shell decisions stay unchanged.

A1-WP5, atomic series book ordering, was implemented, verified, and accepted by the author on 2026-12-18. The acceptance record is [increments/A1-WP5-ACCEPTANCE.md](increments/A1-WP5-ACCEPTANCE.md). Evidence is in [ACCEPTANCE-REGISTER.md](ACCEPTANCE-REGISTER.md). The minimum host is `/workspaces/[workspaceId]/series/[seriesId]`. Move earlier and Move later exchange two valid positions in one transaction. That acceptance does not complete A1, does not authorize A1-WP6, does not retire the temporary reader switch, does not migrate the authoritative database, and does not certify A-G01 through A-G16.

A1-WP6, the Series workspace, library integration, and book navigation, was implemented, verified, and accepted by the author on 2026-12-18. The acceptance record is [increments/A1-WP6-ACCEPTANCE.md](increments/A1-WP6-ACCEPTANCE.md). Evidence is in [ACCEPTANCE-REGISTER.md](ACCEPTANCE-REGISTER.md). The library lists confirmed live series, including a live series with no books, and the existing overview links each member to Write, Weave, World, and Assistant. That acceptance does not complete A1, does not authorize A1-WP7, does not retire the temporary reader switch, does not migrate the authoritative database, and does not certify A-G01 through A-G16.

Portable Series backup and restoration carry `Series` and `SeriesMembership` in format version 2. Format version 1 remains readable and does not create membership. Confirmation on a database without the Series tables is refused and does not migrate it.

A0 acceptance remains the verified baseline in [increments/A0.md](increments/A0.md) and the acceptance register. A-G01 through A-G16 remain unverified.

A0.5 controlled baseline closure was authorized and completed on 2026-12-17. Its scope was the three deterministic test expectations from A0.4, createTestDb hook reliability, documentation of portable exclusions, and the Zero-draft chapter expectation of 39. It excluded authoritative database writes, migrations, manuscript or worldbuilding edits, backup-scope expansion, provider calls, commits, and A1.

Read increments/A0.md and ACCEPTANCE-REGISTER.md. Record new authorization only on explicit author instruction. Do not self-authorize A1 or treat command invocation alone as permission.
