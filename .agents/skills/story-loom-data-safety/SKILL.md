---
name: story-loom-data-safety
description: Inspect database targets, capture inventories, and verify authorized isolated recovery.
---

# Story Loom Data Safety

Read PROJECT_RULES.md, docs/backup-format.md, docs/backup-sync.md, docs/upgrade-baseline.md (historical only). Inspect dbLocation, backupFiles, inventory, scripts/db-*.ts and scripts/lib/dbTools.ts. Resolve actual paths, aliases, symlinks, environment precedence, backup mirror and running app; do not print secrets or prose. Obtain authorization for any artifact or DB write. Prefer read-only inventory and consistent SQLite online backup; never raw-copy a live WAL DB. Verify destination is new, outside authoritative paths, not a symlink or sole backup. Disable external mirror unless authorized. Verify full snapshot and portable export separately: integrity_check, foreign_key_check, hashes, revisions, IDs, links, images, knowledge/plans/assistant coverage. An exit-zero restore is insufficient if integrity warnings or exclusions remain. Compare before/after with author writes quiesced or explicitly report concurrency limits. Retain all artifacts privately; never delete originals. Stop if isolation is uncertain.

Load supporting documents from repository root, not relative to this skill directory. If another skill is not discoverable, read its SKILL.md explicitly. Follow current authorization and existing rules; stop before any unapproved operation.
