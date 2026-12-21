import { describe, expect, it } from "vitest";
import {
  emptyCharacterDevelopment,
  inheritedTraits,
  readCharacterDevelopment,
  seriesMatrix,
  withCharacterDevelopment,
} from "@/domain/characterDevelopment";
import {
  ELIGIBLE_FIELD_PATHS,
  neverInheritedDomains,
  profileWithEffectiveInheritance,
  proposeFieldInheritanceFromLegacy,
  resolveCharacterInheritance,
  type FoundationChain,
} from "@/domain/characterInheritance";

function chainFor(foundation: ReturnType<typeof emptyCharacterDevelopment>, id = "char-foundation"): FoundationChain {
  return {
    available: true,
    unavailableReason: null,
    hops: [{ recordId: id, title: "Mara", profile: foundation, revision: 1 }],
  };
}

describe("field-level character inheritance", () => {
  it("lists fully qualified eligible paths and keeps psychology and voice emotionalExpression distinct", () => {
    const paths = ELIGIBLE_FIELD_PATHS.map((item) => item.path);
    expect(paths).toContain("psychology.emotionalExpression");
    expect(paths).toContain("voice.emotionalExpression");
    expect(paths).toContain("foundation.pronouns");
    expect(paths).not.toContain("emotionalExpression");
    expect(neverInheritedDomains()).toEqual(expect.arrayContaining(["knowledge", "livedExperience", "bookImportance", "arcs"]));
  });

  it("defaults new field-level variants to inherit nothing", () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.pronouns = "she/her";
    const variant = emptyCharacterDevelopment();
    variant.variant = {
      foundationRecordId: "char-foundation",
      inheritedKeys: [],
      relationshipKind: "parallel_world",
      relationshipLabel: "",
      fieldInheritance: {},
      inheritanceMode: "field",
    };
    const resolved = resolveCharacterInheritance({
      recordId: "char-variant",
      title: "Mara-2",
      profile: variant,
      chain: chainFor(foundation),
      recordProtected: false,
    });
    const pronouns = resolved.fields.find((field) => field.path === "foundation.pronouns");
    expect(pronouns?.state).toBe("unset");
    expect(pronouns?.effectiveDisplay).toBe("");
  });

  it("inherits, overrides, suppresses, extends, resets, and keeps intentional empty distinct from unset", () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.appearance = "salt-grey cloak";
    foundation.voice.diction = "clipped";
    foundation.psychology.emotionalExpression = "guarded";
    foundation.voice.emotionalExpression = "flat";
    const variant = emptyCharacterDevelopment();
    variant.foundation.appearance = "travel-stained cloak";
    variant.variant = {
      foundationRecordId: "char-foundation",
      inheritedKeys: [],
      relationshipKind: "clone",
      relationshipLabel: "",
      fieldInheritance: {
        "foundation.pronouns": { state: "inherited" },
        "foundation.appearance": { state: "overridden" },
        "voice.diction": { state: "extended", extension: "and dry" },
        "psychology.emotionalExpression": { state: "intentionally_empty" },
        "voice.emotionalExpression": { state: "suppressed" },
      },
      inheritanceMode: "field",
    };
    foundation.foundation.pronouns = "she/her";
    const resolved = resolveCharacterInheritance({
      recordId: "char-variant",
      title: "Mara-2",
      profile: variant,
      chain: chainFor(foundation),
      recordProtected: false,
    });
    expect(resolved.fields.find((field) => field.path === "foundation.pronouns")).toMatchObject({
      state: "inherited",
      effectiveDisplay: "she/her",
      originRecordId: "char-foundation",
    });
    expect(resolved.fields.find((field) => field.path === "foundation.appearance")).toMatchObject({
      state: "overridden",
      effectiveDisplay: "travel-stained cloak",
    });
    expect(resolved.fields.find((field) => field.path === "voice.diction")?.effectiveDisplay).toContain("clipped");
    expect(resolved.fields.find((field) => field.path === "voice.diction")?.effectiveDisplay).toContain("and dry");
    expect(resolved.fields.find((field) => field.path === "psychology.emotionalExpression")).toMatchObject({
      state: "intentionally_empty",
      effectiveDisplay: "",
    });
    expect(resolved.fields.find((field) => field.path === "voice.emotionalExpression")).toMatchObject({
      state: "suppressed",
      effectiveDisplay: "",
    });
    expect(resolved.fields.find((field) => field.path === "foundation.occupation")?.state).toBe("unset");
  });

  it("does not invent inherited values when the foundation is unavailable", () => {
    const variant = emptyCharacterDevelopment();
    variant.foundation.appearance = "local cloak";
    variant.variant = {
      foundationRecordId: "char-missing",
      inheritedKeys: [],
      relationshipKind: "other",
      relationshipLabel: "",
      fieldInheritance: { "foundation.appearance": { state: "inherited" } },
      inheritanceMode: "field",
    };
    const resolved = resolveCharacterInheritance({
      recordId: "char-variant",
      title: "Mara-2",
      profile: variant,
      chain: { available: false, unavailableReason: "trashed", hops: [] },
      recordProtected: false,
    });
    expect(resolved.foundationAvailable).toBe(false);
    expect(resolved.fields.find((field) => field.path === "foundation.appearance")?.baselineDisplay).toBe("");
    expect(resolved.fields.find((field) => field.path === "foundation.appearance")?.effectiveDisplay).toBe("local cloak");
  });

  it("preserves legacy group inheritance until field-level transition", () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.publicRole = "Archivist";
    foundation.voice.diction = "clipped";
    const variant = emptyCharacterDevelopment();
    variant.variant = {
      foundationRecordId: "char-foundation",
      inheritedKeys: ["foundation", "voice"],
      relationshipKind: "other",
      relationshipLabel: "",
    };
    expect(inheritedTraits(variant, foundation)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: "foundation", source: "inherited" }),
        expect.objectContaining({ key: "voice", source: "inherited" }),
      ]),
    );
    const resolved = resolveCharacterInheritance({
      recordId: "char-variant",
      title: "Mara-2",
      profile: variant,
      chain: chainFor(foundation),
      recordProtected: false,
    });
    expect(resolved.mode).toBe("legacy");
    const preview = proposeFieldInheritanceFromLegacy(variant, foundation);
    expect(preview.proposed["foundation.publicRole"]?.state).toBe("inherited");
    const display = profileWithEffectiveInheritance(variant, resolved, chainFor(foundation));
    expect(display.foundation.publicRole).toBe("");
  });

  it("proposes overridden field states when a legacy group already has local values", () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.publicRole = "Archivist";
    foundation.foundation.pronouns = "she/her";
    const variant = emptyCharacterDevelopment();
    variant.foundation.publicRole = "Cartographer";
    variant.variant = {
      foundationRecordId: "char-foundation",
      inheritedKeys: ["foundation"],
      relationshipKind: "other",
      relationshipLabel: "",
    };
    const preview = proposeFieldInheritanceFromLegacy(variant, foundation);
    expect(preview.proposed["foundation.publicRole"]?.state).toBe("overridden");
    expect(preview.proposed["foundation.pronouns"]?.state).toBe("local");
    expect(preview.proposed["foundation.occupation"]?.state).toBe("local");
  });

  it("applies field-level effective values onto a display clone without changing stored overlay semantics", () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.pronouns = "she/her";
    const variant = emptyCharacterDevelopment();
    variant.variant = {
      foundationRecordId: "char-foundation",
      inheritedKeys: [],
      relationshipKind: "parallel_world",
      relationshipLabel: "",
      fieldInheritance: { "foundation.pronouns": { state: "inherited" } },
      inheritanceMode: "field",
    };
    const resolved = resolveCharacterInheritance({
      recordId: "char-variant",
      title: "Mara-2",
      profile: variant,
      chain: chainFor(foundation),
      recordProtected: false,
    });
    const display = profileWithEffectiveInheritance(variant, resolved, chainFor(foundation));
    expect(display.foundation.pronouns).toBe("she/her");
    expect(variant.foundation.pronouns).toBe("");
  });

  it("holds a protected inherited change at the last accepted value", () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.pronouns = "they/them";
    const variant = emptyCharacterDevelopment();
    variant.variant = {
      foundationRecordId: "char-foundation",
      inheritedKeys: [],
      relationshipKind: "parallel_world",
      relationshipLabel: "",
      fieldInheritance: { "foundation.pronouns": { state: "inherited" } },
      inheritanceMode: "field",
      acceptedInherited: {
        "foundation.pronouns": { value: "she/her", originRecordId: "char-foundation", originTitle: "Mara" },
      },
    };
    const resolved = resolveCharacterInheritance({
      recordId: "char-variant",
      title: "Mara-2",
      profile: variant,
      chain: chainFor(foundation),
      recordProtected: true,
    });
    const field = resolved.fields.find((item) => item.path === "foundation.pronouns");
    expect(field?.pendingProtected).toBe(true);
    expect(field?.effectiveDisplay).toBe("she/her");
    expect(field?.proposedDisplay).toBe("they/them");
  });
});

describe("book presence", () => {
  it("keeps missing presence unset and reads unknown as distinct", () => {
    const missing = readCharacterDevelopment({
      characterDevelopment: {
        version: 1,
        bookImportance: [{ projectId: "book-1", importance: "minor", narrativeRole: "minor" }],
      },
    });
    expect(missing.profile.bookImportance[0]?.presence).toBeNull();
    const unknown = readCharacterDevelopment({
      characterDevelopment: {
        version: 1,
        bookImportance: [{ projectId: "book-1", importance: null, narrativeRole: null, presence: "unknown" }],
      },
    });
    expect(unknown.profile.bookImportance[0]?.presence).toBe("unknown");
    const invalid = readCharacterDevelopment({
      characterDevelopment: {
        version: 1,
        bookImportance: [{ projectId: "book-1", presence: "maybe" }],
      },
    });
    expect(invalid.profile.bookImportance[0]?.presence).toBeNull();
    const storedPresent = readCharacterDevelopment(
      withCharacterDevelopment(
        {},
        {
          ...emptyCharacterDevelopment(),
          bookImportance: [{ projectId: "book-1", importance: null, narrativeRole: null, presence: "present" }],
        },
      ),
    );
    expect(storedPresent.profile.bookImportance[0]?.presence).toBe("present");
    const rows = seriesMatrix(
      [{ id: "char-1", title: "Mara", projectId: "book-1", profile: missing.profile }],
      ["book-1"],
    );
    expect(rows[0]?.books[0]?.presence).toBeNull();
  });
});
