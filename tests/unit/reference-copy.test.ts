import { describe, expect, it } from "vitest";
import {
  collectStructuredReferenceIds,
  decodeReferenceCopyProvenance,
  encodeReferenceCopyProvenance,
  isCopyableWorldReferenceType,
} from "@/domain/referenceCopy";

describe("reference copy domain", () => {
  it("round-trips provenance without a schema field", () => {
    const encoded = encodeReferenceCopyProvenance({
      sourceProjectId: "prj_source",
      sourceRecordId: "rec_source",
      sourceRevision: 4,
      sourceAuthorityStatus: "approved",
      sourceTitle: "Harbor Bell",
      destinationProjectId: "prj_dest",
      copiedAt: "2026-12-20T14:00:00.000Z",
    });
    expect(decodeReferenceCopyProvenance(encoded)).toEqual({
      sourceProjectId: "prj_source",
      sourceRecordId: "rec_source",
      sourceRevision: 4,
      sourceAuthorityStatus: "approved",
      sourceTitle: "Harbor Bell",
      destinationProjectId: "prj_dest",
      copiedAt: "2026-12-20T14:00:00.000Z",
    });
  });

  it("collects structured record and relation identifiers", () => {
    const ids = collectStructuredReferenceIds({
      aliases: ["Bell"],
      characterDevelopment: {
        arcs: [
          {
            participantRecordIds: ["rec_a", "rec_b"],
            relationId: "rel_watch",
            perceptions: [{ recordId: "rec_a", feeling: "steady", belief: "held" }],
          },
        ],
      },
      worldProfile: { home: { recordId: "rec_place" } },
    });
    expect(ids.recordIds).toEqual(["rec_a", "rec_b", "rec_place"]);
    expect(ids.relationIds).toEqual(["rel_watch"]);
  });

  it("allows World references and refuses manuscript types", () => {
    expect(isCopyableWorldReferenceType("character_dossier")).toBe(true);
    expect(isCopyableWorldReferenceType("worldbuilding")).toBe(true);
    expect(isCopyableWorldReferenceType("manuscript_chapter")).toBe(false);
    expect(isCopyableWorldReferenceType("manuscript_scene")).toBe(false);
    expect(isCopyableWorldReferenceType("glossary_term")).toBe(false);
    expect(isCopyableWorldReferenceType("rules_glossary")).toBe(true);
  });
});
