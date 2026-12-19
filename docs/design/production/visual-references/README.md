# Local visual references

All 68 original images stay in the gitignored handoff. This tracked directory contains no image files.

Local root:

```
local/design-handoff/Narravell-Production-Design-2026-12-18/visual-references/
```

Resolve each image by visual reference ID and SHA-256. The sanitized [../provenance/SOURCE-MANIFEST.json](../provenance/SOURCE-MANIFEST.json) records those checksums. Original filenames, including author-specific titles, remain only in the private local manifest:

```
local/design-handoff/Narravell-Production-Design-2026-12-18/provenance/SOURCE-MANIFEST.json
```

An earlier selected-copy folder also exists at `local/design-handoff/2026-12-18/`. Prefer the production handoff above. The 2026-12-19 audit found SEL-01 through SEL-03 byte-identical across those two local folders.

## Category folders

| IDs | Local folder under the visual-references root | Filename policy in tracked docs |
|---|---|---|
| SEL-01–SEL-03 | `previous-approved-designs/selected/` | Resolve by ID. Original filenames stay private. |
| REL-01–REL-02 | `previous-approved-designs/related/` | Resolve by ID. Original filenames stay private. |
| REL-03, ALT-01–ALT-06 | `previous-approved-designs/alternatives/` | Resolve by ID. Original filenames stay private. |
| EX-01–EX-14, PRIOR-01–PRIOR-10 | `previous-approved-designs/exploration/` | Resolve by ID. Original filenames stay private. |
| BASE-01–BASE-09, PRIOR-11–PRIOR-12 | `previous-approved-designs/baseline/` | Resolve by ID. These are application captures. |
| TH-01–TH-12 | `themes/` | Package filenames are ID-based, for example `TH-01-authors-study-dark.png`. |
| ATM-01–ATM-02 | `atmosphere/` | Package filenames are ID-based. |
| RW-01–RW-07 | `reference-workspaces/` | Package filenames are ID-based, for example `RW-01-profile-read.png`. |

Approved-use limitations for every ID are in [../provenance/VISUAL-INVENTORY.md](../provenance/VISUAL-INVENTORY.md).

## Approved usage

- Specimens illustrate direction. They are not pixel contracts and not canon.
- SEL-01 is the selected tabbed-reference base, used only with the SEL-02 section-navigation exception. There is no certified combined 02+04 rendering.
- SEL-02 is the selected section-navigator fragment only.
- SEL-03 is the selected reading-card collection. Keep the existing header. Cards stay default and list stays secondary.
- RW-01 through RW-07 are later approved reference-workspace directions with illustrative data.
- TH-01 through TH-12 and ATM-01 through ATM-02 are future theme and atmosphere direction only.
- REL, ALT, EX, PRIOR, and BASE images are related, alternative, exploratory, or baseline evidence. They are not selected production targets unless a later authorization says otherwise.
- PDS-05 forbids shipping screenshots as artwork.
- Do not treat sample data, labels, portraits, chrome, or screenshot compositions as approved production content.

## Privacy

These images contain private artwork, manuscript or story content, author-specific titles, portraits, or live application captures. Do not track, publish, or copy them into `docs/`, public assets, Storybook, or a commercial product.

This package does not generate replacement mockups. Future synthetic Storybook compositions may be produced under separately authorized UI implementation packages, using invented fixtures only.

## Missing exact specimens

No single certified combined 02+04 production rendering, selected picker, grouped backlink composition, Series overview, or exact Workbench specimen is in this set. Combined 02+04 rendering, picker, grouped backlinks, Series overview, and Workbench still have no certified exact specimen.
