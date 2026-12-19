import { afterEach, describe, expect, it, vi } from "vitest";
import { MutationRejectedError } from "@/server/services/errors";
import { createProject, createWorkspace } from "@/server/services/projectService";
import { createRecord, getRecord } from "@/server/services/recordService";
import {
  addExplicitReferenceLink,
  listExplicitLinksForRecord,
  removeExplicitReferenceLink,
} from "@/server/services/referenceConnectivityService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { createTestDb, IDS, seedProject, type TestDb } from "../helpers";

afterEach(() => {
  vi.unstubAllEnvs();
});

async function seedStandaloneWorld(db: TestDb["db"]) {
  const workspace = await createWorkspace(db, { id: "wsp_link_solo", name: "Link Solo" });
  const book = await createProject(db, { id: "prj_link_solo", workspaceId: workspace.id, title: "Solo Ledger" });
  await createRecord(db, book.id, {
    recordId: "rec_link_mara",
    type: "character_dossier",
    title: "Solo Mara",
    body: "A keeper.",
    fields: { name: "Solo Mara" },
    authorityStatus: "draft",
  });
  await createRecord(db, book.id, {
    recordId: "rec_link_quay",
    type: "worldbuilding",
    title: "Solo Quay",
    body: "A quay.",
    fields: { kind: "place", name: "Solo Quay" },
    authorityStatus: "draft",
  });
  await createRecord(db, book.id, {
    recordId: "rec_link_note",
    type: "research_note",
    title: "Tide notes",
    body: "Observed tides.",
    authorityStatus: "draft",
  });
  return book;
}

describe("persistent reference connectivity", () => {
  it("links eligible records in a book with no manuscript and lists both directions", async () => {
    const t = await createTestDb();
    try {
      const book = await seedStandaloneWorld(t.db);
      await addExplicitReferenceLink(t.db, book.id, "rec_link_mara", "rec_link_quay");
      const fromMara = await listExplicitLinksForRecord(t.db, book.id, "rec_link_mara");
      const fromQuay = await listExplicitLinksForRecord(t.db, book.id, "rec_link_quay");
      expect(fromMara.outgoing).toHaveLength(1);
      expect(fromMara.outgoing[0]).toMatchObject({
        otherRecordId: "rec_link_quay",
        title: "Solo Quay",
        store: "record_relation",
        kindLabel: "Linked",
        availability: "this-book",
      });
      expect(fromMara.outgoing[0]?.href).toContain("rec_link_quay");
      expect(fromQuay.incoming).toHaveLength(1);
      expect(fromQuay.incoming[0]?.otherRecordId).toBe("rec_link_mara");
    } finally {
      await t.cleanup();
    }
  });

  it("refuses a duplicate link and a deferred reference type", async () => {
    const t = await createTestDb();
    try {
      const book = await seedStandaloneWorld(t.db);
      await addExplicitReferenceLink(t.db, book.id, "rec_link_mara", "rec_link_quay");
      await expect(addExplicitReferenceLink(t.db, book.id, "rec_link_mara", "rec_link_quay")).rejects.toBeInstanceOf(
        MutationRejectedError,
      );
      await expect(addExplicitReferenceLink(t.db, book.id, "rec_link_note", "rec_link_quay")).rejects.toBeInstanceOf(
        MutationRejectedError,
      );
      await expect(addExplicitReferenceLink(t.db, book.id, "rec_link_mara", "rec_link_note")).rejects.toBeInstanceOf(
        MutationRejectedError,
      );
    } finally {
      await t.cleanup();
    }
  });

  it("removes an explicit link without deleting either record", async () => {
    const t = await createTestDb();
    try {
      const book = await seedStandaloneWorld(t.db);
      await addExplicitReferenceLink(t.db, book.id, "rec_link_mara", "rec_link_quay");
      const listed = await listExplicitLinksForRecord(t.db, book.id, "rec_link_mara");
      const link = listed.outgoing[0];
      expect(link).toBeTruthy();
      await removeExplicitReferenceLink(t.db, book.id, {
        store: link!.store,
        linkId: link!.id,
        fromRecordId: "rec_link_mara",
        toRecordId: "rec_link_quay",
      });
      expect((await listExplicitLinksForRecord(t.db, book.id, "rec_link_mara")).outgoing).toEqual([]);
      expect((await getRecord(t.db, book.id, "rec_link_mara")).title).toBe("Solo Mara");
      expect((await getRecord(t.db, book.id, "rec_link_quay")).title).toBe("Solo Quay");
    } finally {
      await t.cleanup();
    }
  });

  it("stores a manuscript link as RecordLink and shows the incoming backlink", async () => {
    const t = await createTestDb();
    try {
      await seedProject(t.db);
      await addExplicitReferenceLink(t.db, IDS.project, IDS.chapter, IDS.dossier);
      const chapter = await listExplicitLinksForRecord(t.db, IDS.project, IDS.chapter);
      const dossier = await listExplicitLinksForRecord(t.db, IDS.project, IDS.dossier);
      expect(chapter.outgoing[0]).toMatchObject({
        otherRecordId: IDS.dossier,
        store: "record_link",
        title: "Mara Venn",
      });
      expect(dossier.incoming.some((row) => row.otherRecordId === IDS.chapter && row.store === "record_link")).toBe(true);
    } finally {
      await t.cleanup();
    }
  });

  it("lets a sibling book link a local character to a series-shared place and refuses writes from the shared record", async () => {
    vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { id: "wsp_link_series", name: "Link Series" });
      const first = await createProject(t.db, { id: "prj_link_one", workspaceId: workspace.id, title: "First Ledger" });
      const second = await createProject(t.db, { id: "prj_link_two", workspaceId: workspace.id, title: "Second Ledger" });
      const series = await createSeries(t.db, { id: "ser_link", workspaceId: workspace.id, name: "Link Cycle" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });
      await createRecord(t.db, first.id, {
        recordId: "rec_link_shared_quay",
        type: "worldbuilding",
        title: "Shared Quay",
        body: "A shared quay.",
        fields: { kind: "place", name: "Shared Quay" },
        authorityStatus: "draft",
        worldScope: "series",
      });
      await createRecord(t.db, second.id, {
        recordId: "rec_link_local_mara",
        type: "character_dossier",
        title: "Local Mara",
        body: "Stays in the second book.",
        fields: { name: "Local Mara" },
        authorityStatus: "draft",
      });
      await addExplicitReferenceLink(t.db, second.id, "rec_link_local_mara", "rec_link_shared_quay");
      const listed = await listExplicitLinksForRecord(t.db, second.id, "rec_link_local_mara");
      expect(listed.outgoing[0]).toMatchObject({
        otherRecordId: "rec_link_shared_quay",
        availability: "series",
        homeLabel: "First Ledger",
      });
      await expect(
        addExplicitReferenceLink(t.db, second.id, "rec_link_shared_quay", "rec_link_local_mara"),
      ).rejects.toBeInstanceOf(MutationRejectedError);
    } finally {
      await t.cleanup();
    }
  });
});
