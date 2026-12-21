import { describe, expect, it } from "vitest";
import {
  groupSeriesDetachBlockingDecisions,
  isSeriesDetachRemovableKind,
  selectedSeriesDetachItemIdsFromForm,
  seriesDetachPath,
  seriesDetachToken,
  SERIES_DETACH_MAP_IMAGE_KIND,
  SERIES_DETACH_PREVIEW_KIND,
  type SeriesDetachItem,
} from "@/domain/seriesDetachPreview";
import { SERIES_DETACH } from "@/ui/labels";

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

  it("treats pins, cards, and series-scoped relations as removable, and map images as not", () => {
    expect(isSeriesDetachRemovableKind("world_map_pin")).toBe(true);
    expect(isSeriesDetachRemovableKind("board_card")).toBe(true);
    expect(isSeriesDetachRemovableKind("board_card_image")).toBe(true);
    expect(isSeriesDetachRemovableKind("place_relation")).toBe(true);
    expect(isSeriesDetachRemovableKind("record_relation")).toBe(true);
    expect(isSeriesDetachRemovableKind(SERIES_DETACH_MAP_IMAGE_KIND)).toBe(false);
    expect(isSeriesDetachRemovableKind("weave_world_ref")).toBe(false);
  });

  it("tells the author that a blocking Weave citation stays until it is removed on Weave", () => {
    expect(SERIES_DETACH.resolveLead).toContain("Keep is the default");
    expect(SERIES_DETACH.resolveLead).toContain("A blocking Weave citation stays until it is removed on that book's Weave grid");
    expect(SERIES_DETACH.resolveLead).toContain("This page does not delete Weave citations");
    expect(SERIES_DETACH.dependentPresent("weave_world_ref")).toContain("This page does not delete Weave citations");
    expect(SERIES_DETACH.weaveCitationLimitation).toContain("Keep is the default");
    expect(SERIES_DETACH.weaveCitationLimitation).toContain("Remove the citation on that book's Weave grid");
    expect(SERIES_DETACH.dependentPresent("weave_world_ref")).not.toBe(SERIES_DETACH.dependentPresent("unknown_kind"));
  });

  it("groups both classifications of one physical board card into one decision", () => {
    const card = (kind: string, recordTitle: string): SeriesDetachItem => ({
      id: `blocking:${kind}:bcd_1:rec:${kind}`,
      class: "blocking",
      kind,
      direction: "inbound",
      recordId: `rec_${kind}`,
      recordTitle,
      dependentId: "bcd_1",
      homeProjectId: "prj_1",
      homeTitle: "First",
      viewingProjectId: "prj_2",
      viewingTitle: "Second",
      storedScope: "series",
      currentAvailable: true,
      hypotheticalAvailable: false,
      trashed: false,
      explanation: "card",
    });
    const pin: SeriesDetachItem = {
      ...card("world_map_pin", "Harbor"),
      id: "blocking:world_map_pin:pin_1",
      dependentId: "pin_1",
    };
    const decisions = groupSeriesDetachBlockingDecisions([
      card("board_card", "Host"),
      card("board_card_image", "Host"),
      pin,
    ]);
    expect(decisions).toHaveLength(2);
    expect(decisions[0]?.items.map((item) => item.kind)).toEqual(["board_card", "board_card_image"]);
    expect(decisions[1]?.primary.dependentId).toBe("pin_1");
  });

  it("reads grouped board-card removals from preview row IDs, not the decision key", () => {
    const form = new FormData();
    form.append("selectedItemId", "blocking:board_card:bcd_1:rec:board_card");
    form.append("selectedItemId", "blocking:board_card_image:bcd_1:rec:board_card_image");
    form.set("choice:board:bcd_1", "remove");
    form.set("choice:blocking:world_map_pin:pin_1", "remove");
    form.set("choice:blocking:place_relation:rel_1", "keep");
    expect(selectedSeriesDetachItemIdsFromForm(form)).toEqual([
      "blocking:board_card:bcd_1:rec:board_card",
      "blocking:board_card_image:bcd_1:rec:board_card_image",
      "blocking:world_map_pin:pin_1",
    ]);
  });
});
