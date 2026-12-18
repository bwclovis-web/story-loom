---
name: story-loom-design-system
description: Plan or implement authorised shared UI contracts
---

# Plan or implement authorised shared UI contracts

Read AGENTS.md, PROJECT_RULES.md, docs/development/CURRENT-INCREMENT.md, docs/development/CURRENT-DESIGN.md and applicable existing governance first. Design source changes require CURRENT-DESIGN authorization. CURRENT-INCREMENT remains required reading for functional status and safety. Existing authorisation and data safety take precedence; report conflicts, do not resolve them silently. Design Bible v0.9 is a recovered consolidation review candidate, not authority to override ADRs. Do not advance functional increment. No source changes or execution without explicit scope.

Inspect current atoms/UI and Tailwind/CVA. Reuse before extraction; define semantic tokens, typed props, variants, dependencies and fixtures. Implement only via authorised sl-implement scope. Report actual checks and parity.

Use existing story-loom-architecture, story-loom-data-safety, story-loom-testing and story-loom-implementation skills as applicable; their established authority remains unchanged.

Read relevant generated sections under docs/design/sections/; resolve approval status from docs/design/DESIGN-DECISIONS.json. Historical source notes are reference only. Explicitly load `.agents/skills/<skill-name>/SKILL.md` if discovery fails.
