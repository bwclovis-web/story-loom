# Semantic mapping — proposed, reconcile existing aliases first
| Role | Existing or proposed CSS custom property | Tailwind alias example |
|---|---|---|
| Surface | --color-surface | bg-surface |
| Text | --color-text | text-ink (observed existing alias) |
| Muted | --color-text-muted | text-muted |
| Accent | --color-accent | bg-accent |
| Accent text | --color-on-accent | text-on-accent |
| Input border | --color-input-border | border-input-border |
| Card padding | --space-card-padding | p-card |
| Card gap | --space-card-gap | gap-card |
| Inspector width | --layout-inspector-width | w-inspector |
| Control radius | --radius-control | rounded-control |
| Reference reading width | --layout-reference-measure | max-w-reference |
| Reference font | --font-reference | font-reference |

Names not verified as existing utilities; map through Tailwind current config and existing CSS. Do not create duplicate aliases, reset Preflight, hardcode per-feature theme colors or remove specialized tokens before parity is verified. Control min-height/radius/focus and shadows still require existing-component audit; no invented numeric values. Keep invariant Tailwind utilities and CSS only where necessary.
