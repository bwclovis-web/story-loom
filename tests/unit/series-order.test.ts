import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => undefined }),
}));
import { SeriesBookList } from "@/components/series/SeriesBookList";
import {
  classifySeriesPosition,
  compareSeriesOrderFallback,
  nextEndPosition,
  parseExpectedSeriesPosition,
  seriesOrderPath,
} from "@/domain/seriesOrder";
import type { SeriesOrderMember } from "@/server/services/seriesOrderService";
import { SERIES_MAPPING, SERIES_ORDER } from "@/ui/labels";

function member(partial: Partial<SeriesOrderMember> & Pick<SeriesOrderMember, "projectId" | "title">): SeriesOrderMember {
  return {
    bookName: null,
    seriesPosition: null,
    kind: "unpositioned",
    canMoveEarlier: false,
    canMoveLater: false,
    ...partial,
  };
}

describe("series order domain", () => {
  it("classifies valid, unpositioned, and invalid legacy positions", () => {
    expect(classifySeriesPosition(1)).toBe("valid");
    expect(classifySeriesPosition(2)).toBe("valid");
    expect(classifySeriesPosition(null)).toBe("unpositioned");
    expect(classifySeriesPosition(0)).toBe("invalid");
    expect(classifySeriesPosition(-3)).toBe("invalid");
  });

  it("computes the next end position from valid values only", () => {
    expect(nextEndPosition([])).toBe(1);
    expect(nextEndPosition([null, 0, -2])).toBe(1);
    expect(nextEndPosition([1, 3, null, 0])).toBe(4);
  });

  it("orders fallback rows by book name, title, then id", () => {
    const rows = [
      { bookName: "Book 2", title: "Zed", projectId: "prj_b" },
      { bookName: "Book 1", title: "Later", projectId: "prj_c" },
      { bookName: "Book 1", title: "Early", projectId: "prj_a" },
    ];
    expect([...rows].sort(compareSeriesOrderFallback).map((row) => row.projectId)).toEqual(["prj_a", "prj_c", "prj_b"]);
  });

  it("parses expected positions, including null and invalid legacy values", () => {
    expect(parseExpectedSeriesPosition("null")).toBeNull();
    expect(parseExpectedSeriesPosition("2")).toBe(2);
    expect(parseExpectedSeriesPosition("0")).toBe(0);
    expect(parseExpectedSeriesPosition("-1")).toBe(-1);
    expect(parseExpectedSeriesPosition("1.5")).toBeUndefined();
    expect(seriesOrderPath("wsp_a", "ser_b")).toBe("/workspaces/wsp_a/series/ser_b");
  });
});

describe("series book list", () => {
  it("renders valid, unpositioned, and invalid rows with the matching controls", () => {
    const html = renderToStaticMarkup(
      createElement(SeriesBookList, {
        workspaceId: "wsp_order",
        seriesId: "ser_order",
        members: [
          member({
            projectId: "prj_two",
            title: "Second Light",
            seriesPosition: 2,
            kind: "valid",
            canMoveEarlier: true,
            canMoveLater: false,
          }),
          member({ projectId: "prj_null", title: "Unplaced Lantern", bookName: "Book 3" }),
          member({
            projectId: "prj_zero",
            title: "Legacy Zero",
            seriesPosition: 0,
            kind: "invalid",
          }),
        ],
      }),
    );
    expect(html).toContain(SERIES_MAPPING.positionSet(2));
    expect(html).toContain(SERIES_MAPPING.positionUnset);
    expect(html).toContain(SERIES_MAPPING.positionInvalid(0));
    expect(html).toContain(SERIES_ORDER.moveEarlier);
    expect(html).toContain(SERIES_ORDER.placeAtEnd);
    expect(html).toContain("Correct this book");
    expect(html).toContain("series position");
    expect(html).toContain(SERIES_ORDER.designation);
    expect(html).toContain("/projects/prj_two/write");
    expect(html).toContain("/projects/prj_two/plan");
    expect(html).toContain("/projects/prj_two/world");
    expect(html).toContain("/projects/prj_two/assistant");
    expect(html).not.toContain("publication");
  });
});
