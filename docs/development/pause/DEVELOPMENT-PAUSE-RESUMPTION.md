# Story Loom development pause and resumption

Date: 2026-12-22
Author instruction: t345u
Checkpoint: one-month development pause. No new feature workstreams. No publication or production deployment. Narravell visual redesign remains frozen.

This document is the pause record. It does not accept unaccepted candidates or specifications, does not advance the increment, and does not authorize implementation, schema change, migration, publication, or deployment.

## 1. What is deployed

- Published `main`: `a210f9fff1f0261258022340a66da07cfa49a7dc` (`docs(governance): record A3 Slice 3, backlinks, and WPE-09 publication commit`).
- Application publication in that line: application commit `49f73cd63d6cbf7e9f20c66ef0c5802756e350d3`, merge `d3ba0a2f0c8dea86fa7a695da21f38259f7bc9f8`, publication commit `6a86a990191721a9e25870a171fc6347c0d2ead1`. Combined fingerprint `9c7c9d1b4c3dafc96e64f3e69dce6f6f961011cad7ce98684139d572472acab3`. Features: A3 Slice 3 knowledge persistence, cross-book manuscript backlinks, WPE-09 Weave board orientation and zoom.
- Live production: `http://127.0.0.1:2112`, PID 32140, HTTP 200. Isolated checkout `local/deploy-a210f9f`. Dist `.next-combined-a210f9f-release-deploy`. BUILD_ID `BTLnQDC_skEVjoUQVZKsC`. `/_next/static/BTLnQDC_skEVjoUQVZKsC/_buildManifest.js` returns 200. Production uses the author database `C:\repos\WordlyEditor\prisma\dev.db`.
- Rollback location: previous production checkout `local/deploy-56299ef`, published `main` `56299efda8594a281129cfffac57e304401cc086`. Primary dist `.next-combined-56299ef-release-deploy` still contains BUILD_ID `rxnAbVnZ-J9HAQ-vgXz-q`. The isolated `local/deploy-56299ef` dist currently contains BUILD_ID `_3olhTfT6wddpOw5vheFd`; treat the primary dist `rxnAbVnZ-J9HAQ-vgXz-q` as the recorded previous live identity. Older rollback dists remain, including `.next-combined-ec0b5d1-release-deploy` BUILD_ID `ttnvLMBhlq3drZqEceqii`.
- Deploy backup: `backups/2026-12-22T19-15-19-640Z-combined-a210f9f-release/` contains `dev.db`, portable workspace backups, inventory snapshot, and restore-check database. Inventory before, after, and after smoke all report 2 workspaces and 52 migrations. Author database size 311894016 bytes, mtime 2026-12-22 14:19. No reset, reseed, or migration ran during this pause.

A0 is complete and accepted on 2026-12-17. A1 is closed on 2026-12-22. A-G01 through A-G16 remain unverified. WP7D-COPY-U1 through WP7D-COPY-U8 remain deferred.

## 2. What is accepted but unpublished

- WPE-11 read-only Outline, accepted by t344u within the authorized read-only scope. Worktree `local/impl-wpe-11`, branch `impl/wpe-11`, HEAD `a210f9f`, uncommitted. Diff SHA-256 `3fa4bce55054b5a2d4156e5db450b51caabe94aadd91dae520688702c9c127be`. New files: `src/weave/outlineView.ts` `8400b051…`, `WeaveOutlineView.tsx` `eb960394…`, unit test `e4e7bd71…`, acceptance test `4b90c008…`.
- Accepted WPE-11 decisions: repeated presentation of the same beat identity across groupings; session-only Outline via `?surface=outline`; no schema change, additional planning store, or implementation expansion. Deferred: chapter-linked beats appearing under Unplaced when a chapter has scenes; keyboard Enter/Space on disclosure buttons, to be verified during combined browser verification.
- WPE-11 evidence reused, not repeated: targeted tests 4 files / 24 passed against isolated `local/impl-wpe-11/local/verify/wpe-11-lead.db`; isolated browser on 2188 confirmed Outline render, Structures collapse, beat navigation, chapter record open, Story grid still rendered, beat count stayed 1. Isolated fixture DB `local/impl-wpe-11/local/verify/wpe-11.db` remains.
- Developer worktree preflight fingerprint `4c4a57bd8f0e3275699f4d8d3654322fb9be84cefed441cc78264acb796e9ce1` remains accepted as developer infrastructure and unpublished.

MRA-07 is not accepted.

## 3. What remains unaccepted

- MRA-07 candidate: worktree `local/impl-mra-07`, branch `impl/mra-07`, HEAD `a210f9f`, 11 dirty files, uncommitted. Diff SHA-256 `0110f1c8b169744a1838a6e56de52b60f126c3f81145c5a9fdf43998916637ee`. Source and targeted tests were lead-reviewed: `tests/unit/styleCheck.test.ts`, `tests/unit/sensoryAnalysis.test.ts`, `tests/unit/manuscriptAnalysis.test.ts`, `tests/acceptance/style-check.test.ts`, `tests/unit/help.test.ts`; 5 files, 38 passed, isolated `local/impl-mra-07/local/verify/mra-07-style.db`. Browser verification did not complete. Isolation proof for a new disposable DB succeeded; the DB was not created. Open MRA-07 decisions: heuristic list boundedness; in-editor panel live-text versus saved-revision pin; whether remaining unpinned `styleStart`/`styleEnd` links, including editorial vocabulary, should also become revision-pinned.
- Four returned specifications, all unaccepted, worktrees clean at `a210f9f`:
  - Chronology export: `local/spec-chronology-export/local/CHRONOLOGY-EXPORT-SPECIFICATION.md` SHA-256 `662198e5e17d4e3f2c2727a12fece7a095d7f173cde6f58fcf76b639897f1498`. Story timeline is the accepted proposed owner. Decisions 1–13 open. Implementation unauthorized.
  - Unified review centre: `local/spec-mra-review-centre/local/MRA-REVIEW-CENTRE-SPECIFICATION.md` SHA-256 `df41ffcc25d19dce643ed96162256142bbd9b567d2b3b3d71167b10aaec2daa6`. Decisions D1–D12 open. D5 is partly changed if MRA-07 later lands, because manuscript-wide style links would then pin revision and body.
  - SL2-037: `local/spec-sl2-037/local/SL2-037-SPECIFICATION.md` SHA-256 `e2ef94a99a39380fee347d1fba407c766c904bd4616eb4b88e840edcb5236630`. Decisions 1–15 open. `PROJECT_RULES.md` still names `RecordRelation` as the canonical relationship graph.
  - TPCE-S4: `local/spec-tpce-s4/local/TPCE-S4-SPECIFICATION.md` SHA-256 `d195fbf74ece6f4ea49e6f025b0eda0fd4e824dcec3131194e0be12d8d8fa352`. Decisions 1–24 open. Schema and implementation unauthorized.
- Combined WPE-11 and MRA-07 release is not prepared. MRA-07 has not passed browser review or author acceptance.

## 4. What needs verification

- MRA-07 isolated browser verification on a free port, using invented fixture data only: Write style page, new filler/vague/qualifier/redundancy kinds, advisory copy, revision-pinned passage jump, stale banner after a later save, in-editor Style check panel live-text behavior.
- Combined WPE-11 and MRA-07 release, after MRA-07 acceptance: Help, labels, and `PROGRESS.md` reconciliation; keyboard Enter/Space on Outline disclosure; typecheck; full suite; isolated production build; isolated browser verification. Heavyweight jobs stay sequential.
- Combined keyboard verification remains incomplete from earlier UI-06 acceptance.
- Author-readiness gates A-G01 through A-G16 remain unverified.

## 5. What should be implemented next

Nothing starts during the pause. After resumption, the first implementation sequence already in flight is:

1. Finish MRA-07 browser verification and return it for author acceptance.
2. If accepted, prepare one combined WPE-11 and MRA-07 release for final verification. Do not publish or deploy without separate authorization.
3. Author review of the four specifications. Implementation of those specifications remains unauthorized until separately accepted and authorized.
4. Outstanding increment work after that, each needing its own authorization:
   - A2 remains incomplete. SL2-018 remains incomplete. Broader reference-type connectivity, cross-project manuscript linking, and SL2-037 stay later work. Cross-book backlinks are published.
   - A3 remains incomplete. Slice 0 through Slice 3 are published. Overlay version stays 1. `acquisitionHistory` stays deferred. Later A3 work needs a new authorization.
   - A4 remains incomplete. A4-S1a through A4-S5 are published. A4-S6 remains unauthorized until schema or A2/A3 dependencies clear.
   - TPCE remains incomplete. Interactive Timeline and Calendar slices through S3 are published. Chronology export implementation and TPCE-S4 schema work remain unauthorized.
   - WPE remains incomplete beyond published WPE-09 and accepted unpublished WPE-11.
   - MRA remains incomplete beyond published sensory and manuscript-review slices and unpublished MRA-07.
   - SL2-008 glossary, LWP-EXP, SL2-001, SL2-030, SL2-011, and SL2-019 remain incomplete.
   - Narravell UI-07 through UI-09 remain frozen.

## 6. How to resume each existing workstream

Start from published `main` `a210f9f`. Do not merge into the dirty primary checkout. Preserve unpublished laptop Write layout.

| Workstream | Resume from | First action |
|---|---|---|
| Production writing | `local/deploy-a210f9f` on port 2112, BUILD_ID `BTLnQDC_skEVjoUQVZKsC` | Leave running. Do not restart unless separately authorized. |
| Primary checkout | `C:\repos\WordlyEditor` HEAD `211171e`, behind `origin/main` by 4, dirty | Preserve dirty hashes in `local/preserve-primary-t332u/dirty-hashes.txt`. Do not pull, reset, or overwrite. |
| WPE-11 | `local/impl-wpe-11` / `impl/wpe-11` | Candidate accepted and preserved. Do not revert. Combined release waits for MRA-07 acceptance. |
| MRA-07 | `local/impl-mra-07` / `impl/mra-07` | Candidate preserved. Next verification is isolated browser check. Do not use the author database. |
| Chronology export spec | `local/spec-chronology-export` / `spec/chronology-export` | Author review of the unchanged specification. No implementation. |
| Review centre spec | `local/spec-mra-review-centre` / `spec/mra-review-centre` | Author review of the unchanged specification. No implementation. |
| SL2-037 spec | `local/spec-sl2-037` / `spec/sl2-037` | Author review of the unchanged specification. No schema or implementation. |
| TPCE-S4 spec | `local/spec-tpce-s4` / `spec/tpce-s4` | Author review of the unchanged specification. No schema or implementation. |
| Author database | `prisma/dev.db` | Keep closed to agents. Latest deploy backup is `backups/2026-12-22T19-15-19-640Z-combined-a210f9f-release/`. Restore only under separate authorization onto an isolated copy first. |

Historical worktrees remain on disk and are not active implementation. Notable leftovers: `local/impl-a4-s5`, `local/impl-tpce-interactive`, `local/impl-sl2-018-remainder`, and `local/impl-a3-slice3` still contain dirty trees from earlier baselines; published `main` already includes the later accepted releases. Do not treat those dirty leftovers as the current candidate.

## Governance reconciliation

Actual identities at pause:

- Published `main` is `a210f9f`.
- Live production is BUILD_ID `BTLnQDC_skEVjoUQVZKsC` from `local/deploy-a210f9f`.
- A1 is closed. A0 is accepted.

Tracked governance is not rewritten in this pause:

- Dirty primary `CURRENT-INCREMENT.md`, `ACCEPTANCE-REGISTER.md`, and `PROGRESS.md` are unpublished laptop state and stay hash-preserved.
- Published `origin/main` records A1 closeout against BUILD_ID `rxnAbVnZ-J9HAQ-vgXz-q` and does not record the later `a210f9f` production deployment or BUILD_ID `BTLnQDC_skEVjoUQVZKsC`.
- Published workstream tables still describe several already published packages as unpublished or unauthorized.
- `CURRENT-DESIGN.md` still names historical published baselines and keeps Narravell frozen.
- WPE-11 acceptance is recorded only in `local/t344u-wpe-11-acceptance.md`.

Updating those tracked records requires a later explicit recording and publication authorization. This pause document is the reconciled identity list until then.

## Servers at pause

- Production 2112 remains available for author writing.
- Isolated `next dev` servers on 2154 (`local/spec-a2-sl2-006-identity`) and 2156 (`local/spec-a1-wp7d-remaining`) were leftover from closed or historical work. Their evidence remains in the acceptance records and worktrees. Both were stopped. Ports 2154 and 2156 are free.
- Port 2188 is free. No MRA-07 isolated runtime was started.

## Pause stop

No new workstream was launched. No candidate was discarded or reverted. No database reset, reseed, unapproved migration, publication, or deployment ran. Production remains available.
