import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { emptyWorldProfile, readWorldProfile, withWorldProfile } from "@/domain/worldProfile";
import { saveWorldProfileOverlay } from "@/server/services/worldProfileUpgradeService";
import { getRecord, updateRecord } from "@/server/services/recordService";
import { getBuiltinWorldProfileDefinition } from "@/world/worldProfileRegistry";
import { withRecordTaxonomy } from "@/world/taxonomy";
import { createTestDb, IDS, seedProject, snapshotState, type TestDb } from "../helpers";

describe("LWP expansion collections — isolated preservation and round-trip", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  });
  afterEach(() => t.cleanup());

  it("does not rewrite existing records when built-in collections are present in definitions", async () => {
    const before = await snapshotState(t.db);
    const world = await getRecord(t.db, IDS.project, IDS.world);
    expect(getBuiltinWorldProfileDefinition("category:organizations")?.collections.map((c) => c.key)).toEqual([
      "offices",
    ]);
    const after = await snapshotState(t.db);
    expect(after.records).toEqual(before.records);
    expect(after.revisions).toEqual(before.revisions);
    expect(world.body).toBe("Archivists who preserve records in salt. Mara is a senior member.");
    expect(world.currentRevision).toBe(1);
    expect(readWorldProfile(world.fields).profile.collections).toEqual({});
  });

  it("saves an organizations profile without inventing office items, then round-trips saved offices", async () => {
    const original = await getRecord(t.db, IDS.project, IDS.world);
    const fields = withRecordTaxonomy(
      { kind: "organization", goal: "Keep the harbor" },
      { version: 1, primary: { category: "organizations", subcategory: "guilds" } },
    );
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.world,
      expectedRevision: original.currentRevision,
      fields: withWorldProfile(fields, {
        ...emptyWorldProfile(),
        definitionId: "category:organizations",
        values: { membership: "Journeymen and masters." },
      }),
    });

    const afterEmptySave = await getRecord(t.db, IDS.project, IDS.world);
    expect(afterEmptySave.body).toBe(original.body);
    expect(afterEmptySave.fields.goal).toBe("Keep the harbor");
    const emptyProfile = readWorldProfile(afterEmptySave.fields).profile;
    expect(emptyProfile.collections.offices).toBeUndefined();
    expect(emptyProfile.values.membership).toBe("Journeymen and masters.");

    await saveWorldProfileOverlay(t.db, {
      projectId: IDS.project,
      recordId: IDS.world,
      expectedRevision: afterEmptySave.currentRevision,
      profile: {
        ...emptyProfile,
        collections: {
          offices: [
            {
              id: "off_harbor_master",
              fields: {
                title: "Harbor master",
                holderRef: { recordId: IDS.dossier },
                note: "Keeps the quay open.",
              },
              approval: "draft",
              provenance: { origin: "author", note: "" },
            },
          ],
        },
      },
    });

    const saved = await getRecord(t.db, IDS.project, IDS.world);
    expect(saved.id).toBe(IDS.world);
    expect(saved.body).toBe(original.body);
    const profile = readWorldProfile(saved.fields).profile;
    expect(profile.collections.offices?.[0]?.id).toBe("off_harbor_master");
    expect(profile.collections.offices?.[0]?.fields.title).toBe("Harbor master");
    expect(profile.collections.offices?.[0]?.fields.holderRef).toEqual({ recordId: IDS.dossier });
    expect(profile.values.membership).toBe("Journeymen and masters.");
    expect(saved.fields.goal).toBe("Keep the harbor");
  });

  it("round-trips geography named features and keeps unknown stored collections", async () => {
    const original = await getRecord(t.db, IDS.project, IDS.world);
    await saveWorldProfileOverlay(t.db, {
      projectId: IDS.project,
      recordId: IDS.world,
      expectedRevision: original.currentRevision,
      profile: {
        ...emptyWorldProfile(),
        definitionId: "category:geography",
        values: { terrain: "Rocky cliffs." },
        collections: {
          namedFeatures: [
            {
              id: "nf_needle",
              fields: { name: "Needle Rock", note: "A tide-cut stack.", placeRef: { recordId: "rec_place_needle" } },
              approval: "draft",
              provenance: { origin: "author", note: "" },
            },
          ],
          legacyNotes: [
            {
              id: "leg_1",
              fields: { text: "Keep this." },
              approval: "draft",
              provenance: { origin: "author", note: "" },
            },
          ],
        },
      },
    });

    const saved = await getRecord(t.db, IDS.project, IDS.world);
    expect(saved.body).toBe(original.body);
    const profile = readWorldProfile(saved.fields).profile;
    expect(profile.values.terrain).toBe("Rocky cliffs.");
    expect(profile.collections.namedFeatures?.[0]?.fields.name).toBe("Needle Rock");
    expect(profile.collections.legacyNotes?.[0]?.id).toBe("leg_1");
  });
});
