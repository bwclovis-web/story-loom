import { describe, expect, it } from "vitest";
import {
  REFERENCE_TEMPLATES,
  referenceTemplate,
  reviewTemplateMapping,
  scaffoldBody,
} from "@/world/referenceTemplates";

const place = referenceTemplate("place");

describe("World original outlines", () => {
  it("keeps Character plus the eight worldbuilding outlines, then adds category and type outlines", () => {
    expect(REFERENCE_TEMPLATES.slice(0, 9).map((template) => template.label)).toEqual([
      "Character",
      "Place",
      "Religion",
      "Culture",
      "Organization",
      "Species",
      "Magic system",
      "Object",
      "Language",
    ]);
    expect(REFERENCE_TEMPLATES.map((template) => template.key)).toEqual(
      expect.arrayContaining([
        "category:geography",
        "category:locations",
        "category:organizations",
        "category:peoples",
        "category:magic",
        "economy:professions",
        "rules_glossary",
      ]),
    );
    for (const template of REFERENCE_TEMPLATES) {
      if (template.key === "character") continue;
      expect(template.sections[0]).toBe("Overview");
      expect(template.sections[template.sections.length - 1]).toBe("Open questions");
    }
  });

  it("keeps freeform text, unknown headings, and status tags, and only appends missing headings", () => {
    const body = "Harbour note, left as written.\n\n## Geography [APPROVED FRAMEWORK]\n\nWhite salt.\n\n## Customs of the quay\n\nBells at dusk.\n";
    const mapping = reviewTemplateMapping(place, body, ["tide", "customNote"]);
    expect(mapping.proposedBody.startsWith(body)).toBe(true);
    expect(mapping.proposedBody).toContain("## Geography [APPROVED FRAMEWORK]");
    expect(mapping.proposedBody).toContain("## Customs of the quay");
    expect(mapping.matched.map((item) => item.heading)).toEqual(["Geography [APPROVED FRAMEWORK]"]);
    expect(mapping.keptHeadings).toEqual(["Customs of the quay"]);
    expect(mapping.freeformKept).toBe(true);
    expect(mapping.missing).toContain("Overview");
    expect(mapping.missing).not.toContain("Geography");
    expect(mapping.fieldKeys).toEqual(["tide", "customNote"]);
    expect(mapping.changesBody).toBe(true);
    const again = reviewTemplateMapping(place, mapping.proposedBody, mapping.fieldKeys);
    expect(again.changesBody).toBe(false);
    expect(again.proposedBody).toBe(mapping.proposedBody);
  });

  it("does not treat a near heading as a match", () => {
    const mapping = reviewTemplateMapping(place, "## Over view\n\nStill free.\n", []);
    expect(mapping.keptHeadings).toEqual(["Over view"]);
    expect(mapping.missing).toContain("Overview");
  });

  it("seeds an empty document with headings only", () => {
    const mapping = reviewTemplateMapping(referenceTemplate("language"), "", ["script"]);
    expect(mapping.proposedBody).toBe(scaffoldBody(referenceTemplate("language")));
    expect(mapping.fieldKeys).toEqual(["script"]);
    expect(mapping.freeformKept).toBe(false);
  });

  it("previews a category outline without rewriting existing prose or status tags", () => {
    const geography = referenceTemplate("category:geography");
    const body = "Salt flats, left as written.\n\n## Climate [APPROVED FRAMEWORK]\n\nDry summers.\n";
    const mapping = reviewTemplateMapping(geography, body, ["climate"]);
    expect(mapping.proposedBody.startsWith(body)).toBe(true);
    expect(mapping.matched.map((item) => item.heading)).toEqual(["Climate [APPROVED FRAMEWORK]"]);
    expect(mapping.missing).toContain("Overview");
    expect(mapping.missing).toContain("Open questions");
    expect(mapping.fieldKeys).toEqual(["climate"]);
    expect(mapping.changesBody).toBe(true);
  });
});
