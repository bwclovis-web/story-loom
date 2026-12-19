import { describe, expect, it } from "vitest";
import {
  canCreateSimpleReferenceLink,
  isComputedMentionKind,
  linkingTargetIneligibleReason,
  SIMPLE_REFERENCE_LINK_LABEL,
} from "@/domain/referenceConnectivity";

describe("reference connectivity rules", () => {
  it("allows simple links on manuscript records and current relationship endpoints", () => {
    expect(canCreateSimpleReferenceLink("manuscript_chapter", {})).toBe(true);
    expect(canCreateSimpleReferenceLink("manuscript_scene", {})).toBe(true);
    expect(canCreateSimpleReferenceLink("character_dossier", { name: "Mara" })).toBe(true);
    expect(canCreateSimpleReferenceLink("worldbuilding", { kind: "place" })).toBe(true);
    expect(canCreateSimpleReferenceLink("worldbuilding", { kind: "organization" })).toBe(true);
  });

  it("keeps broader reference types deferred", () => {
    expect(canCreateSimpleReferenceLink("research_note", {})).toBe(false);
    expect(canCreateSimpleReferenceLink("rules_glossary", {})).toBe(false);
    expect(canCreateSimpleReferenceLink("worldbuilding", { kind: "magic" })).toBe(false);
    expect(SIMPLE_REFERENCE_LINK_LABEL).toBe("Linked");
  });

  it("treats names and cross-references as computed mentions", () => {
    expect(isComputedMentionKind("manuscript_name")).toBe(true);
    expect(isComputedMentionKind("cross_ref")).toBe(true);
    expect(isComputedMentionKind("manuscript_link")).toBe(false);
    expect(isComputedMentionKind("scene_location")).toBe(false);
  });

  it("keeps manuscript linking inside the viewing book without changing series reading", () => {
    expect(
      linkingTargetIneligibleReason({
        operation: "explicit-link",
        viewingProjectId: "prj_two",
        source: { type: "manuscript_chapter", fields: {}, home: false },
        target: { type: "worldbuilding", fields: { kind: "place" }, projectId: "prj_one", home: true },
      }),
    ).toBe("manuscript-same-project");
    expect(
      linkingTargetIneligibleReason({
        operation: "explicit-link",
        viewingProjectId: "prj_one",
        source: { type: "manuscript_chapter", fields: {}, home: false },
        target: { type: "worldbuilding", fields: { kind: "place" }, projectId: "prj_one", home: false },
      }),
    ).toBeNull();
    expect(
      linkingTargetIneligibleReason({
        operation: "explicit-link",
        viewingProjectId: "prj_two",
        source: { type: "character_dossier", fields: { name: "Mara" }, home: false },
        target: { type: "worldbuilding", fields: { kind: "place" }, projectId: "prj_one", home: true },
      }),
    ).toBeNull();
    expect(
      linkingTargetIneligibleReason({
        operation: "place-relation",
        viewingProjectId: "prj_two",
        source: { type: "worldbuilding", fields: { kind: "place" }, home: false },
        target: { type: "character_dossier", fields: { name: "Mara" }, projectId: "prj_two", home: false },
      }),
    ).toBe("place-target");
  });
});
