import { describe, expect, it } from "vitest";
import {
  isWeaveOutlineSurface,
  isWeavePresentationSurface,
  isWeaveSurface,
  WEAVE_SURFACES,
} from "@/domain/weave";
import {
  buildWeaveOutlineView,
  weaveOutlineBeatHref,
  weaveOutlineRecordHref,
} from "@/weave/outlineView";

const titles = {
  structures: "Structures",
  threads: "Story threads",
  planningRows: "Planning moments",
  manuscript: "Manuscript placements",
  other: "Other beats on this plan",
  unthreaded: "No story thread",
  unplaced: "Unplaced",
};

describe("Weave Outline presentation", () => {
  it("keeps outline off persisted surfaces and builds a hierarchy from existing beat identities", () => {
    expect(WEAVE_SURFACES).toEqual(["beat_sheet", "story_grid", "chapter_grid", "freeform"]);
    expect(isWeaveSurface("outline")).toBe(false);
    expect(isWeaveOutlineSurface("outline")).toBe(true);
    expect(isWeavePresentationSurface("outline")).toBe(true);
    expect(isWeavePresentationSurface("beat_sheet")).toBe(true);

    const outline = buildWeaveOutlineView({
      beats: [
        {
          id: "beat-salt-1",
          title: "Find the dry ledger",
          threadId: "thread-main",
          planningRowId: "row-open",
          cellOrder: 0,
          manuscriptRecordId: "rec-ch-1",
        },
        {
          id: "beat-salt-2",
          title: "Hide the spare key",
          threadId: null,
          planningRowId: null,
          cellOrder: 1,
          manuscriptRecordId: null,
        },
      ],
      structures: [
        {
          id: "structure-three",
          title: "Three acts",
          position: 0,
          stages: [
            {
              id: "stage-open",
              title: "Opening",
              groupKey: "act-1",
              groupTitle: "Act 1",
              position: 0,
              ideas: [{ beatId: "beat-salt-1", position: 0 }],
            },
          ],
        },
      ],
      threads: [{ id: "thread-main", title: "Main thread", position: 0 }],
      planningRows: [{ id: "row-open", title: "Opening moment", position: 0 }],
      manuscriptChapters: [
        {
          id: "rec-ch-1",
          title: "Chapter 1",
          rows: [{ id: "rec-ch-1", title: "Chapter 1", kind: "chapter" }],
        },
      ],
      manuscriptLinksByBeat: new Map([
        ["beat-salt-1", [{ recordId: "rec-ch-1", title: "Chapter 1", unavailable: false }]],
        ["beat-salt-2", []],
      ]),
      sectionTitles: titles,
    });

    expect(outline.beatIds).toEqual(["beat-salt-1", "beat-salt-2"]);
    expect(outline.sections.map((section) => section.id)).toEqual([
      "structures",
      "threads",
      "planning-rows",
      "manuscript",
    ]);
    const structureBeatIds = outline.sections[0]?.groups[0]?.groups[0]?.groups[0]?.beats.map((beat) => beat.beatId);
    expect(structureBeatIds).toEqual(["beat-salt-1"]);
    expect(outline.sections[1]?.groups.some((group) => group.beats.some((beat) => beat.beatId === "beat-salt-2"))).toBe(
      true,
    );
    expect(weaveOutlineBeatHref("prj_invented", "grid_invented", "beat-salt-1")).toBe(
      "/projects/prj_invented/plan/weave/grid_invented?beat=beat-salt-1",
    );
    expect(weaveOutlineRecordHref("prj_invented", "rec-ch-1")).toBe("/projects/prj_invented/records/rec-ch-1");
  });
});
