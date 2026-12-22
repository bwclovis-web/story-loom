import { afterEach, describe, expect, it, vi } from "vitest";
import { MutationRejectedError } from "@/server/services/errors";
import { createProject, createWorkspace } from "@/server/services/projectService";
import { createRecord, getRecord } from "@/server/services/recordService";
import { listReferencePickerEntries } from "@/server/services/referencePickerService";
import {
  addExplicitReferenceLink,
  listExplicitLinksForRecord,
  listLinkingPickerEntries,
  removeExplicitReferenceLink,
} from "@/server/services/referenceConnectivityService";
import { createGlossaryTerm } from "@/server/services/glossaryService";
import { addRecordRelation, listRecordRelationsForRecord, removeRecordRelation } from "@/server/services/recordRelationService";
import { loadReferenceInspector } from "@/server/services/referenceInspectorService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { buildReferenceInfobox } from "@/world/referenceInfobox";
import { createTestDb, IDS, seedProject, type TestDb } from "../helpers";

const EMPTY_CROSS_REFS = {
  defined: [],
  files: [],
  ids: [],
  mentionedBy: [],
  names: [],
  namedIn: [],
  nameForms: [],
};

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

  it("refuses a duplicate link", async () => {
    const t = await createTestDb();
    try {
      const book = await seedStandaloneWorld(t.db);
      await addExplicitReferenceLink(t.db, book.id, "rec_link_mara", "rec_link_quay");
      await expect(addExplicitReferenceLink(t.db, book.id, "rec_link_mara", "rec_link_quay")).rejects.toBeInstanceOf(
        MutationRejectedError,
      );
    } finally {
      await t.cleanup();
    }
  });

  it("links a research note to another standalone reference with the Linked label", async () => {
    const t = await createTestDb();
    try {
      const book = await seedStandaloneWorld(t.db);
      await createRecord(t.db, book.id, {
        recordId: "rec_link_magic",
        type: "worldbuilding",
        title: "Tide magic",
        body: "A working.",
        fields: { kind: "magic_system", name: "Tide magic" },
        authorityStatus: "draft",
      });
      await addExplicitReferenceLink(t.db, book.id, "rec_link_note", "rec_link_magic");
      await addExplicitReferenceLink(t.db, book.id, "rec_link_mara", "rec_link_note");
      const fromNote = await listExplicitLinksForRecord(t.db, book.id, "rec_link_note");
      const fromMagic = await listExplicitLinksForRecord(t.db, book.id, "rec_link_magic");
      expect(fromNote.outgoing[0]).toMatchObject({
        otherRecordId: "rec_link_magic",
        store: "record_relation",
        kindLabel: "Linked",
      });
      expect(fromNote.incoming.some((row) => row.otherRecordId === "rec_link_mara")).toBe(true);
      expect(fromMagic.incoming[0]?.otherRecordId).toBe("rec_link_note");
      const typedList = await listRecordRelationsForRecord(t.db, book.id, "rec_link_mara");
      expect(typedList.outgoing.some((row) => row.toRecordId === "rec_link_note" && row.kindLabel === "Linked")).toBe(
        true,
      );
      await expect(
        addRecordRelation(t.db, book.id, {
          fromRecordId: "rec_link_note",
          toRecordId: "rec_link_mara",
          kind: "member_of",
        }),
      ).rejects.toBeInstanceOf(MutationRejectedError);
    } finally {
      await t.cleanup();
    }
  });

  it("lists a stored Linked association on the inspector and infobox of a newly eligible standalone reference", async () => {
    const t = await createTestDb();
    try {
      const book = await seedStandaloneWorld(t.db);
      await createRecord(t.db, book.id, {
        recordId: "rec_link_magic",
        type: "worldbuilding",
        title: "Tide magic",
        body: "A working.",
        fields: { kind: "magic_system", name: "Tide magic" },
        authorityStatus: "draft",
      });
      await addExplicitReferenceLink(t.db, book.id, "rec_link_note", "rec_link_magic");
      await addRecordRelation(t.db, book.id, {
        fromRecordId: "rec_link_mara",
        toRecordId: "rec_link_quay",
        kind: "member_of",
      });

      const noteInspector = await loadReferenceInspector(t.db, book.id, "rec_link_note");
      expect(noteInspector.ok).toBe(true);
      if (!noteInspector.ok) return;
      expect(noteInspector.model.supportsRecordRelations).toBe(false);
      expect(
        noteInspector.model.relations.some(
          (row) => row.otherRecordId === "rec_link_magic" && row.kindLabel === "Linked",
        ),
      ).toBe(true);

      const magicInspector = await loadReferenceInspector(t.db, book.id, "rec_link_magic");
      expect(magicInspector.ok).toBe(true);
      if (!magicInspector.ok) return;
      expect(magicInspector.model.supportsRecordRelations).toBe(false);
      expect(
        magicInspector.model.relations.some(
          (row) => row.otherRecordId === "rec_link_note" && row.kindLabel === "Linked",
        ),
      ).toBe(true);

      const characterInspector = await loadReferenceInspector(t.db, book.id, "rec_link_mara");
      expect(characterInspector.ok).toBe(true);
      if (!characterInspector.ok) return;
      expect(characterInspector.model.supportsRecordRelations).toBe(true);
      expect(
        characterInspector.model.relations.some(
          (row) => row.otherRecordId === "rec_link_quay" && row.kindLabel === "Member of",
        ),
      ).toBe(true);

      const note = await getRecord(t.db, book.id, "rec_link_note");
      const noteRelations = await listRecordRelationsForRecord(t.db, book.id, note.id);
      const noteInfobox = buildReferenceInfobox({
        projectId: book.id,
        record: note,
        bookOrderIds: [],
        crossRefs: EMPTY_CROSS_REFS,
        acceptedFacts: [],
        placeRelations: { outgoing: [], incoming: [] },
        recordRelations: noteRelations,
        placements: [],
      });
      expect(noteInfobox?.relationships.some((row) => row.label === "Linked Tide magic")).toBe(true);

      const character = await getRecord(t.db, book.id, "rec_link_mara");
      const characterRelations = await listRecordRelationsForRecord(t.db, book.id, character.id);
      const characterInfobox = buildReferenceInfobox({
        projectId: book.id,
        record: character,
        bookOrderIds: [],
        crossRefs: EMPTY_CROSS_REFS,
        acceptedFacts: [],
        placeRelations: { outgoing: [], incoming: [] },
        recordRelations: characterRelations,
        placements: [],
      });
      expect(characterInfobox?.relationships.some((row) => row.label === "Member of Solo Quay")).toBe(true);
    } finally {
      await t.cleanup();
    }
  });

  it("keeps glossary terms off generic world-link endpoints", async () => {
    const t = await createTestDb();
    try {
      const book = await seedStandaloneWorld(t.db);
      const term = await createGlossaryTerm(t.db, book.id, {
        title: "Brine",
        body: "Salt water.",
        term: { definition: "Salt water." },
      });
      await expect(addExplicitReferenceLink(t.db, book.id, "rec_link_note", term.record.id)).rejects.toMatchObject({
        issues: [expect.objectContaining({ message: "Glossary terms stay on the glossary." })],
      });
      await expect(addExplicitReferenceLink(t.db, book.id, term.record.id, "rec_link_note")).rejects.toMatchObject({
        issues: [expect.objectContaining({ message: "Glossary terms stay on the glossary." })],
      });
      const picker = await listLinkingPickerEntries(t.db, book.id, "rec_link_note", "explicit-link");
      expect(picker.ineligibleReasons[term.record.id]).toBe("glossary-term");
    } finally {
      await t.cleanup();
    }
  });

  it("refuses a nested scene note with the nested-record reason", async () => {
    const t = await createTestDb();
    try {
      await seedProject(t.db);
      await createRecord(t.db, IDS.project, {
        recordId: "rec_link_scene_note",
        type: "scene_note",
        title: "Tide reminder",
        body: "Check the tide tables.",
        authorityStatus: "draft",
        parentRecordId: IDS.chapter,
      });
      await expect(
        addExplicitReferenceLink(t.db, IDS.project, "rec_link_scene_note", IDS.dossier),
      ).rejects.toMatchObject({
        issues: [expect.objectContaining({ message: "Nested records cannot take a simple explicit link." })],
      });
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
        actingRecordId: "rec_link_mara",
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
      const chapterRecord = await getRecord(t.db, IDS.project, IDS.chapter);
      expect(chapterRecord.protected).toBe(true);
      await removeExplicitReferenceLink(t.db, IDS.project, {
        store: "record_link",
        linkId: chapter.outgoing[0]!.id,
        fromRecordId: IDS.chapter,
        toRecordId: IDS.dossier,
        actingRecordId: IDS.chapter,
      });
      expect((await getRecord(t.db, IDS.project, IDS.chapter)).protected).toBe(true);
      expect((await listExplicitLinksForRecord(t.db, IDS.project, IDS.chapter)).outgoing).toEqual([]);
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
      expect(listed.outgoing[0]?.href).toBe("/projects/prj_link_two/records/rec_link_shared_quay");
      const owned = await listExplicitLinksForRecord(t.db, second.id, "rec_link_local_mara");
      await removeExplicitReferenceLink(t.db, second.id, {
        store: owned.outgoing[0]!.store,
        linkId: owned.outgoing[0]!.id,
        fromRecordId: "rec_link_local_mara",
        toRecordId: "rec_link_shared_quay",
        actingRecordId: "rec_link_local_mara",
      });
      expect((await listExplicitLinksForRecord(t.db, second.id, "rec_link_local_mara")).outgoing).toEqual([]);
    } finally {
      await t.cleanup();
    }
  });

  it("keeps sibling series-shared references readable and refuses manuscript links to them", async () => {
    vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { id: "wsp_link_ms", name: "Link Manuscript Series" });
      const first = await createProject(t.db, { id: "prj_ms_one", workspaceId: workspace.id, title: "First Ledger" });
      const second = await createProject(t.db, { id: "prj_ms_two", workspaceId: workspace.id, title: "Second Ledger" });
      const series = await createSeries(t.db, { id: "ser_ms", workspaceId: workspace.id, name: "Manuscript Cycle" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });
      await createRecord(t.db, first.id, {
        recordId: "rec_ms_shared_quay",
        type: "worldbuilding",
        title: "Shared Quay",
        body: "A shared quay.",
        fields: { kind: "place", name: "Shared Quay" },
        authorityStatus: "draft",
        worldScope: "series",
      });
      await createRecord(t.db, first.id, {
        recordId: "rec_ms_home_chapter",
        type: "manuscript_chapter",
        title: "Home chapter",
        body: "Home prose.",
        authorityStatus: "draft",
      });
      await createRecord(t.db, second.id, {
        recordId: "rec_ms_chapter",
        type: "manuscript_chapter",
        title: "Sibling chapter",
        body: "Sibling prose.",
        authorityStatus: "draft",
      });
      await createRecord(t.db, second.id, {
        recordId: "rec_ms_local_quay",
        type: "worldbuilding",
        title: "Local Quay",
        body: "A local quay.",
        fields: { kind: "place", name: "Local Quay" },
        authorityStatus: "draft",
      });

      const readable = await listReferencePickerEntries(t.db, second.id);
      expect(readable.entries.some((entry) => entry.id === "rec_ms_shared_quay")).toBe(true);

      const manuscriptPicker = await listLinkingPickerEntries(t.db, second.id, "rec_ms_chapter", "explicit-link");
      expect(manuscriptPicker.entries.some((entry) => entry.id === "rec_ms_shared_quay")).toBe(true);
      expect(manuscriptPicker.ineligibleReasons["rec_ms_shared_quay"]).toBe("manuscript-same-project");
      expect(manuscriptPicker.ineligibleReasons["rec_ms_local_quay"]).toBeUndefined();

      await expect(
        addExplicitReferenceLink(t.db, second.id, "rec_ms_chapter", "rec_ms_shared_quay"),
      ).rejects.toBeInstanceOf(MutationRejectedError);
      await addExplicitReferenceLink(t.db, second.id, "rec_ms_chapter", "rec_ms_local_quay");
      await addExplicitReferenceLink(t.db, first.id, "rec_ms_home_chapter", "rec_ms_shared_quay");
      const homeLinks = await listExplicitLinksForRecord(t.db, first.id, "rec_ms_home_chapter");
      expect(homeLinks.outgoing[0]?.otherRecordId).toBe("rec_ms_shared_quay");

      await t.db.recordLink.create({
        data: {
          id: "lnk_ms_sibling_shared",
          projectId: second.id,
          fromRecordId: "rec_ms_chapter",
          toRecordId: "rec_ms_shared_quay",
        },
      });
      const homeIncoming = await listExplicitLinksForRecord(t.db, first.id, "rec_ms_shared_quay");
      const siblingIncoming = await listExplicitLinksForRecord(t.db, second.id, "rec_ms_shared_quay");
      expect(homeIncoming.incoming).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            otherRecordId: "rec_ms_home_chapter",
            ownedHere: true,
            href: `/projects/${first.id}/records/rec_ms_home_chapter`,
          }),
          expect.objectContaining({
            otherRecordId: "rec_ms_chapter",
            ownedHere: false,
            availability: "sibling-book",
            homeLabel: "Second Ledger",
            href: `/projects/${second.id}/records/rec_ms_chapter`,
          }),
        ]),
      );
      expect(siblingIncoming.incoming).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            otherRecordId: "rec_ms_chapter",
            ownedHere: true,
            href: `/projects/${second.id}/records/rec_ms_chapter`,
          }),
          expect.objectContaining({
            otherRecordId: "rec_ms_home_chapter",
            ownedHere: false,
            availability: "sibling-book",
            homeLabel: "First Ledger",
            href: `/projects/${first.id}/records/rec_ms_home_chapter`,
          }),
        ]),
      );
    } finally {
      await t.cleanup();
    }
  });

  it("lists only this book's manuscript links on a standalone reference", async () => {
    const t = await createTestDb();
    try {
      await seedProject(t.db);
      await addExplicitReferenceLink(t.db, IDS.project, IDS.chapter, IDS.dossier);
      const listed = await listExplicitLinksForRecord(t.db, IDS.project, IDS.dossier);
      expect(listed.incoming.filter((row) => row.store === "record_link")).toEqual([
        expect.objectContaining({
          otherRecordId: IDS.chapter,
          ownedHere: true,
        }),
      ]);
    } finally {
      await t.cleanup();
    }
  });

  it("refuses sibling, cross-workspace, and shared-page relationship removal", async () => {
    vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { id: "wsp_link_auth", name: "Link Auth" });
      const otherWorkspace = await createWorkspace(t.db, { id: "wsp_link_other", name: "Other Auth" });
      const first = await createProject(t.db, { id: "prj_auth_one", workspaceId: workspace.id, title: "First Ledger" });
      const second = await createProject(t.db, { id: "prj_auth_two", workspaceId: workspace.id, title: "Second Ledger" });
      const stranger = await createProject(t.db, {
        id: "prj_auth_other",
        workspaceId: otherWorkspace.id,
        title: "Other Ledger",
      });
      const series = await createSeries(t.db, { id: "ser_auth", workspaceId: workspace.id, name: "Auth Cycle" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });
      await createRecord(t.db, first.id, {
        recordId: "rec_auth_shared_quay",
        type: "worldbuilding",
        title: "Shared Quay",
        body: "A shared quay.",
        fields: { kind: "place", name: "Shared Quay" },
        authorityStatus: "draft",
        worldScope: "series",
      });
      await createRecord(t.db, first.id, {
        recordId: "rec_auth_shared_mara",
        type: "character_dossier",
        title: "Shared Mara",
        body: "A shared keeper.",
        fields: { name: "Shared Mara" },
        authorityStatus: "draft",
        worldScope: "series",
      });
      await createRecord(t.db, second.id, {
        recordId: "rec_auth_local_mara",
        type: "character_dossier",
        title: "Local Mara",
        body: "Stays in the second book.",
        fields: { name: "Local Mara" },
        authorityStatus: "draft",
      });
      await addExplicitReferenceLink(t.db, second.id, "rec_auth_local_mara", "rec_auth_shared_quay");
      const local = await listExplicitLinksForRecord(t.db, second.id, "rec_auth_local_mara");
      const link = local.outgoing[0]!;

      await expect(
        removeExplicitReferenceLink(t.db, second.id, {
          store: link.store,
          linkId: link.id,
          fromRecordId: "rec_auth_local_mara",
          toRecordId: "rec_auth_shared_quay",
          actingRecordId: "rec_auth_shared_quay",
        }),
      ).rejects.toBeInstanceOf(MutationRejectedError);
      expect((await listExplicitLinksForRecord(t.db, second.id, "rec_auth_local_mara")).outgoing).toHaveLength(1);

      await expect(
        removeExplicitReferenceLink(t.db, stranger.id, {
          store: link.store,
          linkId: link.id,
          fromRecordId: "rec_auth_local_mara",
          toRecordId: "rec_auth_shared_quay",
          actingRecordId: "rec_auth_local_mara",
        }),
      ).rejects.toBeInstanceOf(MutationRejectedError);

      const seriesRelation = await addRecordRelation(t.db, first.id, {
        fromRecordId: "rec_auth_shared_mara",
        toRecordId: "rec_auth_shared_quay",
        kind: "custom",
        customLabel: "Linked",
        scope: "series",
      });
      await expect(removeRecordRelation(t.db, second.id, seriesRelation.id)).rejects.toBeInstanceOf(MutationRejectedError);
      await expect(
        removeExplicitReferenceLink(t.db, second.id, {
          store: "record_relation",
          linkId: seriesRelation.id,
          fromRecordId: "rec_auth_shared_mara",
          toRecordId: "rec_auth_shared_quay",
          actingRecordId: "rec_auth_shared_mara",
        }),
      ).rejects.toBeInstanceOf(MutationRejectedError);

      await removeExplicitReferenceLink(t.db, second.id, {
        store: link.store,
        linkId: link.id,
        fromRecordId: "rec_auth_local_mara",
        toRecordId: "rec_auth_shared_quay",
        actingRecordId: "rec_auth_local_mara",
      });
      expect((await listExplicitLinksForRecord(t.db, second.id, "rec_auth_local_mara")).outgoing).toEqual([]);
      await removeRecordRelation(t.db, first.id, seriesRelation.id);
    } finally {
      await t.cleanup();
    }
  });

  it("refuses a removal whose stored link id does not match the named endpoints", async () => {
    const t = await createTestDb();
    try {
      const book = await seedStandaloneWorld(t.db);
      await createRecord(t.db, book.id, {
        recordId: "rec_link_pier",
        type: "worldbuilding",
        title: "Solo Pier",
        body: "A pier.",
        fields: { kind: "place", name: "Solo Pier" },
        authorityStatus: "draft",
      });
      await addExplicitReferenceLink(t.db, book.id, "rec_link_mara", "rec_link_quay");
      await addExplicitReferenceLink(t.db, book.id, "rec_link_mara", "rec_link_pier");
      const listed = await listExplicitLinksForRecord(t.db, book.id, "rec_link_mara");
      const pier = listed.outgoing.find((row) => row.otherRecordId === "rec_link_pier");
      expect(pier).toBeTruthy();
      await expect(
        removeExplicitReferenceLink(t.db, book.id, {
          store: pier!.store,
          linkId: pier!.id,
          fromRecordId: "rec_link_mara",
          toRecordId: "rec_link_quay",
          actingRecordId: "rec_link_mara",
        }),
      ).rejects.toBeInstanceOf(MutationRejectedError);
      const remaining = await listExplicitLinksForRecord(t.db, book.id, "rec_link_mara");
      expect(remaining.outgoing.map((row) => row.otherRecordId).sort()).toEqual(["rec_link_pier", "rec_link_quay"]);
    } finally {
      await t.cleanup();
    }
  });
});
