import { describe, expect, it } from "vitest";
import { numberDocumentHeadings } from "@/components/world/referenceWorkspaceUi/sectionNumbering";
import {
  DEFAULT_SPLIT_RATIO,
  clampSplitRatio,
  readStoredSplitRatio,
  splitRatioFromPointer,
  splitPanesAreUsable,
  splitShouldFallback,
} from "@/components/world/referenceWorkspaceUi/splitRatio";
import { visibleProfileFields } from "@/components/world/referenceWorkspaceUi/profileFields";
import { emptyCharacterDevelopment } from "@/domain/characterDevelopment";
import { emptyWorldProfile } from "@/domain/worldProfile";
import { getBuiltinWorldProfileDefinition } from "@/world/worldProfileRegistry";
import { CHARACTER_DEVELOPMENT, REFERENCE_FORM, WORLD_PROFILE } from "@/ui/labels";
import { SAMPLE_CHARACTER_CARDS, SAMPLE_CHARACTER_PROFILE } from "@/storybook/referenceWorkspaceFixtures";
import { resolveActiveHeadingId } from "@/components/world/referenceWorkspaceUi/sectionScroll";

describe("UI-06 section numbering", () => {
  it("numbers nested headings without changing ids or text", () => {
    const numbered = numberDocumentHeadings([
      { id: "doc-overview", level: 2, text: "Overview" },
      { id: "doc-lamps", level: 3, text: "Lamp notes" },
      { id: "doc-closing", level: 2, text: "Closing [APPROVED FRAMEWORK]" },
    ]);
    expect(numbered.map((item) => item.number)).toEqual(["1", "1.1", "2"]);
    expect(numbered[2]?.text).toBe("Closing [APPROVED FRAMEWORK]");
    expect(numbered[0]?.id).toBe("doc-overview");
  });
});

describe("UI-06 split ratio", () => {
  it("defaults to 55 percent and clamps keyboard extremes", () => {
    expect(DEFAULT_SPLIT_RATIO).toBe(0.55);
    expect(clampSplitRatio(0.1)).toBe(0.3);
    expect(clampSplitRatio(0.9)).toBe(0.7);
    expect(splitRatioFromPointer(550, 0, 1000)).toBe(0.55);
  });

  it("reads an invalid stored preference as the candidate default", () => {
    expect(readStoredSplitRatio({ getItem: () => "nope" })).toBe(0.55);
    expect(readStoredSplitRatio({ getItem: () => "0.62" })).toBe(0.62);
  });

  it("falls back from available content width rather than viewport alone", () => {
    expect(splitShouldFallback(900, 1440)).toBe(false);
    expect(splitShouldFallback(743, 1280)).toBe(false);
    expect(splitShouldFallback(643, 1024)).toBe(true);
    expect(splitShouldFallback(600, 1440)).toBe(true);
    expect(splitShouldFallback(900, 700)).toBe(true);
  });

  it("requires usable document and profile reading widths", () => {
    expect(splitPanesAreUsable(352, 288)).toBe(true);
    expect(splitPanesAreUsable(351, 288)).toBe(false);
    expect(splitPanesAreUsable(352, 287)).toBe(false);
  });
});

describe("UI-06 profile field visibility", () => {
  it("hides empty optional schema fields until asked", () => {
    const definition = getBuiltinWorldProfileDefinition("category:locations");
    expect(definition).not.toBeNull();
    const profile = {
      ...emptyWorldProfile(),
      definitionId: "category:locations",
      values: { layout: "Invented layout" },
    };
    const hidden = visibleProfileFields(definition, profile, { climate: "Invented climate" }, false);
    const shown = visibleProfileFields(definition, profile, { climate: "Invented climate" }, true);
    expect(hidden.map((field) => field.key)).toEqual(["climate", "layout"]);
    expect(shown.length).toBeGreaterThan(hidden.length);
    expect(shown.some((field) => field.key === "atmosphere")).toBe(true);
  });
});

describe("UI-06 labels", () => {
  it("keeps existing workspace labels and adds split labels", () => {
    expect(REFERENCE_FORM.tabDocument).toBe("Document");
    expect(REFERENCE_FORM.tabProfile).toBe("Living World profile");
    expect(REFERENCE_FORM.onThisPage).toBe("On this page");
    expect(WORLD_PROFILE.editProfile).toBe("Edit Living World profile");
    expect(REFERENCE_FORM.splitView).toBe("Document and profile");
    expect(REFERENCE_FORM.splitResize).toBe("Resize document and profile panes");
    expect(CHARACTER_DEVELOPMENT.heading).toBe("Character profile");
  });
});

describe("UI-06 section navigator sync", () => {
  const headings = [
    { id: "overview", top: 0 },
    { id: "approach", top: 220 },
    { id: "closing", top: 640 },
  ];

  it("activates the heading nearest the scroll marker", () => {
    expect(resolveActiveHeadingId(headings, 0, 400, 900)).toBe("overview");
    expect(resolveActiveHeadingId(headings, 210, 400, 900)).toBe("approach");
  });

  it("activates a short final section at the bottom of the document", () => {
    expect(resolveActiveHeadingId(headings, 500, 400, 900)).toBe("closing");
  });
});

describe("UI-06 synthetic gallery fixtures", () => {
  it("keeps at least six character cards with mixed artwork", () => {
    expect(SAMPLE_CHARACTER_CARDS.length).toBeGreaterThanOrEqual(6);
    expect(SAMPLE_CHARACTER_CARDS.some((card) => card.imageSrc)).toBe(true);
    expect(SAMPLE_CHARACTER_CARDS.some((card) => !card.imageSrc)).toBe(true);
  });

  it("populates the live characterDevelopment schema without Living World fields", () => {
    const empty = emptyCharacterDevelopment();
    expect(SAMPLE_CHARACTER_PROFILE.foundation.occupation).not.toBe(empty.foundation.occupation);
    expect(SAMPLE_CHARACTER_PROFILE.capabilities.skills.length).toBeGreaterThan(0);
    expect(SAMPLE_CHARACTER_PROFILE.psychology.coreDesire.length).toBeGreaterThan(0);
  });
});
