# Editorial vocabulary persistence-contract acceptance

Date: 2026-12-20.

The author accepted editorial vocabulary persistence contract SHA-256 `08e2a08e959a7dc4cafa5bcf06bcf9ba4c4a7409b40c3e9153313e3569d9ee14`. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). Functional authority remains [../CURRENT-INCREMENT.md](../CURRENT-INCREMENT.md).

This record accepts the persistence contract only. It does not authorize editorial vocabulary implementation, schema change, portable-format bump, or increment closure. It does not certify A-G01 through A-G16.

## What was accepted

The gitignored specification in `local/spec-editorial-vocabulary` on baseline `9ebb6410ac06ec5f391aa839e6fdb756747db49c`.

Accepted decisions stay:

- Dedicated non-record persistence.
- Series deletion removes series-owned preferences only after backup, preview, and confirmation.
- Surviving project-owned exceptions, dismissals, and threshold overrides are retained.
- Affected citations are reported unresolved.
- Unresolved records preserve historical author intent and must not remain silently active against unrelated preferences or new rules.
- Unresolved exceptions, dismissals, and threshold overrides are not converted into broader general preferences, and are not silently deleted, reassigned, or reinterpreted.
- Restore refuses a missing or unremappable required owning project or series identity and writes nothing.
- Optional unresolved restore citations are preserved and reported.
- Ownership validation stays.

The remaining Low wording finding, that section 7.3 names only book exceptions as the explicit project-owned citation of a series preference, is non-blocking.

Reviewed source preserved at SHA-256 `e4681b9be0924ae6b5c8c2e96f00233d349acdd2e3f3d917ee458d478905f2df`. Independent review of `08e2a08e…` confirmed the prior Medium retain gap resolved.

Implementation, schema change, and backup-format bump remain unauthorized.
