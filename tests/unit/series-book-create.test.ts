import { describe, expect, it } from "vitest";
import {
  landingPathForSeriesBook,
  optionalSeriesBookDesignation,
  requiredSeriesBookTitle,
  resolveSeriesBookTemplate,
  seriesBookCreatePath,
  upgradePathForSeriesBook,
} from "@/domain/seriesBookCreate";

describe("series book create domain", () => {
  it("builds the nested create path and start landings", () => {
    expect(seriesBookCreatePath("wsp_1", "ser_1")).toBe("/workspaces/wsp_1/series/ser_1/books/new");
    expect(landingPathForSeriesBook("prj_1", "world")).toBe("/projects/prj_1/world");
    expect(landingPathForSeriesBook("prj_1", "plan")).toBe("/projects/prj_1/plan");
    expect(landingPathForSeriesBook("prj_1", "manuscript")).toBe("/projects/prj_1/write");
    expect(upgradePathForSeriesBook("prj_1")).toBe("/projects/prj_1/upgrade");
  });

  it("requires a title and keeps designation optional and independent", () => {
    expect(requiredSeriesBookTitle("  Harbor  ")).toBe("Harbor");
    expect(requiredSeriesBookTitle("")).toBeNull();
    expect(optionalSeriesBookDesignation("")).toBeNull();
    expect(optionalSeriesBookDesignation(" Book 2 ")).toBe("Book 2");
  });

  it("excludes the Series template on the series-book path", () => {
    expect(resolveSeriesBookTemplate("manuscript", "series")).toEqual({
      templateId: null,
      refusedSeriesTemplate: true,
    });
    expect(resolveSeriesBookTemplate("manuscript", "fantasy").templateId).toBe("fantasy");
    expect(resolveSeriesBookTemplate("world", "fantasy")).toEqual({
      templateId: null,
      refusedSeriesTemplate: false,
    });
  });
});
