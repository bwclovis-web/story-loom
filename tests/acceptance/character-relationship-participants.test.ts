import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyCharacterDevelopment, readCharacterDevelopment, type DevelopmentArc } from "@/domain/characterDevelopment";
import { loadCharacterDevelopment, loadSeriesDevelopment, saveCharacterDevelopment } from "@/server/services/characterDevelopmentService";
import { MutationRejectedError } from "@/server/services/errors";
import { createProject, createWorkspace } from "@/server/services/projectService";
import { addRecordRelation } from "@/server/services/recordRelationService";
import { createRecord, getRecord } from "@/server/services/recordService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { createTestDb, type TestDb } from "../helpers";

const NERA = "rec_part_nera_quill";
const TOMAS = "rec_part_tomas_reed";
const MIRA = "rec_part_mira_solen";
const SHARED = "rec_part_iven_hale";

function relationshipArc(partial: Partial<DevelopmentArc> & Pick<DevelopmentArc, "id" | "title" | "participantRecordIds">): DevelopmentArc {
  return {
    description: "",
    template: "relationship",
    approval: "draft",
    movement: "progressing",
    scope: "series",
    bookProjectId: null,
    parentArcId: null,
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
    milestones: [],
    ...partial,
  };
}

describe("character profile relationship participants", () => {
  let t: TestDb;
  let projectId: string;

  beforeEach(async () => {
    t = await createTestDb();
    const workspace = await createWorkspace(t.db, { name: "Participant Press" });
    const project = await createProject(t.db, { workspaceId: workspace.id, title: "Harbor Ledger" });
    projectId = project.id;
    await createRecord(t.db, projectId, {
      recordId: NERA,
      type: "character_dossier",
      title: "Nera Quill",
      body: "Keeps the quay ledger.",
      fields: { name: "Nera Quill" },
      authorityStatus: "draft",
    });
    await createRecord(t.db, projectId, {
      recordId: TOMAS,
      type: "character_dossier",
      title: "Tomas Reed",
      body: "Runs the ferry.",
      fields: { name: "Tomas Reed" },
      authorityStatus: "draft",
    });
    await createRecord(t.db, projectId, {
      recordId: MIRA,
      type: "character_dossier",
      title: "Mira Solen",
      body: "Keeps the night watch.",
      fields: { name: "Mira Solen" },
      authorityStatus: "draft",
    });
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await t.cleanup();
  });

  it("lists the originating character with the other same-book characters", async () => {
    const overview = await loadSeriesDevelopment(t.db, projectId);
    expect(overview.characters.map((row) => row.id).sort()).toEqual([MIRA, NERA, TOMAS].sort());
  });

  it("saves two-character and three-character relationship arcs and reloads them", async () => {
    const profile = emptyCharacterDevelopment();
    profile.arcs = [
      relationshipArc({
        id: "arc_nera_tomas",
        title: "Ferry pact",
        participantRecordIds: [NERA, TOMAS],
      }),
      relationshipArc({
        id: "arc_nera_watch",
        title: "Night watch",
        participantRecordIds: [NERA, TOMAS, MIRA],
      }),
    ];
    await saveCharacterDevelopment(t.db, projectId, {
      recordId: NERA,
      expectedRevision: 1,
      profile,
    });
    const loaded = await loadCharacterDevelopment(t.db, projectId, NERA);
    expect(loaded.profile.arcs.map((arc) => arc.participantRecordIds)).toEqual([
      [NERA, TOMAS],
      [NERA, TOMAS, MIRA],
    ]);
    expect(loaded.profile.arcs.every((arc) => arc.participantRecordIds.filter((id) => id === NERA).length === 1)).toBe(true);
  });

  it("leaves an existing saved arc unchanged when it does not include the originator", async () => {
    const profile = emptyCharacterDevelopment();
    profile.arcs = [
      relationshipArc({
        id: "arc_existing_pair",
        title: "Older pairing",
        template: "positive_change",
        participantRecordIds: [TOMAS, MIRA],
      }),
    ];
    await saveCharacterDevelopment(t.db, projectId, {
      recordId: NERA,
      expectedRevision: 1,
      profile,
    });
    const before = await getRecord(t.db, projectId, NERA);
    const loaded = await loadCharacterDevelopment(t.db, projectId, NERA);
    expect(loaded.profile.arcs).toHaveLength(1);
    expect(loaded.profile.arcs[0]?.id).toBe("arc_existing_pair");
    expect(loaded.profile.arcs[0]?.template).toBe("positive_change");
    expect(loaded.profile.arcs[0]?.participantRecordIds).toEqual([TOMAS, MIRA]);
    const after = await getRecord(t.db, projectId, NERA);
    expect(after.currentRevision).toBe(before.currentRevision);
    expect(after.fields.characterDevelopment).toEqual(before.fields.characterDevelopment);
  });

  it("collapses duplicate participant identifiers on save and reload", async () => {
    const profile = emptyCharacterDevelopment();
    profile.arcs = [
      relationshipArc({
        id: "arc_dupes",
        title: "Repeated names",
        participantRecordIds: [NERA, TOMAS, NERA, TOMAS],
      }),
    ];
    await saveCharacterDevelopment(t.db, projectId, {
      recordId: NERA,
      expectedRevision: 1,
      profile,
    });
    const dossier = await getRecord(t.db, projectId, NERA);
    const read = readCharacterDevelopment(dossier.fields);
    expect(read.profile.arcs[0]?.participantRecordIds).toEqual([NERA, TOMAS]);
  });

  it("lists an eligible series-shared character beside the originating character", async () => {
    vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
    const home = await t.db.project.findUniqueOrThrow({ where: { id: projectId } });
    const sibling = await createProject(t.db, { workspaceId: home.workspaceId, title: "Second Ledger" });
    const series = await createSeries(t.db, { workspaceId: home.workspaceId, name: "Harbor Books" });
    await createSeriesMembership(t.db, { seriesId: series.id, projectId, seriesPosition: 1 });
    await createSeriesMembership(t.db, { seriesId: series.id, projectId: sibling.id, seriesPosition: 2 });
    await createRecord(t.db, sibling.id, {
      recordId: SHARED,
      type: "character_dossier",
      title: "Iven Hale",
      body: "Shared cartographer.",
      fields: { name: "Iven Hale" },
      authorityStatus: "draft",
    });
    await t.db.record.update({ where: { id: SHARED }, data: { worldScope: "series" } });

    const overview = await loadSeriesDevelopment(t.db, projectId);
    expect(overview.characters.map((row) => row.id)).toEqual(expect.arrayContaining([NERA, TOMAS, MIRA, SHARED]));
  });

  it("refuses a variant foundation that points at the same character", async () => {
    const profile = emptyCharacterDevelopment();
    profile.variant = {
      foundationRecordId: NERA,
      inheritedKeys: [],
      relationshipKind: "other",
      relationshipLabel: "",
    };
    await expect(
      saveCharacterDevelopment(t.db, projectId, {
        recordId: NERA,
        expectedRevision: 1,
        profile,
      }),
    ).rejects.toBeInstanceOf(MutationRejectedError);
    const dossier = await getRecord(t.db, projectId, NERA);
    expect(dossier.currentRevision).toBe(1);
    expect(dossier.fields.characterDevelopment).toBeUndefined();
  });

  it("continues to prohibit a binary relationship from linking a record to itself", async () => {
    await expect(
      addRecordRelation(t.db, projectId, {
        fromRecordId: NERA,
        toRecordId: NERA,
        kind: "sibling_of",
      }),
    ).rejects.toBeInstanceOf(MutationRejectedError);
  });
});
