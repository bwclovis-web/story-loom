# PDS-02 — Semantic Colors

Author-approved design direction; implementation unauthorized. See baseline and roadmap.


Use tokens/color-tokens.json for the twelve approved core palettes. Roles map to existing semantic CSS names before adding new ones. Palette source values approved, but no pixel-level or complete accessibility certification. Earlier review reported 156 core contrast checks; reproduce the checks and validate actual DOM. Text contrast AA, aim 7:1 for body where practical; non-text control boundaries/focus target 3:1 where applicable.
Semantic status pairs are consistent across families; text and background paired. Status colors do not replace explicit labels. Canon, proposal, persistence and protection independent; do not change domain state. Existing success/warn/danger/neutral tokens retained and mapped; info and derived/focus values are candidates, not newly required feature states. Test links, disabled/read-only, hover, active, selection, focus, tooltip, dialog, inputs, navigation, overlays, editor and print. Do not assume any derived blend passes. See JSON nav candidates. No color-only affordances.
