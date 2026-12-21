import { describe, expect, it } from "vitest";
import {
  emptyWorldProfile,
  readWorldProfile,
  withWorldProfile,
  worldProfileFieldValueIsEmpty,
  worldProfileOnUnsupportedTypeProblems,
  WORLD_PROFILE_KEY,
  type WorldProfile,
} from "@/domain/worldProfile";
import {
  getBuiltinWorldProfileDefinition,
  listBuiltinWorldProfileDefinitions,
  validateProfileValuesAgainstDefinition,
} from "@/world/worldProfileRegistry";
import { WORLD_TAXONOMY_CATEGORIES } from "@/world/taxonomy";
import {
  REFERENCE_TEMPLATES,
  referenceTemplate,
  reviewTemplateMapping,
  scaffoldBody,
} from "@/world/referenceTemplates";

describe("LWP expansion first slice", () => {
  it("keeps existing category keys and adds optional fields without inventing values", () => {
    const organizations = getBuiltinWorldProfileDefinition("category:organizations")!;
    expect(organizations.fields.map((field) => field.key)).toEqual(
      expect.arrayContaining(["goal", "headquarters", "leadershipStructure", "membership", "founding", "secretAims"]),
    );
    expect(organizations.fields.every((field) => field.optional !== false)).toBe(true);
    expect(organizations.collections.map((collection) => collection.key)).toEqual(["offices"]);

    const peoples = getBuiltinWorldProfileDefinition("category:peoples")!;
    expect(peoples.fields.map((field) => field.key)).toEqual(
      expect.arrayContaining(["habitat", "traits", "ancestry", "senses", "relatedPeoples"]),
    );

    const empty = emptyWorldProfile();
    expect(empty.values.founding).toBeUndefined();
    expect(worldProfileFieldValueIsEmpty(empty.values.founding ?? null)).toBe(true);
    expect(validateProfileValuesAgainstDefinition(organizations, empty, { goal: "Keep the harbor" })).toEqual([]);
  });

  it("does not add duplicate taxonomy categories for requested family names", () => {
    const ids = WORLD_TAXONOMY_CATEGORIES.map((category) => category.id);
    expect(ids).not.toContain("creatures");
    expect(ids).not.toContain("professions");
    expect(ids).not.toContain("institutions");
    expect(ids).toContain("peoples");
    expect(ids).toContain("economy");
    expect(ids).toContain("organizations");
    expect(ids).toContain("law");
  });

  it("preserves stored overlay values, meta, history, collections, holds, and unknown keys", () => {
    const profile: WorldProfile = {
      ...emptyWorldProfile(),
      definitionId: "category:organizations",
      summary: "Harbor compact",
      values: { membership: "Journeymen and masters.", knownFalse: false, knownZero: 0 },
      collections: {
        offices: [
          {
            id: "off_1",
            fields: { title: "Harbor master" },
            approval: "draft",
            provenance: { origin: "author", note: "" },
          },
        ],
      },
      fieldMeta: {
        "values.membership": { approval: "approved", provenance: { origin: "author", note: "kept" } },
      },
      migrationHold: [
        {
          id: "hold_1",
          kind: "unclassified",
          fieldPath: "migrationHold.unclassified",
          heading: "Odd note",
          text: "Keep this.",
          sourceText: "Keep this.",
          note: "",
          decision: "retained",
        },
      ],
      fieldHistory: [
        {
          id: "wfh_1",
          fieldPath: "values.membership",
          definitionId: "category:organizations",
          storage: "profile",
          presence: "set",
          value: "Journeymen only.",
          approval: "draft",
          planned: false,
          provenance: { origin: "author", note: "" },
          bookProjectId: "prj_1",
          storyEventId: null,
          chapterRecordId: null,
          sceneRecordId: null,
          sequence: null,
          worldScope: "book",
          note: "",
          supersedesId: null,
          correctionNote: "",
          correctedAt: null,
        },
      ],
      enabledSections: ["organizations:guilds"],
    };
    const stored = withWorldProfile(
      { kind: "organization", worldProfile: { version: 1, customNote: "keep me" } },
      profile,
    );
    const read = readWorldProfile(stored);
    expect(read.ok).toBe(true);
    expect(read.profile.definitionId).toBe("category:organizations");
    expect(read.profile.values.membership).toBe("Journeymen and masters.");
    expect(read.profile.values.founding).toBeUndefined();
    expect(read.profile.values.knownFalse).toBe(false);
    expect(read.profile.values.knownZero).toBe(0);
    expect(read.profile.collections.offices?.[0]?.id).toBe("off_1");
    expect(read.profile.fieldMeta["values.membership"]?.approval).toBe("approved");
    expect(read.profile.migrationHold[0]?.text).toBe("Keep this.");
    expect(read.profile.fieldHistory[0]?.id).toBe("wfh_1");
    expect(read.profile.enabledSections).toEqual(["organizations:guilds"]);
    expect((stored[WORLD_PROFILE_KEY] as Record<string, unknown>).customNote).toBe("keep me");
    expect(worldProfileFieldValueIsEmpty(false)).toBe(false);
    expect(worldProfileFieldValueIsEmpty(0)).toBe(false);
  });

  it("does not rewrite Markdown unless a reviewed template is applied, and then only appends missing headings", () => {
    const body = "Freeform guild note.\n\n## Purpose [APPROVED FRAMEWORK]\n\nKeep the quay open.\n";
    const template = referenceTemplate("category:organizations");
    const preview = reviewTemplateMapping(template, body, ["goal"]);
    expect(preview.proposedBody.startsWith(body)).toBe(true);
    expect(preview.matched.map((item) => item.heading)).toEqual(["Purpose [APPROVED FRAMEWORK]"]);
    expect(preview.keptHeadings).toEqual([]);
    expect(preview.missing[0]).toBe("Overview");
    expect(preview.missing.at(-1)).toBe("Open questions");
    expect(preview.fieldKeys).toEqual(["goal"]);
    expect(body).toBe("Freeform guild note.\n\n## Purpose [APPROVED FRAMEWORK]\n\nKeep the quay open.\n");
    expect(scaffoldBody(template).startsWith("## Overview\n")).toBe(true);
    expect(scaffoldBody(template).includes("## Open questions\n")).toBe(true);
  });

  it("still rejects worldProfile on character dossiers", () => {
    const fields = withWorldProfile({}, { ...emptyWorldProfile(), summary: "nope" });
    expect(worldProfileOnUnsupportedTypeProblems("character_dossier", fields).length).toBeGreaterThan(0);
  });

  it("ships expanded builtins for every non-character Hub category", () => {
    const ids = listBuiltinWorldProfileDefinitions()
      .filter((definition) => definition.id.startsWith("category:"))
      .map((definition) => definition.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        "category:geography",
        "category:locations",
        "category:organizations",
        "category:cultures",
        "category:peoples",
        "category:magic",
        "category:economy",
      ]),
    );
    expect(REFERENCE_TEMPLATES.some((template) => template.key === "category:economy")).toBe(true);
  });
});
