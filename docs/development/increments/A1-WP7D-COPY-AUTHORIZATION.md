# Explicit authorization record

Date: 2026-12-20.

Author instruction: the author approved and explicitly authorized the bounded A1-WP7d simple reference-copying increment.

Increment: Combined WP7d remainder and Character Profile Relationships release remains accepted at `85746c02e3e1f051a0cead26cd22e17b4810ba80`. A1 is not complete. This record does not advance A1 to complete. Dependency remapping, dedicated unshare-on-detach, ownership transfer, schema changes, reader-switch retirement, A1-WP7f, the remainder of A1-WP8, A1 closure, an authoritative database write, a commit, a push, and a deploy are not authorized.

Accepted baseline: `85746c02e3e1f051a0cead26cd22e17b4810ba80`.

Dedicated functional worktree: `local/a1-wp7d-copy`.

## Approved decisions

- Simple reference copying and dependency remapping are separate increments. This authorization covers simple copying only.
- Each copy receives a new `Record.id` and initial revision. The source record, source revisions, ownership, canon, protection, and scope stay.
- Eligible sources are World references. Manuscript chapters, scenes, and other incompatible types are refused.
- Copies start as `draft`. Original canon status and the exact source revision are stored in provenance.
- Protection is not inherited. The author may explicitly protect the copies.
- Copies default to destination-project availability and are not series-shared.
- Provenance uses source kind `reference_copy` and existing `Source` fields. No schema change.
- Structured identifiers are preserved only when they remain valid and eligible in the destination. Unresolved or invalid structured dependencies refuse the copy. Fields are not stripped or remapped.
- Existing dependents stay on the source. Repeated live copies of the same source into the same destination are refused. A previous copy in the Trash also refuses until it is restored or permanently deleted.
- Title collisions require refusal or a reviewed rename. Alias collisions refuse so authored aliases stay unchanged.
- `listAvailableReferences` and `resolveAvailableReference` remain the availability resolvers.

## Scope

Reviewed simple copying of selected World references into selected destination books in the same workspace, including manuscript-independent projects.

## Isolation

Worktree `local/a1-wp7d-copy`. Disposable databases only. Do not write `prisma/dev.db`. Do not restart port 2112. Do not begin UI-07. Do not commit, push, deploy, or migrate.
