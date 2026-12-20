---
name: story-loom-design-review
description: Review design, visual excellence, and actual validation evidence
---

# Review design, visual excellence, and actual validation evidence

Read AGENTS.md, PROJECT_RULES.md, docs/development/CURRENT-INCREMENT.md, docs/development/CURRENT-DESIGN.md and applicable existing governance first. Design source changes require CURRENT-DESIGN authorization. CURRENT-INCREMENT remains required reading for functional status and safety. Existing authorisation and data safety take precedence; report conflicts, do not resolve them silently. Design Bible v0.9 is a recovered consolidation review candidate, not authority to override ADRs. Do not advance functional increment. No source changes or execution without explicit scope.

Explicitly load this file and every other applicable design skill before starting: `.agents/skills/story-loom-design-review/SKILL.md`, and as applicable `.agents/skills/story-loom-design-audit/SKILL.md`, `.agents/skills/story-loom-design-specification/SKILL.md`, `.agents/skills/story-loom-design-system/SKILL.md`, `.agents/skills/story-loom-ux/SKILL.md`, and `.agents/skills/story-loom-themes/SKILL.md`. Catalog listing is not loading. Record the loaded paths and how each loaded skill was applied. If a required skill was not loaded, report that it was not confirmed.

Compare rendered evidence to applicable approved decisions, existing functionality and accessibility. Report findings by severity, file/screen, expected vs actual, reproduction and remediation. No approval or test success inferred.

Review generated proposals and rendered implementations separately. Mockup approval is not implementation acceptance. Examine actual concept images, approved specimens, current screenshots, proposal images, and rendered captures as images. Do not invent unseen image contents. Compare them side by side. Concept images are visual quality targets, not functional specifications.

When the assignment is visual, review the in-scope surfaces the current package names. The visual framework covers Library, Write Desk, Focus, Companion, Weave, World reference cards, reference lists, and reference details. Naming those surfaces does not expand UI-07 or any other package. Review only the surfaces the current authorization includes.

Keep four independent gates:

1. Functional verification.
2. Accessibility verification.
3. Visual excellence.
4. Author approval.

A pass on one gate does not satisfy another. Do not self-approve.

Retain the recovered Design Bible assessment separately: SD-P015 remains at least 85/100 without critical failures. Do not replace SD-P015 or resolve D0-O07. Report that historical score when the recovered ten-category review is in scope.

Score visual excellence on this separate ten-category rubric. Each category is 0–10. Total 100.

1. Literary art direction
2. Composition and hierarchy
3. Typography
4. Spacing and rhythm
5. Colour and surfaces
6. Artwork integration
7. Responsive visual quality
8. Cross-screen consistency
9. Control and chrome restraint
10. Screenshot finish

Visual acceptance requires minimum 90/100 overall, no category below 8/10, no unresolved visual blockers, each in-scope major screen independently meeting the threshold, and no averaging across screens. Record the screenshots scored, viewport, appearance, and whether the evidence is a generated proposal or a rendered implementation. Score rendered implementation acceptance only from rendered evidence.

Keep the premium literary target. Do not reduce ambition to fit existing component appearances. A screen that still reads as existing components placed in a new shell fails visual acceptance even if routes and controls work. Preserve approved typography, taxonomy, branding, layout architecture, theme contracts, and existing functionality. Do not treat removal of functional controls as a visual improvement. Components may be visually refined only within a later authorized design boundary.

This review is the independent design critique. The agent that produced the specification, mockups, or implementation must not be the sole reviewer. Require iterative refinement of unresolved visual findings before author approval. Report evidence and blockers; stop at the author gate.

Use existing story-loom-architecture, story-loom-data-safety, story-loom-testing and story-loom-implementation skills as applicable; their established authority remains unchanged.

Read relevant generated sections under docs/design/sections/; resolve approval status from docs/design/DESIGN-DECISIONS.json. Historical source notes are reference only. Explicitly load `.agents/skills/<skill-name>/SKILL.md` if discovery fails.

Do not install third-party design plugins. Do not implement, migrate live routes, access the authoritative database, commit, push, or deploy from this skill.
