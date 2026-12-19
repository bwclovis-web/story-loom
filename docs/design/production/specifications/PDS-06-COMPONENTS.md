# PDS-06 — Components

Author-approved design direction; implementation unauthorized. See baseline and roadmap.


Shared atomic+feature hybrid, Tailwind/CVA/clsx/tailwind-merge and Lucide where existing. No second component library. Primitives, composites and feature contracts in component-contracts/. Theme-neutral props and data; no branching on theme to render different functionality. Use existing labels and components; avoid redundant variants.
Dev-only component gallery proposed; no Storybook dependency required. Real components, synthetic fixtures only, not author data. Test all family contracts, appearance, density, atmosphere, focus, disabled/loading/error/empty/read-only and responsiveness. Protect from production exposure unless authorized. Existing editor integration and semantics untouched. New names are illustrative contracts, not auto-create list.
