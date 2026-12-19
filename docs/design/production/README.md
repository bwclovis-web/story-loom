# Production design documentation

Recovered 2026-12-19 from the gitignored handoff at `local/design-handoff/Narravell-Production-Design-2026-12-18/`. This directory makes the approved production design package readable in version control. It is documentation only.

Story Loom remains the technical product name. The commercial name remains unresolved.

## Authority

Three layers stay separate:

1. **Historical design direction.** PDS-01 through PDS-09 were author-approved on 2026-12-18 as production design direction. The original [DESIGN-BASELINE.md](DESIGN-BASELINE.md), [IMPLEMENTATION-ROADMAP.md](IMPLEMENTATION-ROADMAP.md), [ACCEPTANCE-CRITERIA.md](ACCEPTANCE-CRITERIA.md), token contracts, [component inventory](component-contracts/COMPONENT-INVENTORY.md), and [approval record](provenance/DESIGN-APPROVALS.md) are preserved verbatim. Those files do not authorize implementation, amend locked ADRs, or close D0.
2. **Current accepted implementation status.** Live application behavior is whatever `docs/development/CURRENT-DESIGN.md`, `docs/development/CURRENT-INCREMENT.md`, and the acceptance register currently record. This documentation package does not change functional progress.
3. **Future implementation authorization.** UI-06, UI-07, UI-08, and UI-09 remain unauthorized until a later explicit `CURRENT-DESIGN.md` authorization. PDS approval is not that authorization.

This documentation recovery was authorized and accepted as its own package. The accepted design baseline for that recovery is `c3cb2fa`. The package is documentation only and can be read independently of later functional commits. It does not begin UI-06. It does not adopt outstanding ADR amendments. It does not change live theme defaults or implement token aliases.

## Current accepted implementation status

Recorded here for readers of this directory. The governance files remain authoritative if they later change.

| Package | Status |
|---|---|
| UI-02 | Accepted at `250ccb79cb61157913a0ddd7da5fe4a9f5315c65` |
| UI-03 | Accepted at `ea093a460ca7d5f02fec949fda5a45d1798cb510` |
| UI-04 core palettes | Accepted at `766c42cb2d8c0cc12a81b8acc96b700d478b0208` |
| UI-04b | Accepted at `3e9802db1394c0f2d92c166310be6ad5982cebc4` |
| UI-04c | Accepted at `142221281e87738f6567129e648211572077b58d` |
| UI-05 | Accepted. Live appearance landed in `c3cb2fa`. |
| A2 SL2-018 picker | Accepted at `de3cba76365062c7f42a2223616041562c389d7c` |
| UI-06 through UI-09 | Unauthorized |

This table records design-track status needed to read the recovered specifications. It does not record or accept later functional packages.

UI-05 accepted four appearances: Author's Study Light, Author's Study Dark, Literary Atelier Light, and Literary Atelier Dark. Family, light/dark/system appearance, density, and atmosphere are independent. Unset family keeps the current live tokens. Existing `wordly-theme` cookie, Light fallback, and saved preferences remain. Signature, System, Balanced, and Comfortable were not applied as new-user defaults. WCAG is not certified. The remaining eight appearances stay with UI-08.

## Proposed token contracts and implemented UI-05 behavior

The files under [tokens/](tokens/) are the approved **proposed** production contracts. They are not a claim that every proposed name, alias, default, or family is live.

| Contract | Proposed in this package | Implemented UI-05 behavior |
|---|---|---|
| [color-tokens.json](tokens/color-tokens.json) | Twelve approved core palettes for six families | Live CSS applies Author's Study and Literary Atelier light/dark. Other families keep current live tokens. |
| [theme-contract.json](tokens/theme-contract.json) | Six families; new-user candidate Signature / System / Balanced / Comfortable | Four appearances on Settings. Existing preferences and Light fallback kept. Candidate defaults were not applied. |
| [spacing-tokens.json](tokens/spacing-tokens.json) | 4px scale, density minima, future Workbench dimensions | UI-05 density restyles selected existing selectors. Workbench dimensions are not implemented. |
| [typography-tokens.json](tokens/typography-tokens.json) | Inter / Literata / Source Serif 4 roles and family headings | Fonts are not licensed or bundled by this package. Typography hierarchy remains later work. |
| [semantic-token-map.md](tokens/semantic-token-map.md) | Illustrative Tailwind aliases such as `bg-surface` and `text-ink` | Live UI continues to use explicit `--color-*` tokens. Aliases were not implemented. Existing UI rules still warn against circular aliases. |

Do not treat the proposed contracts as importable production code.

## Read in order

1. This README, for authority and current status.
2. [DESIGN-BASELINE.md](DESIGN-BASELINE.md) — historical approval, precedence, and privacy. Status text in that file is stale; see reconciliation below.
3. [specifications/PDS-01](specifications/PDS-01-THEME-ARCHITECTURE.md) through [PDS-09](specifications/PDS-09-IMPLEMENTATION.md).
4. [tokens/](tokens/) and [component-contracts/COMPONENT-INVENTORY.md](component-contracts/COMPONENT-INVENTORY.md).
5. [IMPLEMENTATION-ROADMAP.md](IMPLEMENTATION-ROADMAP.md) and [ACCEPTANCE-CRITERIA.md](ACCEPTANCE-CRITERIA.md). The roadmap is the original proposed sequence. Later accepted UI packages did not rewrite it.
6. [provenance/DESIGN-APPROVALS.md](provenance/DESIGN-APPROVALS.md), [provenance/VISUAL-INVENTORY.md](provenance/VISUAL-INVENTORY.md), and [provenance/SOURCE-MANIFEST.json](provenance/SOURCE-MANIFEST.json).
7. [visual-references/README.md](visual-references/README.md) for local image locations and approved usage.

UI-06, if later authorized, would read PDS-03, PDS-04, PDS-06, PDS-08, the spacing/typography/semantic tokens, SEL-01 through SEL-03, and RW-01 through RW-07. The rest of PDS-01 through PDS-09 belongs here because this is one approved production package.

## Reconciliation findings

These findings record status conflicts discovered during the 2026-12-19 design audit. They do not rewrite previously approved PDS decisions, the original baseline, the original roadmap, or the original acceptance criteria.

- [DESIGN-BASELINE.md](DESIGN-BASELINE.md) still describes A1-WP6 as unauthorized and the A2 specification as proposed. Those functional packages have since moved. The baseline is kept verbatim. Current status is recorded in this README and in the governance files.
- [PDS-08](specifications/PDS-08-REFERENCE-WORKSPACES.md) still describes the earlier A2 compatibility layout and the unsupported simple-link gap. Later functional work does not rewrite that approved visual direction.
- [tokens/semantic-token-map.md](tokens/semantic-token-map.md) proposes Tailwind aliases. Existing UI rules require explicit `--color-*` tokens. Mapping those aliases remains a later authorized implementation question.
- [tokens/theme-contract.json](tokens/theme-contract.json) still lists Signature / System / Balanced / Comfortable as a new-user candidate. UI-05 acceptance kept existing preferences and did not apply those as defaults.
- [PDS-07](specifications/PDS-07-APPLICATION-SHELL.md) and current rules keep the existing shell and headers. Proposed ADR-108 / ADR-112 amendments in `docs/design/ARCHITECTURE-RECONCILIATION.md` remain unadopted.
- The commercial name remains unresolved. Story Loom stays the technical name.
- PDS-09 refers to `CURSOR-REVIEW-PROMPT.md`. That name identifies a local-only historical artifact in the gitignored handoff. It is not part of this tracked inventory, and it is not current implementation authority.
- The original handoff README and historical provenance folder stay local-only.

## Privacy boundary

- All 68 original images remain local under `local/design-handoff/Narravell-Production-Design-2026-12-18/visual-references/`.
- Private artwork, manuscript content, and application captures are not tracked or published here.
- The tracked visual inventory and source manifest keep IDs, checksums, approved-use limitations, and provenance. They omit personal Library URLs, library file IDs, author-specific titles, and sensitive filenames.
- This package does not generate replacement mockups. Future synthetic Storybook compositions may be produced under separately authorized UI implementation packages.
- Do not copy story material into tracked docs, public assets, or a commercial product.

## Files in this directory

```
docs/design/production/README.md
docs/design/production/DESIGN-BASELINE.md
docs/design/production/IMPLEMENTATION-ROADMAP.md
docs/design/production/ACCEPTANCE-CRITERIA.md
docs/design/production/specifications/PDS-01-THEME-ARCHITECTURE.md
docs/design/production/specifications/PDS-02-SEMANTIC-COLORS.md
docs/design/production/specifications/PDS-03-TYPOGRAPHY.md
docs/design/production/specifications/PDS-04-SPACING-AND-LAYOUT.md
docs/design/production/specifications/PDS-05-ARTWORK-AND-ATMOSPHERE.md
docs/design/production/specifications/PDS-06-COMPONENTS.md
docs/design/production/specifications/PDS-07-APPLICATION-SHELL.md
docs/design/production/specifications/PDS-08-REFERENCE-WORKSPACES.md
docs/design/production/specifications/PDS-09-IMPLEMENTATION.md
docs/design/production/tokens/semantic-token-map.md
docs/design/production/tokens/spacing-tokens.json
docs/design/production/tokens/typography-tokens.json
docs/design/production/tokens/theme-contract.json
docs/design/production/tokens/color-tokens.json
docs/design/production/component-contracts/COMPONENT-INVENTORY.md
docs/design/production/provenance/DESIGN-APPROVALS.md
docs/design/production/provenance/VISUAL-INVENTORY.md
docs/design/production/provenance/SOURCE-MANIFEST.json
docs/design/production/visual-references/README.md
```

Kept local only: all 68 images, unsanitized provenance, `CURSOR-REVIEW-PROMPT.md`, `provenance/historical-handoff/`, the earlier `local/design-handoff/2026-12-18/` evidence folder, baseline captures of the live application, databases, credentials, backups, and verification artifacts.
