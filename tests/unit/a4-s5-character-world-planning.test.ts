import { describe, expect, it } from "vitest";
import { emptyBookState, emptyCharacterDevelopment, emptySeriesPlan } from "@/domain/characterDevelopment";
import { emptyWorldProfile, type WorldFieldHistoryChange } from "@/domain/worldProfile";
import {
  assembleCharacterWorldPlanningInspection,
  beatHref,
  beatsWithLinkedMilestones,
} from "@/weave/characterWorldPlanningInspection";

function ordinaryProfile() {
  const profile = emptyCharacterDevelopment();
  profile.seriesPlan = {
    ...emptySeriesPlan(),
    overallArc: "Learns to share the harbor ledger.",
    approval: "approved",
  };
  profile.arcs = [
    {
      id: "arc_ordinary",
      title: "Harbor trust",
      description: "Intended later trust.",
      template: "positive_change",
      approval: "approved",
      movement: "progressing",
      scope: "series",
      bookProjectId: null,
      parentArcId: null,
      participantRecordIds: [],
      relationId: null,
      perceptions: [],
      startingState: "",
      desiredOutcome: "",
      startingBelief: "",
      emergingTruth: "",
      internalConflict: "",
      externalConflict: "",
      stakes: "",
      notes: "",
      milestones: [
        {
          id: "mile_linked",
          title: "Shares the ledger",
          summary: "Planned turning point.",
          status: "planned",
          kind: "turning_point",
          bookProjectId: "prj_unit",
          chapterRecordId: null,
          sceneRecordId: null,
          passageExcerpt: "FIXTURE-PASSAGE-SHOULD-STAY-OFF-INSPECTION",
          passageRevision: null,
          passageHash: null,
          storyEventId: null,
          weaveBeatId: "beat_harbor",
          referenceRecordId: null,
          notes: "",
        },
      ],
    },
  ];
  profile.bookStates = [
    {
      ...emptyBookState("prj_unit"),
      externalGoal: "Keep the guild ledger dry.",
    },
  ];
  profile.stateChanges = [
    {
      id: "state_planned",
      facet: "belief",
      presence: "set",
      text: "The guild can be trusted.",
      approval: "approved",
      planned: true,
      bookProjectId: "prj_unit",
      storyEventId: null,
      chapterRecordId: null,
      sceneRecordId: null,
      sequence: null,
      note: "",
      supersedesId: null,
      correctionNote: "",
      correctedAt: null,
    },
  ];
  profile.knowledge = [
    {
      id: "know_secret",
      kind: "secret",
      statement: "KNOWLEDGE-SHOULD-STAY-OFF",
      approval: "draft",
      planned: true,
      bookProjectId: "prj_unit",
      fromStoryEventId: null,
      untilStoryEventId: null,
      sceneRecordId: null,
      holder: "character",
      aiVisibility: "omit",
      establishedFactId: null,
      provenance: { origin: "author", note: "" },
    },
  ];
  return profile;
}

describe("A4-S5 character and world planning assembler", () => {
  it("labels approved series plans as intention and omits variant and knowledge rows", () => {
    const ordinary = ordinaryProfile();
    const variant = emptyCharacterDevelopment();
    variant.variant = {
      foundationRecordId: "rec_ordinary",
      inheritedKeys: [],
      relationshipKind: "other",
      relationshipLabel: "",
    };
    variant.seriesPlan = { ...emptySeriesPlan(), overallArc: "VARIANT-PLAN-SHOULD-STAY-OFF", approval: "approved" };

    const world = emptyWorldProfile();
    world.fieldHistory = [
      {
        id: "wfh_planned",
        fieldPath: "summary",
        definitionId: null,
        storage: "summary",
        presence: "set",
        value: "Harbor lights stay planned.",
        approval: "draft",
        planned: true,
        provenance: { origin: "author", note: "" },
        bookProjectId: "prj_unit",
        storyEventId: null,
        chapterRecordId: null,
        sceneRecordId: null,
        sequence: null,
        worldScope: "book",
        note: "Intention only.",
        supersedesId: null,
        correctionNote: "",
        correctedAt: null,
      },
    ];

    const inspection = assembleCharacterWorldPlanningInspection({
      projectId: "prj_unit",
      omittedVariantCount: 1,
      characters: [
        { id: "rec_ordinary", title: "Mara", homeProjectId: "prj_unit", profile: ordinary },
        { id: "rec_variant", title: "Mara variant", homeProjectId: "prj_unit", profile: variant },
      ],
      beats: [
        {
          id: "beat_harbor",
          title: "Harbor intention",
          gridId: "grid_original",
          gridTitle: "Original harbor",
          projectId: "prj_unit",
          projectTitle: "Harbor Book",
        },
      ],
      worldRecords: [
        {
          id: "rec_guild",
          title: "Salt Guild",
          type: "worldbuilding",
          typeLabel: "Worldbuilding",
          homeProjectId: "prj_unit",
          profile: world,
        },
      ],
      plannedEvents: [{ id: "evt_planned", title: "Lantern Hour" }],
    });

    expect(inspection.characters).toHaveLength(1);
    expect(inspection.characters[0]?.id).toBe("rec_ordinary");
    expect(inspection.characters[0]?.seriesPlan.intention).toBe(true);
    expect(inspection.characters[0]?.seriesPlan.approval).toBe("approved");
    expect(inspection.characters[0]?.arcs[0]?.intention).toBe(true);
    expect(inspection.characters[0]?.arcs[0]?.milestones[0]?.intention).toBe(true);
    expect(inspection.characters[0]?.arcs[0]?.milestones[0]?.beat?.href).toBe(
      beatHref("prj_unit", "grid_original", "beat_harbor"),
    );
    expect(inspection.characters[0]?.plannedState[0]?.intention).toBe(true);
    expect(inspection.beats[0]?.milestones[0]?.milestoneId).toBe("mile_linked");
    expect(inspection.worldRecords[0]?.plannedHistory[0]?.planned).toBe(true);
    expect(inspection.worldRecords[0]?.plannedHistory[0]?.realized).toBe(false);
    expect(beatsWithLinkedMilestones(inspection, new Set(["beat_harbor"]))).toHaveLength(1);

    const serialized = JSON.stringify(inspection);
    expect(serialized).not.toContain("VARIANT-PLAN-SHOULD-STAY-OFF");
    expect(serialized).not.toContain("KNOWLEDGE-SHOULD-STAY-OFF");
    expect(serialized).not.toContain("FIXTURE-PASSAGE-SHOULD-STAY-OFF-INSPECTION");
    expect(serialized).not.toContain("Established profile");
  });

  it("keeps series-scoped world history on a sibling book and hides the home book's book-scoped history", () => {
    const historyChange = (
      partial: Pick<WorldFieldHistoryChange, "id" | "value" | "planned" | "approval" | "worldScope" | "bookProjectId">,
    ): WorldFieldHistoryChange => ({
      fieldPath: "summary",
      definitionId: null,
      storage: "summary",
      presence: "set",
      provenance: { origin: "author", note: "" },
      storyEventId: null,
      chapterRecordId: null,
      sceneRecordId: null,
      sequence: null,
      note: "",
      supersedesId: null,
      correctionNote: "",
      correctedAt: null,
      ...partial,
    });

    const world = emptyWorldProfile();
    world.fieldHistory = [
      historyChange({
        id: "wfh_series_planned",
        value: "SERIES-PLANNED-VISIBLE",
        planned: true,
        approval: "draft",
        worldScope: "series",
        bookProjectId: "prj_home",
      }),
      historyChange({
        id: "wfh_series_realized",
        value: "SERIES-REALIZED-VISIBLE",
        planned: false,
        approval: "approved",
        worldScope: "series",
        bookProjectId: "prj_home",
      }),
      historyChange({
        id: "wfh_home_planned",
        value: "HOME-BOOK-PLANNED-HIDDEN",
        planned: true,
        approval: "draft",
        worldScope: "book",
        bookProjectId: "prj_home",
      }),
      historyChange({
        id: "wfh_home_realized",
        value: "HOME-BOOK-REALIZED-HIDDEN",
        planned: false,
        approval: "approved",
        worldScope: "book",
        bookProjectId: "prj_home",
      }),
    ];

    const sibling = assembleCharacterWorldPlanningInspection({
      projectId: "prj_sibling",
      omittedVariantCount: 0,
      characters: [],
      beats: [],
      worldRecords: [
        {
          id: "rec_shared_guild",
          title: "Salt Guild",
          type: "worldbuilding",
          typeLabel: "Worldbuilding",
          homeProjectId: "prj_home",
          profile: world,
        },
      ],
      plannedEvents: [],
    });

    const siblingHistory = sibling.worldRecords[0];
    expect(siblingHistory?.plannedHistory.map((row) => row.valueText)).toEqual(["SERIES-PLANNED-VISIBLE"]);
    expect(siblingHistory?.realizedHistory.map((row) => row.valueText)).toEqual(["SERIES-REALIZED-VISIBLE"]);
    const siblingSerialized = JSON.stringify(sibling);
    expect(siblingSerialized).toContain("SERIES-PLANNED-VISIBLE");
    expect(siblingSerialized).toContain("SERIES-REALIZED-VISIBLE");
    expect(siblingSerialized).not.toContain("HOME-BOOK-PLANNED-HIDDEN");
    expect(siblingSerialized).not.toContain("HOME-BOOK-REALIZED-HIDDEN");

    const home = assembleCharacterWorldPlanningInspection({
      projectId: "prj_home",
      omittedVariantCount: 0,
      characters: [],
      beats: [],
      worldRecords: [
        {
          id: "rec_shared_guild",
          title: "Salt Guild",
          type: "worldbuilding",
          typeLabel: "Worldbuilding",
          homeProjectId: "prj_home",
          profile: world,
        },
      ],
      plannedEvents: [],
    });
    const homeSerialized = JSON.stringify(home);
    expect(homeSerialized).toContain("HOME-BOOK-PLANNED-HIDDEN");
    expect(homeSerialized).toContain("HOME-BOOK-REALIZED-HIDDEN");
  });

  it("keeps realized state to unplanned approved rows that are not superseded", () => {
    const profile = emptyCharacterDevelopment();
    profile.stateChanges = [
      {
        id: "state_planned",
        facet: "belief",
        presence: "set",
        text: "PLANNED-STATE",
        approval: "approved",
        planned: true,
        bookProjectId: "prj_unit",
        storyEventId: null,
        chapterRecordId: null,
        sceneRecordId: null,
        sequence: null,
        note: "",
        supersedesId: null,
        correctionNote: "",
        correctedAt: null,
      },
      {
        id: "state_draft",
        facet: "motivation",
        presence: "set",
        text: "DRAFT-UNPLANNED",
        approval: "draft",
        planned: false,
        bookProjectId: "prj_unit",
        storyEventId: null,
        chapterRecordId: null,
        sceneRecordId: null,
        sequence: null,
        note: "",
        supersedesId: null,
        correctionNote: "",
        correctedAt: null,
      },
      {
        id: "state_old",
        facet: "emotion",
        presence: "set",
        text: "SUPERSEDED-UNPLANNED",
        approval: "superseded",
        planned: false,
        bookProjectId: "prj_unit",
        storyEventId: null,
        chapterRecordId: null,
        sceneRecordId: null,
        sequence: null,
        note: "",
        supersedesId: null,
        correctionNote: "",
        correctedAt: "2026-12-22T00:00:00.000Z",
      },
      {
        id: "state_realized",
        facet: "emotion",
        presence: "set",
        text: "REALIZED-UNPLANNED",
        approval: "approved",
        planned: false,
        bookProjectId: "prj_unit",
        storyEventId: null,
        chapterRecordId: null,
        sceneRecordId: null,
        sequence: null,
        note: "",
        supersedesId: "state_old",
        correctionNote: "",
        correctedAt: null,
      },
    ];

    const inspection = assembleCharacterWorldPlanningInspection({
      projectId: "prj_unit",
      omittedVariantCount: 0,
      characters: [{ id: "rec_ordinary", title: "Mara", homeProjectId: "prj_unit", profile }],
      beats: [],
      worldRecords: [],
      plannedEvents: [],
      books: [{ projectId: "prj_unit", title: "Harbor Book" }],
    });

    const character = inspection.characters[0];
    expect(character?.plannedState.map((row) => row.text)).toEqual(["PLANNED-STATE"]);
    expect(character?.realizedState.map((row) => row.text)).toEqual(["REALIZED-UNPLANNED"]);
    expect(character?.otherUnplannedState.map((row) => ({ text: row.text, approval: row.approval }))).toEqual([
      { text: "DRAFT-UNPLANNED", approval: "draft" },
      { text: "SUPERSEDED-UNPLANNED", approval: "superseded" },
    ]);
    expect(character?.bookStates).toEqual([]);
  });

  it("shows a stored book title when the inspection already has one", () => {
    const profile = ordinaryProfile();
    const inspection = assembleCharacterWorldPlanningInspection({
      projectId: "prj_unit",
      omittedVariantCount: 0,
      characters: [{ id: "rec_ordinary", title: "Mara", homeProjectId: "prj_unit", profile }],
      beats: [],
      worldRecords: [],
      plannedEvents: [],
      books: [{ projectId: "prj_unit", title: "Harbor Book" }],
    });
    expect(inspection.characters[0]?.bookStates[0]?.title).toBe("Harbor Book");
    expect(inspection.characters[0]?.bookStates[0]?.projectId).toBe("prj_unit");

    const untitled = assembleCharacterWorldPlanningInspection({
      projectId: "prj_unit",
      omittedVariantCount: 0,
      characters: [{ id: "rec_ordinary", title: "Mara", homeProjectId: "prj_unit", profile }],
      beats: [],
      worldRecords: [],
      plannedEvents: [],
    });
    expect(untitled.characters[0]?.bookStates[0]?.title).toBeNull();
    expect(untitled.characters[0]?.bookStates[0]?.projectId).toBe("prj_unit");
  });
});
