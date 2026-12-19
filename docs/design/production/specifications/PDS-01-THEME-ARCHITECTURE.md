# PDS-01 — Theme Architecture

Author-approved design direction; implementation unauthorized. See baseline and roadmap.


One shared React/Tailwind component architecture, six themes, no per-theme component trees or layout variants. Theme personality affects colors, editorial headings and optional decorative art, not functional semantics, permissions, or data.
- Families: Author's Study (Morning/Evening), Literary Atelier (Daylight/Twilight), Living Archive, Modernist, Creative Studio, Signature. First two fully implemented first; remaining four by commercial launch. Working branding; technical Story Loom name stays.
- Separate preference axes: family, appearance Light/Dark/System, atmosphere Minimal/Refined/Balanced/Immersive, density Compact/Comfortable/Spacious, interface scale, document typography, manuscript and export appearance, panel size/visibility.
- New default candidate Signature/System/Balanced/Comfortable/100%, Inter/Literata. Existing default observed Light, preserve existing saved preferences and first-render behavior. Signature unavailable until later: do not silently change default or expose nonfunctional options; reconcile first milestone defaults with author. System resolves OS appearance; avoid flash/hydration mismatch. Keep existing persistence contract, migration only with explicit scope; no DB migration or content writes.
- Tailwind-first, not Tailwind-only. Reuse Tailwind v4, CVA, clsx, tailwind-merge if verified installed. Existing globals.css observed @theme inline aliases ink/muted/line and --color-workspace/surface/etc; src/ui/theme.ts observed wordly-theme cookie and data-theme light/dark/system. Verify current code, do not replace appearance attribute with family ID. Proposed scoped family/density/atmosphere attributes separate from existing data-theme. Keep Preflight off unless separately tested and authorized. No new UI framework.
- CSS custom properties express semantic values, Tailwind utilities consume them. Scoped CSS for texture/editor integrations and first render only as needed. No literal hex in feature components. Print uses clean light independent of workspace. Preserve focus, scroll, selection, active tabs and unsaved edits when changing preferences.
- Themes must work offline without external asset services. Use graceful solid fallback.
