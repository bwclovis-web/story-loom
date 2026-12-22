import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  BOARD_ZOOM_MAX,
  BOARD_ZOOM_MIN,
  DEFAULT_BOARD_ZOOM,
  DEFAULT_PLOT_ORIENTATION,
  boardZoomPercent,
  canZoomBoardIn,
  canZoomBoardOut,
  clampBoardZoom,
  isDefaultBoardZoom,
  isPlotOrientation,
  parsePlotOrientation,
  resetBoardZoom,
  scalePointerDelta,
  zoomBoardIn,
  zoomBoardOut,
} from "@/weave/boardView";

describe("Weave board orientation and zoom helpers", () => {
  it("defaults to scenes as rows and rejects unknown orientation values", () => {
    expect(DEFAULT_PLOT_ORIENTATION).toBe("scenes-rows");
    expect(parsePlotOrientation(undefined)).toBe("scenes-rows");
    expect(parsePlotOrientation("threads-rows")).toBe("threads-rows");
    expect(parsePlotOrientation("manuscript-order")).toBe("scenes-rows");
    expect(isPlotOrientation("scenes-rows")).toBe(true);
    expect(isPlotOrientation("threads-rows")).toBe(true);
    expect(isPlotOrientation("freeform")).toBe(false);
  });

  it("steps zoom in and out, clamps, and resets without leaving the session range", () => {
    expect(DEFAULT_BOARD_ZOOM).toBe(1);
    expect(clampBoardZoom(Number.NaN)).toBe(1);
    expect(zoomBoardIn(1)).toBe(1.25);
    expect(zoomBoardOut(1)).toBe(0.75);
    expect(zoomBoardIn(BOARD_ZOOM_MAX)).toBe(BOARD_ZOOM_MAX);
    expect(zoomBoardOut(BOARD_ZOOM_MIN)).toBe(BOARD_ZOOM_MIN);
    expect(clampBoardZoom(0.1)).toBe(BOARD_ZOOM_MIN);
    expect(clampBoardZoom(9)).toBe(BOARD_ZOOM_MAX);
    expect(resetBoardZoom()).toBe(1);
    expect(boardZoomPercent(1.25)).toBe(125);
    expect(canZoomBoardIn(BOARD_ZOOM_MAX)).toBe(false);
    expect(canZoomBoardOut(BOARD_ZOOM_MIN)).toBe(false);
    expect(isDefaultBoardZoom(1)).toBe(true);
    expect(isDefaultBoardZoom(1.25)).toBe(false);
  });

  it("scales freeform pointer deltas by the current zoom", () => {
    expect(scalePointerDelta(50, 1)).toBe(50);
    expect(scalePointerDelta(50, 2)).toBe(25);
    expect(scalePointerDelta(40, 0.5)).toBe(80);
  });

  it("keeps plot-grid zoom aligned and sticky corners above header cells", () => {
    const css = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css).toContain(".plot-grid-scroll {");
    expect(css).toContain("zoom: var(--weave-board-zoom, 1);");
    expect(css).toContain(".plot-grid-table thead th.plot-grid-corner");
    expect(css).toContain(".plot-grid-table-threads-rows thead tr.plot-grid-chapter-head-row th.plot-grid-corner");
    expect(css).toMatch(/thead tr\.plot-grid-chapter-head-row th\.plot-grid-corner,[\s\S]*?z-index: 8;/);
  });
});
