/** Session-only Weave board orientation and zoom. Nothing here is persisted. */

export type PlotOrientation = "scenes-rows" | "threads-rows";

export const DEFAULT_PLOT_ORIENTATION: PlotOrientation = "scenes-rows";

export const BOARD_ZOOM_MIN = 0.5;
export const BOARD_ZOOM_MAX = 2;
export const BOARD_ZOOM_STEP = 0.25;
export const DEFAULT_BOARD_ZOOM = 1;

export function isPlotOrientation(value: string): value is PlotOrientation {
  return value === "scenes-rows" || value === "threads-rows";
}

export function parsePlotOrientation(value: string | null | undefined): PlotOrientation {
  return value && isPlotOrientation(value) ? value : DEFAULT_PLOT_ORIENTATION;
}

export function clampBoardZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return DEFAULT_BOARD_ZOOM;
  const stepped = Math.round(zoom / BOARD_ZOOM_STEP) * BOARD_ZOOM_STEP;
  const rounded = Number(stepped.toFixed(2));
  return Math.min(BOARD_ZOOM_MAX, Math.max(BOARD_ZOOM_MIN, rounded));
}

export function zoomBoardIn(zoom: number): number {
  return clampBoardZoom(clampBoardZoom(zoom) + BOARD_ZOOM_STEP);
}

export function zoomBoardOut(zoom: number): number {
  return clampBoardZoom(clampBoardZoom(zoom) - BOARD_ZOOM_STEP);
}

export function resetBoardZoom(): number {
  return DEFAULT_BOARD_ZOOM;
}

export function boardZoomPercent(zoom: number): number {
  return Math.round(clampBoardZoom(zoom) * 100);
}

/** Convert a screen-pixel pointer delta into unscaled canvas coordinates. */
export function scalePointerDelta(delta: number, zoom: number): number {
  return delta / clampBoardZoom(zoom);
}

export function canZoomBoardIn(zoom: number): boolean {
  return clampBoardZoom(zoom) < BOARD_ZOOM_MAX;
}

export function canZoomBoardOut(zoom: number): boolean {
  return clampBoardZoom(zoom) > BOARD_ZOOM_MIN;
}

export function isDefaultBoardZoom(zoom: number): boolean {
  return clampBoardZoom(zoom) === DEFAULT_BOARD_ZOOM;
}
