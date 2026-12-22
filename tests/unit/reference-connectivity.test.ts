import { describe, expect, it } from "vitest";
import {
  canCreateSimpleReferenceLink,
  isComputedMentionKind,
  isSimpleWorldLinkEndpoint,
  linkingTargetIneligibleReason,
  simpleLinkSourceIneligibleReason,
  SIMPLE_REFERENCE_LINK_LABEL,
} from "@/domain/referenceConnectivity";
import { REFERENCE_LINKS, REFERENCE_PICKER, WORLD } from "@/ui/labels";
import { isRecordRelationEndpoint, recordShowsRecordRelations } from "@/world/recordRelations";
import { insertReferenceTitleAt } from "@/writing/codexSuggest";

describe("reference connectivity rules", () => {
  it("allows simple links on manuscript records and standalone references", () => {
    expect(canCreateSimpleReferenceLink("manuscript_chapter", {})).toBe(true);
    expect(canCreateSimpleReferenceLink("manuscript_scene", {})).toBe(true);
    expect(canCreateSimpleReferenceLink("character_dossier", { name: "Mara" })).toBe(true);
    expect(canCreateSimpleReferenceLink("worldbuilding", { kind: "place" })).toBe(true);
    expect(canCreateSimpleReferenceLink("worldbuilding", { kind: "organization" })).toBe(true);
    expect(canCreateSimpleReferenceLink("research_note", {})).toBe(true);
    expect(canCreateSimpleReferenceLink("rules_glossary", {})).toBe(true);
    expect(canCreateSimpleReferenceLink("worldbuilding", { kind: "magic_system" })).toBe(true);
    expect(canCreateSimpleReferenceLink("canon_decision", {})).toBe(true);
    expect(SIMPLE_REFERENCE_LINK_LABEL).toBe("Linked");
  });

  it("keeps glossary terms and nested notes off generic world-link endpoints", () => {
    expect(canCreateSimpleReferenceLink("glossary_term", {})).toBe(false);
    expect(canCreateSimpleReferenceLink("scene_note", {})).toBe(false);
    expect(isSimpleWorldLinkEndpoint("glossary_term")).toBe(false);
    expect(isSimpleWorldLinkEndpoint("research_note")).toBe(true);
    expect(simpleLinkSourceIneligibleReason("scene_note", {})).toBe("nested-record");
    expect(simpleLinkSourceIneligibleReason("glossary_term", {})).toBe("glossary-term");
    expect(REFERENCE_LINKS.createUnavailable).toBe("Nested records cannot take a simple explicit link.");
    expect(REFERENCE_PICKER.ineligible["nested-record"]).toBe("Nested records cannot take a simple explicit link.");
    expect(REFERENCE_PICKER.ineligible["glossary-term"]).toBe("Glossary terms stay on the glossary.");
    expect(REFERENCE_PICKER.ineligible["source-cannot-link"]).not.toContain("Glossary");
    expect(REFERENCE_PICKER.ineligible["source-cannot-link"]).not.toContain("Nested");
    expect(REFERENCE_PICKER.ineligible["relation-endpoint"]).not.toContain("Glossary");
    expect(REFERENCE_PICKER.ineligible["relation-endpoint"]).not.toContain("Nested");
  });

  it("lists stored Linked rows on newly eligible standalone references without making them typed endpoints", () => {
    expect(recordShowsRecordRelations("research_note", {})).toBe(true);
    expect(recordShowsRecordRelations("worldbuilding", { kind: "magic_system" })).toBe(true);
    expect(recordShowsRecordRelations("rules_glossary", {})).toBe(true);
    expect(recordShowsRecordRelations("character_dossier", { name: "Mara" })).toBe(true);
    expect(recordShowsRecordRelations("worldbuilding", { kind: "place" })).toBe(true);
    expect(recordShowsRecordRelations("glossary_term", {})).toBe(false);
    expect(isRecordRelationEndpoint("research_note", {})).toBe(false);
    expect(isRecordRelationEndpoint("worldbuilding", { kind: "magic_system" })).toBe(false);
    expect(isRecordRelationEndpoint("character_dossier", { name: "Mara" })).toBe(true);
    expect(isRecordRelationEndpoint("worldbuilding", { kind: "organization" })).toBe(true);
    expect(isRecordRelationEndpoint("worldbuilding", { kind: "place" })).toBe(true);
    expect(WORLD.recordRelationsNote).toContain("inspector Relationships tab");
    expect(WORLD.recordRelationsNote).toContain("Typed creation stays limited to characters, organizations, and places");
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
    expect(
      linkingTargetIneligibleReason({
        operation: "explicit-link",
        viewingProjectId: "prj_one",
        source: { type: "research_note", fields: {}, home: false },
        target: { type: "worldbuilding", fields: { kind: "magic_system" }, projectId: "prj_one", home: false },
      }),
    ).toBeNull();
    expect(
      linkingTargetIneligibleReason({
        operation: "explicit-link",
        viewingProjectId: "prj_one",
        source: { type: "research_note", fields: {}, home: false },
        target: { type: "glossary_term", fields: {}, projectId: "prj_one", home: false },
      }),
    ).toBe("glossary-term");
    expect(
      linkingTargetIneligibleReason({
        operation: "explicit-link",
        viewingProjectId: "prj_one",
        source: { type: "scene_note", fields: {}, home: false },
        target: { type: "research_note", fields: {}, projectId: "prj_one", home: false },
      }),
    ).toBe("nested-record");
    expect(
      linkingTargetIneligibleReason({
        operation: "explicit-link",
        viewingProjectId: "prj_one",
        source: { type: "glossary_term", fields: {}, home: false },
        target: { type: "research_note", fields: {}, projectId: "prj_one", home: false },
      }),
    ).toBe("glossary-term");
    expect(
      linkingTargetIneligibleReason({
        operation: "record-relation",
        viewingProjectId: "prj_one",
        source: { type: "research_note", fields: {}, home: false },
        target: { type: "character_dossier", fields: { name: "Mara" }, projectId: "prj_one", home: false },
      }),
    ).toBe("source-cannot-link");
    expect(
      linkingTargetIneligibleReason({
        operation: "record-relation",
        viewingProjectId: "prj_one",
        source: { type: "character_dossier", fields: { name: "Mara" }, home: false },
        target: { type: "research_note", fields: {}, projectId: "prj_one", home: false },
      }),
    ).toBe("relation-endpoint");
    expect(
      linkingTargetIneligibleReason({
        operation: "record-relation",
        viewingProjectId: "prj_one",
        source: { type: "character_dossier", fields: { name: "Mara" }, home: false },
        target: { type: "glossary_term", fields: {}, projectId: "prj_one", home: false },
      }),
    ).toBe("glossary-term");
  });

  it("inserts a reference title at the cursor without inventing a second mention form", () => {
    expect(insertReferenceTitleAt("The quay waited.", 4, 4, "Mara ")).toEqual({
      text: "The Mara quay waited.",
      cursor: 9,
    });
  });
});
