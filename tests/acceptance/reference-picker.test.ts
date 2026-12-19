import { afterEach, describe, expect, it, vi } from "vitest";
import { createProject, createWorkspace } from "@/server/services/projectService";
import { createRecord } from "@/server/services/recordService";
import { listReferencePickerEntries, previewReferencePickerEntry } from "@/server/services/referencePickerService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { createTestDb, type TestDb } from "../helpers";

afterEach(() => {
  vi.unstubAllEnvs();
});

async function seedStandalone(db: TestDb["db"]) {
  const workspace = await createWorkspace(db, { id: "wsp_picker_solo", name: "Picker Solo" });
  const book = await createProject(db, { id: "prj_picker_solo", workspaceId: workspace.id, title: "Solo Ledger" });
  await createRecord(db, book.id, {
    recordId: "rec_picker_solo_harbor",
    type: "worldbuilding",
    title: "Solo Harbor",
    body: "A local quay.",
    fields: { aliases: ["Local Quay"], kind: "place" },
    authorityStatus: "draft",
  });
  return book;
}

async function seedSeries(db: TestDb["db"]) {
  vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
  const workspace = await createWorkspace(db, { id: "wsp_picker_series", name: "Picker Series" });
  const first = await createProject(db, { id: "prj_picker_one", workspaceId: workspace.id, title: "First Ledger" });
  const second = await createProject(db, { id: "prj_picker_two", workspaceId: workspace.id, title: "Second Ledger" });
  const series = await createSeries(db, { id: "ser_picker", workspaceId: workspace.id, name: "Picker Cycle" });
  await createSeriesMembership(db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
  await createSeriesMembership(db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });
  await createRecord(db, first.id, {
    recordId: "rec_picker_shared",
    type: "worldbuilding",
    title: "Shared Harbor",
    body: "A shared quay.",
    fields: { aliases: ["Shared Quay"] },
    authorityStatus: "draft",
    worldScope: "series",
  });
  await createRecord(db, first.id, {
    recordId: "rec_picker_local",
    type: "character_dossier",
    title: "Local Mara",
    body: "Stays in the first book.",
    fields: { name: "Local Mara" },
    authorityStatus: "draft",
    worldScope: "book",
  });
  await createRecord(db, second.id, {
    recordId: "rec_picker_second",
    type: "worldbuilding",
    title: "Second Light",
    body: "A lamp.",
    authorityStatus: "draft",
  });
  await createRecord(db, second.id, {
    recordId: "rec_picker_variant_north",
    type: "character_dossier",
    title: "Shared Harbor",
    body: "A northern keeper.",
    fields: { aliases: ["North"] },
    authorityStatus: "draft",
    worldScope: "book",
  });
  await createRecord(db, second.id, {
    recordId: "rec_picker_variant_south",
    type: "character_dossier",
    title: "Shared Harbor",
    body: "A southern keeper.",
    fields: { aliases: ["South"] },
    authorityStatus: "draft",
    worldScope: "book",
  });
  return { first, second };
}

describe("reference picker availability", () => {
  it("lists a standalone book and a project with no manuscript", async () => {
    const t = await createTestDb();
    try {
      const book = await seedStandalone(t.db);
      const listed = await listReferencePickerEntries(t.db, book.id);
      expect(listed.seriesMember).toBe(false);
      expect(listed.entries.map((entry) => entry.id)).toEqual(["rec_picker_solo_harbor"]);
      expect(listed.entries[0]?.availability).toBe("this-book");
      const preview = await previewReferencePickerEntry(t.db, book.id, "rec_picker_solo_harbor");
      expect(preview?.id).toBe("rec_picker_solo_harbor");
      expect(preview?.aliases).toContain("Local Quay");
    } finally {
      await t.cleanup();
    }
  });

  it("lists series-shared references and hides another book's local record", async () => {
    const t = await createTestDb();
    try {
      const { second } = await seedSeries(t.db);
      const listed = await listReferencePickerEntries(t.db, second.id);
      const ids = listed.entries.map((entry) => entry.id);
      expect(listed.seriesMember).toBe(true);
      expect(ids).toContain("rec_picker_shared");
      expect(ids).toContain("rec_picker_second");
      expect(ids).toContain("rec_picker_variant_north");
      expect(ids).toContain("rec_picker_variant_south");
      expect(ids).not.toContain("rec_picker_local");
      const sameTitle = listed.entries.filter((entry) => entry.title === "Shared Harbor").map((entry) => entry.id).sort();
      expect(sameTitle).toEqual(["rec_picker_shared", "rec_picker_variant_north", "rec_picker_variant_south"]);
      const shared = listed.entries.find((entry) => entry.id === "rec_picker_shared");
      expect(shared?.availability).toBe("series");
      expect(shared?.homeLabel).toBe("First Ledger");
      expect(shared?.aliases).toContain("Shared Quay");
      expect(await previewReferencePickerEntry(t.db, second.id, "rec_picker_local")).toBeNull();
      expect(await previewReferencePickerEntry(t.db, second.id, "rec_picker_shared")).toMatchObject({
        id: "rec_picker_shared",
        title: "Shared Harbor",
      });
      const characters = await listReferencePickerEntries(t.db, second.id, ["character_dossier"]);
      expect(characters.entries.every((entry) => entry.type === "character_dossier")).toBe(true);
      expect(characters.entries.map((entry) => entry.id)).not.toContain("rec_picker_shared");
    } finally {
      await t.cleanup();
    }
  });

  it("hides a former sibling's shared reference after membership ends", async () => {
    const t = await createTestDb();
    try {
      const { first, second } = await seedSeries(t.db);
      await t.db.seriesMembership.delete({ where: { projectId: first.id } });
      const listed = await listReferencePickerEntries(t.db, second.id);
      expect(listed.entries.map((entry) => entry.id)).not.toContain("rec_picker_shared");
      expect(await previewReferencePickerEntry(t.db, second.id, "rec_picker_shared")).toBeNull();
      const home = await listReferencePickerEntries(t.db, first.id);
      expect(home.entries.map((entry) => entry.id)).toContain("rec_picker_shared");
    } finally {
      await t.cleanup();
    }
  });
});
