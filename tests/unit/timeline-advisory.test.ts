import { describe, expect, it } from "vitest";
import { filterTimelineBoard } from "@/world/timelineAdvisory";
import type { TimelineBoard } from "@/world/timelineBoard";

const emptyBoard: TimelineBoard = {
  mode: "order",
  lanes: [],
  marks: [],
  warnings: [
    {
      kind: "reveal_order",
      earlierEventId: "a",
      laterEventId: "b",
      earlierTitle: "A",
      laterTitle: "B",
    },
    {
      kind: "before_birth",
      eventId: "c",
      character: "Mara",
      birthTitle: "Birth",
    },
  ],
};

describe("timeline advisory", () => {
  it("keeps warnings only when all related events stay visible", () => {
    const onlyA = filterTimelineBoard(emptyBoard, new Set(["a"]));
    expect(onlyA.warnings).toEqual([]);
    const pair = filterTimelineBoard(emptyBoard, new Set(["a", "b"]));
    expect(pair.warnings).toHaveLength(1);
    expect(pair.warnings[0]?.kind).toBe("reveal_order");
    const birth = filterTimelineBoard(emptyBoard, new Set(["c"]));
    expect(birth.warnings).toHaveLength(1);
    expect(birth.warnings[0]?.kind).toBe("before_birth");
  });
});