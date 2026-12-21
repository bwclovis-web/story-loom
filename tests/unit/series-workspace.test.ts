import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => undefined }),
}));

import { DesignationLine } from "@/components/series/DesignationLine";
import { LibraryHome, type LibraryWorkspace } from "@/components/library/LibraryHome";
import { projectContextParts, visibleDesignation } from "@/domain/seriesWorkspace";
import { SERIES_LIFECYCLE, SERIES_MAPPING, SERIES_WORKSPACE } from "@/ui/labels";

function workspace(partial: Partial<LibraryWorkspace> & Pick<LibraryWorkspace, "id" | "name">): LibraryWorkspace {
  return {
    projects: [],
    series: [],
    standaloneIds: [],
    ...partial,
  };
}

describe("series workspace presentation", () => {
  it("hides a designation that repeats the book title", () => {
    expect(visibleDesignation("Lantern Archive", "Lantern Archive")).toBeNull();
    expect(visibleDesignation("Lantern Archive", "Book 1")).toBe("Book 1");
    expect(visibleDesignation("Lantern Archive", null)).toBeNull();
  });

  it("keeps designation and position as separate subordinate text", () => {
    expect(
      projectContextParts({
        title: "Lantern Archive",
        bookName: "Lantern Archive",
        seriesPosition: 2,
        member: true,
        designationLabel: SERIES_MAPPING.designation,
        designationUnset: SERIES_MAPPING.designationUnset,
        positionSet: SERIES_MAPPING.positionSet,
        positionUnset: SERIES_MAPPING.positionUnset,
        positionInvalid: SERIES_MAPPING.positionInvalid,
      }),
    ).toEqual([SERIES_MAPPING.positionSet(2)]);
  });

  it("renders designation and position after the title without a second heading", () => {
    const html = renderToStaticMarkup(
      createElement(DesignationLine, {
        title: "Lantern Archive",
        bookName: "Book 1",
        seriesPosition: null,
        member: true,
      }),
    );
    expect(html).toContain("Book designation: Book 1");
    expect(html).toContain(SERIES_MAPPING.positionUnset);
    expect(html).not.toContain("<h1");
  });
});

describe("library series groups", () => {
  it("lists a confirmed series, a standalone book, and an empty series", () => {
    const html = renderToStaticMarkup(
      createElement(LibraryHome, {
        selectedId: null,
        trashedWorkspaces: 0,
        workspaces: [
          workspace({
            id: "wsp_lib",
            name: "Library Press",
            projects: [
              {
                id: "prj_member",
                title: "Member Book",
                seriesName: "Lantern Cycle",
                bookName: "Book 1",
                seriesPosition: 1,
                member: true,
                eyebrow: "Lantern Cycle",
                chapterCount: 0,
                manuscriptWords: 0,
                coverHash: null,
              },
              {
                id: "prj_alone",
                title: "Standalone Book",
                seriesName: "Leftover Name",
                bookName: null,
                seriesPosition: null,
                member: false,
                eyebrow: "Library Press",
                chapterCount: 1,
                manuscriptWords: 12,
                coverHash: null,
              },
            ],
            series: [
              {
                id: "ser_live",
                name: "Lantern Cycle",
                href: "/workspaces/wsp_lib/series/ser_live",
                memberIds: ["prj_member"],
              },
              {
                id: "ser_empty",
                name: "Empty Cycle",
                href: "/workspaces/wsp_lib/series/ser_empty",
                memberIds: [],
              },
            ],
            standaloneIds: ["prj_alone"],
            seriesReady: true,
          }),
        ],
      }),
    );
    expect(html).toContain("/workspaces/wsp_lib/series/ser_live");
    expect(html).toContain("/workspaces/wsp_lib/series/ser_empty");
    expect(html).toContain(SERIES_WORKSPACE.empty);
    expect(html).toContain(SERIES_WORKSPACE.standalone);
    expect(html).toContain("/projects/prj_alone/write");
    expect(html).toContain("Book designation: Book 1");
    expect(html).toContain(SERIES_MAPPING.positionSet(1));
    expect(html).not.toContain("Place at end");
    expect(html).not.toContain("Leftover Name");
    expect(html).toContain(SERIES_LIFECYCLE.create);
    expect(html).toContain("/workspaces/wsp_lib/series/new");
    expect(html).toContain("New book");
    expect(html).toContain("/workspaces/wsp_lib/series/ser_live/books/new");
    expect(html).toContain("/workspaces/wsp_lib/series/ser_empty/books/new");
    expect(html).toContain("/workspaces/wsp_lib/series/convert?projectId=prj_alone");
  });
});
