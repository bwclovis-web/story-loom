import { describe, expect, it } from "vitest";
import type { RecordNavEntry } from "@/ui/navigation";
import {
  categoryLabel,
  filterWorldTitles,
  isWorldHubType,
  isWorldType,
  WORLD_HUB_TYPES,
  WORLD_TYPES,
  worldCounts,
  worldHref,
} from "@/ui/world";

const entry = (
  id: string,
  title: string,
  type: RecordNavEntry["type"],
  worldKind: RecordNavEntry["worldKind"] = null,
): RecordNavEntry => ({
  id,
  title,
  type,
  parentRecordId: null,
  position: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  worldKind,
});

const records = [
  entry("rec_a", "Ines Corrow", "character_dossier"),
  entry("rec_b", "Tide Courts", "worldbuilding"),
  entry("rec_c", "Calendar question", "canon_decision"),
  entry("rec_d", "Loose notes", "reference_note"),
  entry("rec_e", "Chapter 1", "manuscript_chapter"),
  entry("rec_f", "Outline", "chapter_outline"),
];

describe("world categories", () => {
  it("are exactly the World document types, with no invented place or magic types", () => {
    expect(WORLD_TYPES).toEqual([
      "character_dossier",
      "worldbuilding",
      "rules_glossary",
      "glossary_term",
      "research_note",
      "canon_decision",
      "continuity_note",
      "reference_note",
    ]);
    expect(WORLD_TYPES.map(categoryLabel)).toEqual([
      "Characters",
      "Worldbuilding",
      "Rules & glossary",
      "Glossary terms",
      "Research notes",
      "Decisions",
      "Continuity notes",
      "Reference notes",
    ]);
    expect(isWorldType("chapter_outline")).toBe(false);
    expect(isWorldType("places")).toBe(false);
    expect(isWorldType(null)).toBe(false);
    expect(WORLD_TYPES).toContain("glossary_term");
    expect(WORLD_HUB_TYPES).not.toContain("glossary_term");
    expect(isWorldHubType("glossary_term")).toBe(false);
    expect(isWorldHubType("worldbuilding")).toBe(true);
    expect(WORLD_HUB_TYPES).toEqual(WORLD_TYPES.filter((type) => type !== "glossary_term"));
  });

  it("counts only World records, including empty categories", () => {
    expect(worldCounts(records)).toEqual({
      all: 4,
      byType: {
        character_dossier: 1,
        worldbuilding: 1,
        rules_glossary: 0,
        glossary_term: 0,
        research_note: 0,
        canon_decision: 1,
        continuity_note: 0,
        reference_note: 1,
      },
    });
  });

  it("filters titles case-insensitively, within a category or across all World records", () => {
    expect(filterWorldTitles(records, "", null).map((r) => r.id)).toEqual(["rec_a", "rec_b", "rec_c", "rec_d"]);
    expect(filterWorldTitles(records, "", "worldbuilding").map((r) => r.id)).toEqual(["rec_b"]);
    expect(filterWorldTitles(records, "  CO ", null).map((r) => r.id)).toEqual(["rec_a", "rec_b"]);
    expect(filterWorldTitles(records, "chapter", null)).toEqual([]);
  });

  it("builds World page links", () => {
    expect(worldHref("prj_x")).toBe("/projects/prj_x/world");
    expect(worldHref("prj_x", { type: "canon_decision" })).toBe("/projects/prj_x/world?type=canon_decision");
    expect(worldHref("prj_x", { q: " salt & tide " })).toBe("/projects/prj_x/world?q=salt+%26+tide");
    expect(worldHref("prj_x", { list: true })).toBe("/projects/prj_x/world?list=1");
    expect(worldHref("prj_x", { category: "magic", subcategory: "rules", view: "cards" })).toBe(
      "/projects/prj_x/world?category=magic&subcategory=rules",
    );
    expect(worldHref("prj_x", { unclassified: true, scope: "series", sort: "title" })).toBe(
      "/projects/prj_x/world?unclassified=1&scope=series&sort=title",
    );
  });
});
