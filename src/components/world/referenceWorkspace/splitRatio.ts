export const DEFAULT_SPLIT_RATIO = 0.55;
export const MIN_SPLIT_RATIO = 0.3;
export const MAX_SPLIT_RATIO = 0.7;
export const SPLIT_RATIO_STEP = 0.02;
export const SPLIT_NARROW_MAX_PX = 767;
export const SPLIT_MIN_DOCUMENT_PANE = 22 * 16;
export const SPLIT_MIN_PROFILE_PANE = 18 * 16;
export const SPLIT_HANDLE_WIDTH = 12;
export const SPLIT_NARROW_MAX_WIDTH = SPLIT_MIN_DOCUMENT_PANE + SPLIT_MIN_PROFILE_PANE + SPLIT_HANDLE_WIDTH;

export function splitShouldFallback(containerWidth: number, viewportWidth = containerWidth): boolean {
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) return viewportWidth <= SPLIT_NARROW_MAX_PX;
  return containerWidth < SPLIT_NARROW_MAX_WIDTH || viewportWidth <= SPLIT_NARROW_MAX_PX;
}

export function splitPanesAreUsable(documentWidth: number, profileWidth: number): boolean {
  return documentWidth >= SPLIT_MIN_DOCUMENT_PANE && profileWidth >= SPLIT_MIN_PROFILE_PANE;
}
export const SPLIT_PREFERENCE_KEY = "story-loom-reference-split-ratio";

export function clampSplitRatio(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SPLIT_RATIO;
  return Math.min(MAX_SPLIT_RATIO, Math.max(MIN_SPLIT_RATIO, value));
}

export function splitRatioFromPointer(clientX: number, left: number, width: number): number {
  if (!Number.isFinite(width) || width <= 0) return DEFAULT_SPLIT_RATIO;
  return clampSplitRatio((clientX - left) / width);
}

export function readStoredSplitRatio(storage: Pick<Storage, "getItem"> | null | undefined): number {
  if (!storage) return DEFAULT_SPLIT_RATIO;
  const raw = storage.getItem(SPLIT_PREFERENCE_KEY);
  if (raw == null || raw === "") return DEFAULT_SPLIT_RATIO;
  return clampSplitRatio(Number(raw));
}

export function writeStoredSplitRatio(
  storage: Pick<Storage, "setItem"> | null | undefined,
  ratio: number,
): void {
  if (!storage) return;
  storage.setItem(SPLIT_PREFERENCE_KEY, String(clampSplitRatio(ratio)));
}
