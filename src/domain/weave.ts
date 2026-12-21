/**
 * Client-safe Weave constants and guards.
 * Keep these out of weaveService so Client Components do not import server modules.
 */

export const WEAVE_VIEW_KINDS = ["original", "zero_draft_map", "author_rewrite"] as const;
export type WeaveViewKind = (typeof WEAVE_VIEW_KINDS)[number];

export const WEAVE_VIEW_LABELS: Record<WeaveViewKind, string> = {
  original: "Original plan",
  zero_draft_map: "Zero-draft story map",
  author_rewrite: "Author rewrite plan",
};

export const WEAVE_LAYOUT_MODES = ["freeform", "plot_grid"] as const;
export type WeaveLayoutMode = (typeof WEAVE_LAYOUT_MODES)[number];

export const WEAVE_LAYOUT_LABELS: Record<WeaveLayoutMode, string> = {
  freeform: "Freeform canvas",
  plot_grid: "Plot grid",
};

export const WEAVE_DECISIONS = ["keep", "cut", "move", "combine", "rebuild"] as const;
export type WeaveDecision = (typeof WEAVE_DECISIONS)[number];

export const WEAVE_DECISION_LABELS: Record<WeaveDecision, string> = {
  keep: "Keep events",
  cut: "Cut",
  move: "Move",
  combine: "Combine",
  rebuild: "Rebuild",
};

export function isWeaveViewKind(v: string): v is WeaveViewKind {
  return (WEAVE_VIEW_KINDS as readonly string[]).includes(v);
}

export function isWeaveLayoutMode(v: string): v is WeaveLayoutMode {
  return (WEAVE_LAYOUT_MODES as readonly string[]).includes(v);
}

export function isWeaveDecision(v: string): v is WeaveDecision {
  return (WEAVE_DECISIONS as readonly string[]).includes(v);
}

export const WEAVE_SURFACES = ["beat_sheet", "story_grid", "chapter_grid", "freeform"] as const;
export type WeaveSurface = (typeof WEAVE_SURFACES)[number];

export function isWeaveSurface(v: string): v is WeaveSurface {
  return (WEAVE_SURFACES as readonly string[]).includes(v);
}
