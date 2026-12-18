---
name: story-loom-design-review
description: Review design and actual validation evidence
---

# Review design and actual validation evidence

Read AGENTS.md, PROJECT_RULES.md, docs/development/CURRENT-INCREMENT.md, docs/development/CURRENT-DESIGN.md and applicable existing governance first. Design source changes require CURRENT-DESIGN authorization. CURRENT-INCREMENT remains required reading for functional status and safety. Existing authorisation and data safety take precedence; report conflicts, do not resolve them silently. Design Bible v0.9 is a recovered consolidation review candidate, not authority to override ADRs. Do not advance functional increment. No source changes or execution without explicit scope.

Compare rendered evidence to applicable approved decisions, existing functionality and accessibility. Report findings by severity, file/screen, expected vs actual, reproduction and remediation. No approval or test success inferred. 85/100 target plus independent blockers.

Use existing story-loom-architecture, story-loom-data-safety, story-loom-testing and story-loom-implementation skills as applicable; their established authority remains unchanged.

Read relevant generated sections under docs/design/sections/; resolve approval status from docs/design/DESIGN-DECISIONS.json. Historical source notes are reference only. Explicitly load `.agents/skills/<skill-name>/SKILL.md` if discovery fails.
