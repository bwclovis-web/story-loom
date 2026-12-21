import { describe, expect, it } from "vitest";
import {
  emptyWorldProfile,
  readWorldProfile,
  withWorldProfile,
  WORLD_PROFILE_KEY,
  type WorldProfile,
} from "@/domain/worldProfile";
import {
  getBuiltinWorldProfileDefinition,
  listBuiltinWorldProfileDefinitions,
  validateProfileValuesAgainstDefinition,
} from "@/world/worldProfileRegistry";

function collectionItem(
  id: string,
  fields: WorldProfile["collections"][string][number]["fields"],
): WorldProfile["collections"][string][number] {
  return {
    id,
    fields,
    approval: "draft",
    provenance: { origin: "author", note: "" },
  };
}

describe("LWP expansion optional collections", () => {
  it("ships the authorized built-in collections and leaves other definitions empty", () => {
    const inventory = Object.fromEntries(
      listBuiltinWorldProfileDefinitions().map((definition) => [
        definition.id,
        definition.collections.map((collection) => ({
          key: collection.key,
          fields: collection.fields.map((field) => `${field.key}:${field.type}`),
        })),
      ]),
    );

    expect(inventory["category:geography"]).toEqual([
      { key: "namedFeatures", fields: ["name:short_text", "note:long_text", "placeRef:record_ref"] },
    ]);
    expect(inventory["category:locations"]).toEqual([
      { key: "namedFeatures", fields: ["name:short_text", "note:long_text", "placeRef:record_ref"] },
    ]);
    expect(inventory["category:organizations"]).toEqual([
      { key: "offices", fields: ["title:short_text", "holderRef:record_ref", "note:long_text"] },
    ]);
    expect(inventory["category:history"]).toEqual([
      { key: "accounts", fields: ["source:short_text", "claim:long_text"] },
    ]);
    expect(inventory["category:languages"]).toEqual([
      { key: "sampleLines", fields: ["line:short_text", "gloss:long_text"] },
    ]);

    for (const definition of listBuiltinWorldProfileDefinitions()) {
      if (
        definition.id === "category:geography" ||
        definition.id === "category:locations" ||
        definition.id === "category:organizations" ||
        definition.id === "category:history" ||
        definition.id === "category:languages"
      ) {
        expect(definition.collections.every((collection) => collection.fields.every((field) => field.optional !== false))).toBe(
          true,
        );
        expect(definition.collections.some((collection) => /glossary/i.test(collection.key))).toBe(false);
        continue;
      }
      expect(definition.collections, definition.id).toEqual([]);
    }
  });

  it("keeps first-slice scalar fields when collections are added", () => {
    const geography = getBuiltinWorldProfileDefinition("category:geography")!;
    expect(geography.fields.map((field) => field.key)).toEqual(
      expect.arrayContaining(["terrain", "boundaries", "waterways", "governingPower"]),
    );
    const languages = getBuiltinWorldProfileDefinition("category:languages")!;
    expect(languages.fields.find((field) => field.key === "sampleLexicon")?.type).toBe("glossed_lines");
    expect(getBuiltinWorldProfileDefinition("builtin:place")!.collections).toEqual([]);
    expect(getBuiltinWorldProfileDefinition("builtin:organization")!.collections).toEqual([]);
    expect(getBuiltinWorldProfileDefinition("builtin:language")!.collections).toEqual([]);
  });

  it("does not invent collection items on an empty overlay", () => {
    const empty = emptyWorldProfile();
    expect(empty.collections).toEqual({});
    const organizations = getBuiltinWorldProfileDefinition("category:organizations")!;
    expect(validateProfileValuesAgainstDefinition(organizations, empty, { goal: "Keep the harbor" })).toEqual([]);
  });

  it("preserves stored collections, unknown collection keys, and unknown overlay keys", () => {
    const profile: WorldProfile = {
      ...emptyWorldProfile(),
      definitionId: "category:organizations",
      summary: "Harbor compact",
      values: { membership: "Journeymen and masters." },
      collections: {
        offices: [collectionItem("off_1", { title: "Harbor master", note: "Keeps the quay." })],
        legacyNotes: [collectionItem("leg_1", { text: "Keep this unknown collection." })],
      },
    };
    const stored = withWorldProfile(
      { kind: "organization", worldProfile: { version: 1, customNote: "keep me" } },
      profile,
    );
    const read = readWorldProfile(stored);
    expect(read.ok).toBe(true);
    expect(read.profile.collections.offices?.[0]?.id).toBe("off_1");
    expect(read.profile.collections.offices?.[0]?.fields.title).toBe("Harbor master");
    expect(read.profile.collections.legacyNotes?.[0]?.fields.text).toBe("Keep this unknown collection.");
    expect((stored[WORLD_PROFILE_KEY] as Record<string, unknown>).customNote).toBe("keep me");
    expect(read.profile.values.membership).toBe("Journeymen and masters.");
  });

  it("round-trips authorized collection item fields without rewriting Markdown", () => {
    const body = "Freeform harbor note.\n";
    const profile: WorldProfile = {
      ...emptyWorldProfile(),
      definitionId: "category:geography",
      collections: {
        namedFeatures: [
          collectionItem("nf_1", {
            name: "Needle Rock",
            note: "A tide-cut stack.",
            placeRef: { recordId: "rec_place_needle" },
          }),
        ],
      },
    };
    const stored = withWorldProfile({ kind: "place" }, profile);
    const read = readWorldProfile(stored);
    expect(read.profile.collections.namedFeatures?.[0]?.fields).toEqual({
      name: "Needle Rock",
      note: "A tide-cut stack.",
      placeRef: { recordId: "rec_place_needle" },
    });
    expect(body).toBe("Freeform harbor note.\n");

    const languages = withWorldProfile(
      { kind: "language" },
      {
        ...emptyWorldProfile(),
        definitionId: "category:languages",
        collections: {
          sampleLines: [collectionItem("sl_1", { line: "Tal ven", gloss: "The tide turns." })],
        },
      },
    );
    expect(readWorldProfile(languages).profile.collections.sampleLines?.[0]?.fields.gloss).toBe("The tide turns.");

    const history = withWorldProfile(
      {},
      {
        ...emptyWorldProfile(),
        definitionId: "category:history",
        collections: {
          accounts: [collectionItem("ac_1", { source: "Harbor chronicle", claim: "The quay burned twice." })],
        },
      },
    );
    expect(readWorldProfile(history).profile.collections.accounts?.[0]?.fields.claim).toBe("The quay burned twice.");
  });
});
