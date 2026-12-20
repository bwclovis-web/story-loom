import { describe, expect, it } from "vitest";
import { readCharacterDevelopment } from "@/domain/characterDevelopment";
import {
  addParticipantId,
  newRelationshipParticipantIds,
  otherCharacterChoices,
  relationshipParticipantChoices,
  removeParticipantId,
  uniqueParticipantIds,
} from "@/domain/characterParticipantCatalog";
import { referencePickerChoice } from "@/domain/referencePicker";

const nera = { id: "rec_nera_quill", label: "Nera Quill" };
const tomas = { id: "rec_tomas_reed", label: "Tomas Reed" };
const mira = { id: "rec_mira_solen", label: "Mira Solen" };
const shared = { id: "rec_shared_iven", label: "Iven Hale" };

describe("character relationship participant catalog", () => {
  it("includes the originating character and keeps other eligible characters", () => {
    const choices = relationshipParticipantChoices([nera, tomas, mira, shared]);
    expect(choices.map((row) => row.id)).toEqual([nera.id, tomas.id, mira.id, shared.id]);
  });

  it("seeds a new relationship arc with the originator exactly once", () => {
    expect(newRelationshipParticipantIds(nera.id)).toEqual([nera.id]);
    expect(newRelationshipParticipantIds("")).toEqual([]);
  });

  it("prevents duplicate participant identifiers", () => {
    expect(uniqueParticipantIds([nera.id, tomas.id, nera.id, "  ", tomas.id])).toEqual([nera.id, tomas.id]);
    expect(addParticipantId([nera.id], nera.id)).toEqual([nera.id]);
    expect(addParticipantId([nera.id], tomas.id)).toEqual([nera.id, tomas.id]);
    expect(removeParticipantId([nera.id, tomas.id, nera.id], nera.id)).toEqual([tomas.id]);
  });

  it("keeps variant foundations and other self-reference pickers excluding the originator", () => {
    expect(otherCharacterChoices([nera, tomas, shared], nera.id).map((row) => row.id)).toEqual([tomas.id, shared.id]);
    expect(referencePickerChoice(nera.id, [], nera.id)).toBe("self");
    expect(referencePickerChoice(tomas.id, [], nera.id)).toBe("selectable");
  });

  it("does not rewrite saved participant selections when reading an existing arc", () => {
    const read = readCharacterDevelopment({
      characterDevelopment: {
        version: 1,
        arcs: [
          {
            id: "arc_saved_pair",
            title: "Harbor watch",
            template: "relationship",
            participantRecordIds: [tomas.id, mira.id, tomas.id],
          },
        ],
      },
    });
    expect(read.profile.arcs[0]?.participantRecordIds).toEqual([tomas.id, mira.id]);
    expect(read.profile.arcs[0]?.template).toBe("relationship");
  });
});
