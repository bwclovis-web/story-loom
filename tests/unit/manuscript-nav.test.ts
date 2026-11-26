import { describe, expect, it } from "vitest";
import {
  editCurrentManuscriptHref,
  isHistoricalPin,
  pinnedEvidenceHref,
  storyEventPath,
} from "@/writing/manuscriptNav";
import { canvasReturnPath, parseCanvasReturn, withCanvasReturn } from "@/world/canvasReturn";

const projectId = "prj_demo";

describe("manuscriptNav", () => {
  it("builds pinned evidence compare links without substituting the live tip", () => {
    expect(pinnedEvidenceHref(projectId, "rec_scene", 3)).toBe(
      `/projects/${projectId}/records/rec_scene?from=2&to=3#compare`,
    );
    expect(editCurrentManuscriptHref(projectId, "rec_scene")).toBe(`/projects/${projectId}/records/rec_scene`);
    expect(isHistoricalPin(3, 5)).toBe(true);
    expect(isHistoricalPin(5, 5)).toBe(false);
  });

  it("builds story event paths with draft context", () => {
    expect(storyEventPath(projectId, "sev_1")).toBe(`/projects/${projectId}/world/events?event=sev_1`);
    expect(storyEventPath(projectId, "sev_1", { draft: "drf_1" })).toBe(
      `/projects/${projectId}/world/events?event=sev_1&draft=drf_1`,
    );
  });
});

describe("canvas return events", () => {
  it("round-trips a timeline event return path", () => {
    const path = canvasReturnPath(projectId, "events", "sev_1", null, "drf_1");
    expect(path).toBe(`/projects/${projectId}/world/events?event=sev_1&draft=drf_1`);
    expect(parseCanvasReturn(projectId, path)).toMatchObject({
      surface: "events",
      surfaceId: "sev_1",
      draft: "drf_1",
    });
    expect(withCanvasReturn(`/projects/${projectId}/records/rec_1`, path)).toContain("canvas=");
  });

  it("rejects event return paths with foreign query keys", () => {
    expect(parseCanvasReturn(projectId, `/projects/${projectId}/world/events?event=sev_1&next=/admin`)).toBeNull();
  });

  it("keeps pinned evidence and edit-current hrefs distinct with a finding return", () => {
    const ret = canvasReturnPath(projectId, "continuity", "story:1", null, null, { finding: "story:1" });
    const pinned = pinnedEvidenceHref(projectId, "rec_scene", 2, { returnPath: ret });
    const current = editCurrentManuscriptHref(projectId, "rec_scene", { returnPath: ret });
    expect(pinned).toContain("from=1&to=2");
    expect(pinned).toContain("#compare");
    expect(pinned).toContain("canvas=");
    expect(current).not.toContain("from=");
    expect(current).not.toContain("#compare");
    expect(current).toContain("canvas=");
  });
});
