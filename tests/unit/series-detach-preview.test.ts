import { describe, expect, it } from "vitest";
import { seriesDetachPath, seriesDetachToken, SERIES_DETACH_PREVIEW_KIND } from "@/domain/seriesDetachPreview";

describe("series detach preview domain", () => {
  it("builds a nested leave path and a stable token", () => {
    expect(seriesDetachPath("wsp a", "ser/b", "prj c")).toBe(
      "/workspaces/wsp%20a/series/ser%2Fb/leave/prj%20c",
    );
    const body = {
      kind: SERIES_DETACH_PREVIEW_KIND,
      workspaceId: "wsp_1",
      workspaceName: "Press",
      seriesId: "ser_1",
      seriesName: "Cycle",
      leavingProjectId: "prj_1",
      leavingTitle: "Book",
      seriesPosition: 1,
      siblingProjectIds: ["prj_1"],
      items: [],
      availability: [],
      futureChoices: [],
      writesNothing: true as const,
    };
    expect(seriesDetachToken(body)).toBe(seriesDetachToken({ ...body, siblingProjectIds: ["prj_1"] }));
    expect(seriesDetachToken(body)).not.toBe(seriesDetachToken({ ...body, seriesPosition: 2 }));
  });
});
