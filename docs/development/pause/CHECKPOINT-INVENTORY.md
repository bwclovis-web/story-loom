# Pause checkpoint inventory

Date: 2026-12-22
Author instruction: t347u
Published `main`: `a210f9fff1f0261258022340a66da07cfa49a7dc`
Live production BUILD_ID: `BTLnQDC_skEVjoUQVZKsC`

These checkpoint branches are preservation only. They are not merged to `main`, not an application release, and not a deployment. A1 remains closed. No increment is advanced.

| Branch | Commit | Acceptance state | Remaining verification |
|---|---|---|---|
| `impl/wpe-11` | `ed713adbc862d388db9ab380768b734a9272cd09` | Accepted unpublished read-only Outline | Combined-release Help/labels/`PROGRESS.md` reconciliation; keyboard Enter/Space; combined typecheck, suite, build, and browser verification after MRA-07 acceptance |
| `impl/mra-07` | `cf521a65afd678c05e63d758fa1ce1facded4ef4` | Unaccepted candidate | Isolated browser verification, then author acceptance |
| `spec/chronology-export` | `d6e0996c8365416eb19bdc3442fd030eac5d8882` | Unaccepted specification | Author review of decisions 1–13; implementation unauthorized |
| `spec/mra-review-centre` | `e76c1b53f41a76699431ecf2f0d3ed7028685c0f` | Unaccepted specification | Author review of D1–D12; implementation unauthorized |
| `spec/sl2-037` | `8174bf5a8e3e487ea90f42212f283944a913f855` | Unaccepted specification | Author review of decisions 1–15; schema and implementation unauthorized |
| `spec/tpce-s4` | `efe937fc6c75fa5a59b9b38d70ef468cc798e333` | Unaccepted specification | Author review of decisions 1–24; schema and implementation unauthorized |
| `checkpoint/laptop-write-layout` | `0fd9107bea4da7bcc77139040071e3d20ae7ff0f` | Unpublished laptop Write layout | Keep primary checkout dirty and undisturbed |
| `docs/pause-checkpoint` | `aaed45d483fe344537ae70449003980e820e4c5a` plus the inventory SHA update | Pause documentation | Not an application release |

## Candidate fingerprints

- WPE-11 pre-commit tracked diff SHA-256: `3fa4bce55054b5a2d4156e5db450b51caabe94aadd91dae520688702c9c127be`
- MRA-07 pre-commit tracked diff SHA-256: `0110f1c8b169744a1838a6e56de52b60f126c3f81145c5a9fdf43998916637ee`

## Specification hashes

- Chronology export: `662198e5e17d4e3f2c2727a12fece7a095d7f173cde6f58fcf76b639897f1498`
- Review centre: `df41ffcc25d19dce643ed96162256142bbd9b567d2b3b3d71167b10aaec2daa6`
- SL2-037: `e2ef94a99a39380fee347d1fba407c766c904bd4616eb4b88e840edcb5236630`
- TPCE-S4: `d195fbf74ece6f4ea49e6f025b0eda0fd4e824dcec3131194e0be12d8d8fa352`

## Evidence reused

- WPE-11 targeted tests: 4 files, 24 passed. Isolated browser checks on port 2188.
- MRA-07 targeted tests: 5 files, 38 passed. Browser verification outstanding.
- Checkpoint commits did not re-run the full regression suite.
