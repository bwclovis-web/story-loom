import { describe, expect, it } from "vitest";
import { dedicatedUnshareToken, selectedUnshareRecordIdsFromForm } from "@/domain/dedicatedUnshare";
import { remapStructuredRecordIds, selectedRemapDependentIdsFromForm } from "@/domain/referenceRemap";

describe("dedicated unshare and remap domain", () => {
  it("reads unshare and remap choices from form radios", () => {
    const unshare = new FormData();
    unshare.set("unshare:rec_a", "keep");
    unshare.set("unshare:rec_b", "unshare");
    expect(selectedUnshareRecordIdsFromForm(unshare)).toEqual(["rec_b"]);

    const remap = new FormData();
    remap.set("remap:manuscript_link:lnk_1", "remap");
    remap.set("remap:reading_pin:pin_1", "keep");
    expect(selectedRemapDependentIdsFromForm(remap)).toEqual(["manuscript_link:lnk_1"]);
  });

  it("keeps a stable unshare token when only selection changes", () => {
    const body = {
      kind: "dedicated-unshare-preview" as const,
      workspaceId: "wsp",
      seriesId: "ser",
      projectId: "prj",
      assignmentRevision: 1,
      records: [],
      canApply: false,
      blockers: [],
      writesNothing: true as const,
    };
    expect(dedicatedUnshareToken(body)).toBe(dedicatedUnshareToken({ ...body, canApply: true, blockers: ["x"] }));
  });

  it("remaps supported structured IDs and leaves character-development JSON unchanged", () => {
    const remapped = remapStructuredRecordIds(
      {
        worldProfile: { home: { recordId: "rec_source" } },
        characterDevelopment: { arcs: [{ participantRecordIds: ["rec_source"] }] },
      },
      "rec_source",
      "rec_copy",
    );
    expect(remapped.changed).toBe(true);
    expect(remapped.fields).toEqual({
      worldProfile: { home: { recordId: "rec_copy" } },
      characterDevelopment: { arcs: [{ participantRecordIds: ["rec_source"] }] },
    });
  });
});
