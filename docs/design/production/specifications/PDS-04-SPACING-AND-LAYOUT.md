# PDS-04 — Spacing And Layout

Author-approved design direction; implementation unauthorized. See baseline and roadmap.


4px scale with 2px exception. Density changes semantic card/panel padding, gaps and minimum row heights, never content or available functionality. See spacing-tokens.json. Comfortable candidate default; Compact and Spacious independent of theme.
Semantic amendment approved: --space-* for component roles, --layout-* for region dimensions/minima, --color-*, --font-*, --radius-*, --shadow-*, --motion-*, --atmosphere-* for corresponding roles. Map to Tailwind aliases (p-card, gap-card, w-inspector illustrative) only after existing contracts audited. Avoid second token set or unnecessary token per primitive. CSS grid/flex, container-driven adaptation, semantic utilities and existing breakpoints. Future 12-column editorial landing grid; six-region Workbench separately authorized. Test widths >=1920 full, 1440–1919 standard, 1024–1439 adaptive, 768–1023 compact overlay, <768 sequential. These are test bands, not mandatory breakpoint changes. Creative canvas has priority; no fixed height clipping; accessible panel resizing.
