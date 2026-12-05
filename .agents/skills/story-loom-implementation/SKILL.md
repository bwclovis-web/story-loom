---
name: story-loom-implementation
description: Deliver one explicitly authorized vertical increment, preserving existing features.
---

# Story Loom Implementation

Confirm explicit increment authorization and acceptance criteria before writing. Read relevant ADR parts, existing rules and source. Plan minimal changes and dependency order; prefer extend/reuse; no unrelated refactor. Preserve mutationService/autosaveService, protection and scope contracts; no new writer without approved architecture and review. Use migration skill for persistence changes and UX/assistant skills when relevant. Implement bounded data, logic, UI, tests and recovery together. Verify using testing skill; update Help and PROGRESS.md when behavior changes as required by existing rules. Report diff, actual checks, migration/rollback, blockers and next authorization. No automatic commit, push, release or next increment.

Load supporting documents from repository root, not relative to this skill directory. If another skill is not discoverable, read its SKILL.md explicitly. Follow current authorization and existing rules; stop before any unapproved operation.
