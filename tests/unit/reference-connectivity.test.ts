import { describe, expect, it } from "vitest";
import {
  canCreateSimpleReferenceLink,
  isComputedMentionKind,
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
});
