---
name: story-loom-testing
description: Run explicitly authorized targeted tests and acceptance checks with isolated data.
---

# Story Loom Testing

Inspect package.json, vitest.config.mts, test setup, fixtures, db resolution and build lifecycle; verify no authoritative DB, private content or real AI calls are reachable. Do not install/upgrade dependencies without permission. Use pnpm scripts as confirmed locally; targeted tests first, full suite for baseline or relevant release, typecheck and build where authorized. Build may regenerate tracked AGENTS.md; use a disposable checkout when needed, not automatic revert. Capture command, HEAD, environment, duration, exit, actual test counts, skips, failures and logs. Node tests do not certify browser/Electron. Use isolated runtime fixtures for UI checks. Never claim PASS for missing execution, swallowed warnings or incomplete coverage. Report defects without repairing during audit. Preserve existing working tree.

Load supporting documents from repository root, not relative to this skill directory. If another skill is not discoverable, read its SKILL.md explicitly. Follow current authorization and existing rules; stop before any unapproved operation.
