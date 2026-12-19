import { describe, expect, it } from "vitest";
import {
  filterReferencePickerEntries,
  referencePickerChoice,
  referencePickerMatches,
  type ReferencePickerEntry,
} from "@/domain/referencePicker";

const harbor: ReferencePickerEntry = {
  id: "rec_picker_harbor",
  title: "North Harbor",
  type: "worldbuilding",
  typeLabel: "Worldbuilding",
  category: "Locations",
  aliases: ["The Quay"],
  availability: "this-book",
  homeLabel: null,
  excerpt: "A quay.",
};

const mara: ReferencePickerEntry = {
  id: "rec_picker_mara",
  title: "North Harbor",
  type: "character_dossier",
  typeLabel: "Character dossier",
  category: "Characters",
  aliases: ["Mara"],
  availability: "series",
  homeLabel: "First Ledger",
  excerpt: "Keeper.",
};

describe("reference picker matching", () => {
  it("matches title, alias, and category", () => {
    expect(referencePickerMatches(harbor, "harbor")).toBe(true);
    expect(referencePickerMatches(harbor, "quay")).toBe(true);
    expect(referencePickerMatches(harbor, "locations")).toBe(true);
    expect(referencePickerMatches(harbor, "missing")).toBe(false);
  });

  it("keeps same-titled records distinct and filters by type", () => {
    const rows = filterReferencePickerEntries([harbor, mara], "north harbor", "all");
    expect(rows.map((row) => row.id)).toEqual(["rec_picker_harbor", "rec_picker_mara"]);
    expect(filterReferencePickerEntries([harbor, mara], "", "character_dossier").map((row) => row.id)).toEqual([
      "rec_picker_mara",
    ]);
  });

  it("blocks a linked id and the current record", () => {
    expect(referencePickerChoice(harbor.id, [harbor.id])).toBe("already-linked");
    expect(referencePickerChoice(harbor.id, [], harbor.id)).toBe("self");
    expect(referencePickerChoice(mara.id, [harbor.id], harbor.id)).toBe("selectable");
  });

  it("keeps only the types a caller allows", () => {
    const allowed = new Set(["character_dossier"]);
    const rows = [harbor, mara].filter((entry) => allowed.has(entry.type));
    expect(filterReferencePickerEntries(rows, "", "all").map((row) => row.id)).toEqual(["rec_picker_mara"]);
  });
});
