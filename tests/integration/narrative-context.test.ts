import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CHARACTER_DEVELOPMENT_VERSION,
  emptyBookState,
  emptyCharacterDevelopment,
  withCharacterDevelopment,
  type KnowledgeItem,
} from "@/domain/characterDevelopment";
import { applyAssignments, previewAssignments } from "@/server/services/assignmentService";
import { startAuthorRewrite } from "@/server/services/draftService";
import { resolveNarrativeContext } from "@/server/services/narrativeContextService";
import { createProject } from "@/server/services/projectService";
import { createRecord, updateRecord } from "@/server/services/recordService";
import {
  applySeriesLifecycle,
  previewConvertSeries,
  previewJoinSeries,
} from "@/server/services/seriesLifecycleService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import {
  createStoryEvent,
  linkStoryEventScene,
  orderStoryEvents,
} from "@/server/services/storyEventService";
import { createTestDb, IDS, seedProject, snapshotState, type TestDb } from "../helpers";
import { anchorManuscriptAt } from "../helpers";

function knowledge(partial: Partial<KnowledgeItem> & Pick<KnowledgeItem, "id" | "statement">): KnowledgeItem {
  return {
    kind: "knowledge",
    approval: "approved",
    planned: false,
    bookProjectId: IDS.project,
    fromStoryEventId: null,
    untilStoryEventId: null,
    sceneRecordId: null,
    holder: "character",
    aiVisibility: "include",
    establishedFactId: null,
    provenance: { origin: "author", note: "" },
    ...partial,
  };
}

async function applyReady(
  db: TestDb["db"],
  preview: Awaited<ReturnType<typeof previewConvertSeries>>,
  extra: { seriesId?: string; projectId?: string; name?: string },
) {
  expect(preview.status).toBe("ready");
  if (preview.status !== "ready") throw new Error("preview");
  return applySeriesLifecycle(db, {
    operation: preview.preview.operation,
    workspaceId: preview.preview.workspaceId,
    seriesId: extra.seriesId ?? preview.preview.seriesId,
    projectId: extra.projectId ?? preview.preview.projectId,
    name: extra.name ?? preview.preview.proposedName,
    previewToken: preview.preview.previewToken,
    confirmed: true,
  });
}

async function confirmSeriesMembership(db: TestDb["db"], book2: string, seriesName: string) {
  const converted = await applyReady(
    db,
    await previewConvertSeries(db, { workspaceId: IDS.workspace, projectId: IDS.project, name: seriesName }),
    { projectId: IDS.project, name: seriesName },
  );
  expect(converted.status).toBe("applied");
  if (converted.status !== "applied") throw new Error("convert");
  const joined = await applyReady(
    db,
    await previewJoinSeries(db, { workspaceId: IDS.workspace, seriesId: converted.seriesId, projectId: book2 }),
    { seriesId: converted.seriesId, projectId: book2 },
  );
  expect(joined.status).toBe("applied");
}

async function assignWorldScope(db: TestDb["db"], projectId: string, recordId: string, scope: "book" | "series") {
  const project = await db.project.findUniqueOrThrow({
    where: { id: projectId },
    select: { seriesName: true, bookName: true },
  });
  const preview = await previewAssignments(db, projectId, {
    seriesName: project.seriesName,
    bookName: project.bookName,
    worldScopes: [{ recordId, scope }],
  });
  expect(preview.issues).toEqual([]);
  const applied = await applyAssignments(db, projectId, {
    plan: preview.plan,
    previewToken: preview.previewToken,
  });
  expect(applied.status === "applied" || applied.status === "already_applied").toBe(true);
}

async function assignSeriesLabel(db: TestDb["db"], projectId: string, seriesName: string, bookName: string) {
  const preview = await previewAssignments(db, projectId, { seriesName, bookName });
  expect(preview.issues).toEqual([]);
  const applied = await applyAssignments(db, projectId, {
    plan: preview.plan,
    previewToken: preview.previewToken,
  });
  expect(applied.status === "applied" || applied.status === "already_applied").toBe(true);
}

describe("narrative-context read resolver", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    await t.cleanup();
  });

  it("leaves unanchored story-time unresolved and does not write", async () => {
    const before = await snapshotState(t.db);
    const resolved = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      focusRecordId: IDS.chapter,
      characterRecordId: IDS.dossier,
      operation: "editorial",
    });
    expect(resolved.context.eventTime.status).toBe("unresolved");
    expect(resolved.context.point.storyEventId).toBeNull();
    expect(resolved.context.history.value?.kind).toBe("implicit");
    expect(resolved.context.knowledgePersistence).toBe("item");
    expect(CHARACTER_DEVELOPMENT_VERSION).toBe(1);
    expect(await snapshotState(t.db)).toEqual(before);
  });

  it("does not treat a revelation link as story-time", async () => {
    const event = await createStoryEvent(t.db, IDS.project, { title: "Ledger wetting" });
    const stored = await t.db.storyEvent.findFirstOrThrow({ where: { id: event.id } });
    await linkStoryEventScene(t.db, IDS.project, event.id, IDS.chapter, stored.revision);
    const resolved = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      focusRecordId: IDS.chapter,
    });
    expect(resolved.context.eventTime.status).toBe("unresolved");
    expect(resolved.context.point.storyEventId).toBeNull();
  });

  it("resolves explicit story-time from ManuscriptStoryAnchor", async () => {
    const event = await createStoryEvent(t.db, IDS.project, { title: "Quay meeting" });
    await anchorManuscriptAt(t.db, IDS.project, IDS.chapter, event.id);
    const resolved = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      focusRecordId: IDS.chapter,
    });
    expect(resolved.context.eventTime.status).toBe("resolved");
    expect(resolved.context.point.storyEventId).toBe(event.id);
  });

  it("keeps missing persistence as this-book hide and availability distinct from knowledge", async () => {
    const book2 = "prj_iven_book2";
    await createProject(t.db, { id: book2, workspaceId: IDS.workspace, title: "Book Two" });
    await confirmSeriesMembership(t.db, book2, "Iven Series");
    await assignSeriesLabel(t.db, IDS.project, "Iven Series", "Book One");
    await assignSeriesLabel(t.db, book2, "Iven Series", "Book Two");

    const profile = emptyCharacterDevelopment();
    profile.knowledge = [
      knowledge({
        id: "know-ledger",
        statement: "The ledger is forged",
        bookProjectId: IDS.project,
      }),
    ];
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: 1,
      fields: withCharacterDevelopment({ name: "Mara Venn", aliases: ["Mara"], age: 30 }, profile),
    });
    await assignWorldScope(t.db, IDS.project, IDS.dossier, "series");
    await createRecord(t.db, IDS.project, {
      recordId: "rec_shared_ledger",
      type: "worldbuilding",
      title: "The quay ledger",
      body: "A shared reference.",
      authorityStatus: "approved",
      worldScope: "series",
    });

    const fromBook2 = await resolveNarrativeContext(t.db, {
      projectId: book2,
      characterRecordId: IDS.dossier,
      recordIds: ["rec_shared_ledger"],
      operation: "editorial",
    });
    expect(fromBook2.context.ownership.value?.siblingProjectIds).toEqual(expect.arrayContaining([IDS.project, book2]));
    expect(fromBook2.context.ownership.value?.records.find((row) => row.recordId === "rec_shared_ledger")?.available).toBe(
      true,
    );
    expect(fromBook2.context.ownership.value?.records.find((row) => row.recordId === IDS.dossier)?.available).toBe(true);
    expect(fromBook2.characterKnowledge.map((item) => item.id)).toEqual([]);
    expect(fromBook2.context.seriesOrderUsedAsKnowledgeChronology).toBe(false);

    const fromBook1 = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      characterRecordId: IDS.dossier,
    });
    expect(fromBook1.characterKnowledge.map((item) => item.id)).toEqual(["know-ledger"]);
  });

  it("does not treat leftover series labels as membership when the reader is on", async () => {
    vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
    const book2 = "prj_label_only_book2";
    await createProject(t.db, { id: book2, workspaceId: IDS.workspace, title: "Book Two" });
    await assignSeriesLabel(t.db, IDS.project, "Label Only Series", "Book One");
    await assignSeriesLabel(t.db, book2, "Label Only Series", "Book Two");
    await createRecord(t.db, IDS.project, {
      recordId: "rec_label_shared",
      type: "worldbuilding",
      title: "Label-only shared note",
      body: "Should stay unavailable without membership.",
      authorityStatus: "approved",
      worldScope: "series",
    });
    const fromBook2 = await resolveNarrativeContext(t.db, {
      projectId: book2,
      recordIds: ["rec_label_shared"],
    });
    expect(fromBook2.context.ownership.value?.siblingProjectIds).toEqual([book2]);
    expect(fromBook2.context.ownership.value?.records.find((row) => row.recordId === "rec_label_shared")?.available).toBe(
      false,
    );
  });

  it("carries later-book knowledge only when persistMode and narrative book order are set", async () => {
    const book2 = "prj_persist_book2";
    await createProject(t.db, { id: book2, workspaceId: IDS.workspace, title: "Book Two" });
    await confirmSeriesMembership(t.db, book2, "Persist Series");
    await assignSeriesLabel(t.db, IDS.project, "Persist Series", "Book One");
    await assignSeriesLabel(t.db, book2, "Persist Series", "Book Two");

    const profile = emptyCharacterDevelopment();
    profile.bookStates = [
      { ...emptyBookState(IDS.project), narrativeIndex: 1 },
      { ...emptyBookState(book2), narrativeIndex: 2 },
    ];
    profile.knowledge = [
      knowledge({
        id: "know-carry",
        statement: "Carry if persisted",
        bookProjectId: IDS.project,
        persistMode: "later_books",
      }),
    ];
    const fields = withCharacterDevelopment({ name: "Mara Venn" }, profile) as Record<string, unknown>;
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: 1,
      fields: fields as never,
    });
    await assignWorldScope(t.db, IDS.project, IDS.dossier, "series");

    const fromBook2 = await resolveNarrativeContext(t.db, {
      projectId: book2,
      characterRecordId: IDS.dossier,
    });
    expect(fromBook2.characterKnowledge.map((item) => item.id)).toEqual(["know-carry"]);
    expect(fromBook2.context.knowledgePersistence).toBe("item");
  });

  it("consumes accepted A2 effective fields for a variant and does not copy knowledge", async () => {
    const foundation = emptyCharacterDevelopment();
    foundation.voice.diction = "clipped";
    foundation.knowledge = [knowledge({ id: "know-foundation", statement: "Foundation secret", holder: "character" })];
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: 1,
      fields: withCharacterDevelopment({ name: "Mara Venn" }, foundation),
    });

    const variant = emptyCharacterDevelopment();
    variant.variant = {
      foundationRecordId: IDS.dossier,
      inheritedKeys: [],
      relationshipKind: "parallel_world",
      relationshipLabel: "",
      fieldInheritance: { "voice.diction": { state: "inherited" } },
      inheritanceMode: "field",
    };
    await createRecord(t.db, IDS.project, {
      recordId: "rec_iven_mirror",
      type: "character_dossier",
      title: "Mara Mirror",
      body: "Variant dossier.",
      fields: withCharacterDevelopment({ name: "Mara Mirror" }, variant),
      authorityStatus: "draft",
    });

    const resolved = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      characterRecordId: "rec_iven_mirror",
      perspective: "character",
    });
    expect(resolved.context.identity.value?.identityMode).toBe("variant-in-view");
    expect(resolved.characterProfile?.voice.diction).toBe("clipped");
    expect(resolved.characterKnowledge.map((item) => item.id)).toEqual([]);
    expect(resolved.characterProfile?.knowledge.map((item) => item.id)).toEqual([]);
  });

  it("keeps flashback presentation later than story-time", async () => {
    const early = await createStoryEvent(t.db, IDS.project, { title: "Childhood quay" });
    const later = await createStoryEvent(t.db, IDS.project, { title: "Present archive" });
    const earlyRow = await t.db.storyEvent.findFirstOrThrow({ where: { id: early.id } });
    await orderStoryEvents(t.db, IDS.project, {
      eventId: later.id,
      otherEventId: early.id,
      direction: "after",
      expectedRevision: (await t.db.storyEvent.findFirstOrThrow({ where: { id: later.id } })).revision,
    });
    void earlyRow;
    await createRecord(t.db, IDS.project, {
      recordId: "rec_ch_present",
      type: "manuscript_chapter",
      title: "Chapter 2",
      body: "Present chapter.",
      authorityStatus: "draft",
    });
    await createRecord(t.db, IDS.project, {
      recordId: "rec_ch_flashback",
      type: "manuscript_chapter",
      title: "Chapter 3 flashback",
      body: "Flashback chapter.",
      authorityStatus: "draft",
    });
    await anchorManuscriptAt(t.db, IDS.project, "rec_ch_present", later.id);
    await anchorManuscriptAt(t.db, IDS.project, "rec_ch_flashback", early.id);

    const present = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      focusRecordId: "rec_ch_present",
    });
    const flashback = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      focusRecordId: "rec_ch_flashback",
    });
    expect(present.context.point.storyEventId).toBe(later.id);
    expect(flashback.context.point.storyEventId).toBe(early.id);
    expect(flashback.context.presentation.status).toBe("resolved");
    expect(present.context.presentation.status).toBe("resolved");
    expect((flashback.context.presentation.value?.presentationIndex ?? -1) > (present.context.presentation.value?.presentationIndex ?? 99)).toBe(
      true,
    );
  });

  it("does not assume the active editor draft when drafts exist", async () => {
    await startAuthorRewrite(t.db, IDS.project);
    const resolved = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      focusRecordId: IDS.chapter,
    });
    expect(resolved.context.editorial.status).toBe("unresolved");
    expect(resolved.context.presentation.status).toBe("unresolved");
  });

  it("restricts assist transmission without an explicit selection", async () => {
    const resolved = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      characterRecordId: IDS.dossier,
      recordIds: [IDS.world],
      pinnedRecordIds: [IDS.dossier],
      operation: "assist",
      selectedRecordIds: [],
    });
    expect(resolved.context.ownership.value?.records.some((row) => row.available)).toBe(true);
    expect(resolved.context.operation.status).toBe("restricted");
    expect(resolved.context.operation.value?.pinsUsedAsPermission).toBe(false);
  });

  it("does not use a sibling manuscript as this book's focus or story-time", async () => {
    const book2 = "prj_focus_book2";
    await createProject(t.db, { id: book2, workspaceId: IDS.workspace, title: "Book Two" });
    await confirmSeriesMembership(t.db, book2, "Focus Series");
    await assignSeriesLabel(t.db, IDS.project, "Focus Series", "Book One");
    await assignSeriesLabel(t.db, book2, "Focus Series", "Book Two");
    await createRecord(t.db, book2, {
      recordId: "rec_book2_chapter",
      type: "manuscript_chapter",
      title: "Book Two chapter",
      body: "Sibling manuscript.",
      authorityStatus: "draft",
    });
    const event = await createStoryEvent(t.db, book2, { title: "Sibling quay" });
    await anchorManuscriptAt(t.db, book2, "rec_book2_chapter", event.id);

    const resolved = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      focusRecordId: "rec_book2_chapter",
    });
    expect(resolved.context.point.bookProjectId).toBe(IDS.project);
    expect(resolved.context.point.storyEventId).toBeNull();
    expect(resolved.context.eventTime.status).toBe("unresolved");
    expect(resolved.context.presentation.status).not.toBe("resolved");
  });

  it("pins overlay reads to a requested revision", async () => {
    const first = emptyCharacterDevelopment();
    first.knowledge = [knowledge({ id: "know-rev1", statement: "Revision one fact" })];
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: 1,
      fields: withCharacterDevelopment({ name: "Mara Venn" }, first),
    });
    const second = emptyCharacterDevelopment();
    second.knowledge = [knowledge({ id: "know-rev2", statement: "Revision two fact" })];
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: 2,
      fields: withCharacterDevelopment({ name: "Mara Venn" }, second),
    });

    const pinned = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      characterRecordId: IDS.dossier,
      revision: 2,
    });
    expect(pinned.context.editorial.status).toBe("resolved");
    expect(pinned.context.revision).toBe(2);
    expect(pinned.characterKnowledge.map((item) => item.id)).toEqual(["know-rev1"]);
    const current = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      characterRecordId: IDS.dossier,
    });
    expect(current.characterKnowledge.map((item) => item.id)).toEqual(["know-rev2"]);

    const missing = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      characterRecordId: IDS.dossier,
      revision: 99,
    });
    expect(missing.context.editorial.status).toBe("unresolved");
    expect(missing.characterKnowledge).toEqual([]);
    expect(missing.characterProfile).toBeNull();
  });

  it("does not mark an approved series plan as realized", async () => {
    const profile = emptyCharacterDevelopment();
    profile.seriesPlan.overallArc = "Find the forger";
    profile.seriesPlan.approval = "approved";
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: 1,
      fields: withCharacterDevelopment({ name: "Mara Venn" }, profile),
    });
    const resolved = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      characterRecordId: IDS.dossier,
    });
    expect(resolved.context.authority.value?.planApproved).toBe(true);
    expect(resolved.context.authority.value?.planned).toBe(true);
    expect(resolved.context.authority.value?.realized).toBe(false);
  });

  it("keeps reader knowledge behind delayed manuscript disclosure", async () => {
    const event = await createStoryEvent(t.db, IDS.project, { title: "Quay disclosure" });
    await createRecord(t.db, IDS.project, {
      recordId: "rec_ch_reveal",
      type: "manuscript_chapter",
      title: "Chapter 2 reveal",
      body: "The ledger is shown.",
      authorityStatus: "draft",
    });
    await anchorManuscriptAt(t.db, IDS.project, IDS.chapter, event.id);
    await anchorManuscriptAt(t.db, IDS.project, "rec_ch_reveal", event.id);
    const stored = await t.db.storyEvent.findFirstOrThrow({ where: { id: event.id } });
    await linkStoryEventScene(t.db, IDS.project, event.id, "rec_ch_reveal", stored.revision);

    const profile = emptyCharacterDevelopment();
    profile.knowledge = [
      knowledge({
        id: "know-character",
        statement: "Mara learned the quay fact",
        holder: "character",
        fromStoryEventId: event.id,
      }),
      knowledge({
        id: "know-reader",
        statement: "The reader was shown the quay fact",
        holder: "reader",
        fromStoryEventId: event.id,
      }),
    ];
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: 1,
      fields: withCharacterDevelopment({ name: "Mara Venn" }, profile),
    });

    const beforeReveal = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      focusRecordId: IDS.chapter,
      characterRecordId: IDS.dossier,
    });
    expect(beforeReveal.characterKnowledge.map((item) => item.id)).toEqual(["know-character"]);
    expect(beforeReveal.readerKnowledge.map((item) => item.id)).toEqual([]);

    const afterReveal = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      focusRecordId: "rec_ch_reveal",
      characterRecordId: IDS.dossier,
    });
    expect(afterReveal.readerKnowledge.map((item) => item.id)).toEqual(["know-reader"]);
    expect(afterReveal.characterKnowledge.map((item) => item.id)).toEqual(["know-character"]);
  });

  it("includes a scene-linked reveal in a chapter cutoff and excludes later chapters", async () => {
    const firstEvent = await createStoryEvent(t.db, IDS.project, { title: "Chapter one reveal" });
    const laterEvent = await createStoryEvent(t.db, IDS.project, { title: "Later chapter reveal" });
    await createRecord(t.db, IDS.project, {
      recordId: "rec_ch1_scene",
      type: "manuscript_scene",
      title: "Chapter 1 scene",
      body: "The first reveal.",
      authorityStatus: "draft",
      parentRecordId: IDS.chapter,
    });
    await createRecord(t.db, IDS.project, {
      recordId: "rec_ch_later",
      type: "manuscript_chapter",
      title: "Chapter 2",
      body: "Later chapter.",
      authorityStatus: "draft",
    });
    await createRecord(t.db, IDS.project, {
      recordId: "rec_ch2_scene",
      type: "manuscript_scene",
      title: "Chapter 2 scene",
      body: "The later reveal.",
      authorityStatus: "draft",
      parentRecordId: "rec_ch_later",
    });
    const firstStored = await t.db.storyEvent.findFirstOrThrow({ where: { id: firstEvent.id } });
    await linkStoryEventScene(t.db, IDS.project, firstEvent.id, "rec_ch1_scene", firstStored.revision);
    const laterStored = await t.db.storyEvent.findFirstOrThrow({ where: { id: laterEvent.id } });
    await linkStoryEventScene(t.db, IDS.project, laterEvent.id, "rec_ch2_scene", laterStored.revision);

    const profile = emptyCharacterDevelopment();
    profile.knowledge = [
      knowledge({
        id: "know-reader-ch1",
        statement: "The reader saw the chapter one reveal",
        holder: "reader",
        fromStoryEventId: firstEvent.id,
      }),
      knowledge({
        id: "know-reader-ch2",
        statement: "The reader saw the later reveal",
        holder: "reader",
        fromStoryEventId: laterEvent.id,
      }),
    ];
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: 1,
      fields: withCharacterDevelopment({ name: "Mara Venn" }, profile),
    });

    const chapterCutoff = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      focusRecordId: IDS.chapter,
      characterRecordId: IDS.dossier,
    });
    expect(chapterCutoff.context.presentation.status).toBe("resolved");
    expect(chapterCutoff.context.presentation.value?.presentedRecordIds).toEqual(
      expect.arrayContaining([IDS.chapter, "rec_ch1_scene"]),
    );
    expect(chapterCutoff.context.presentation.value?.presentedRecordIds).not.toContain("rec_ch_later");
    expect(chapterCutoff.context.presentation.value?.presentedRecordIds).not.toContain("rec_ch2_scene");
    expect(chapterCutoff.readerKnowledge.map((item) => item.id)).toEqual(["know-reader-ch1"]);

    const sceneCutoff = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      focusRecordId: "rec_ch1_scene",
      characterRecordId: IDS.dossier,
    });
    expect(sceneCutoff.context.presentation.value?.sceneRecordId).toBe("rec_ch1_scene");
    expect(sceneCutoff.readerKnowledge.map((item) => item.id)).toEqual(["know-reader-ch1"]);
  });

  it("does not treat planned overlay items as realized", async () => {
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [
      knowledge({
        id: "know-planned",
        statement: "A planned later discovery",
        planned: true,
      }),
    ];
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: 1,
      fields: withCharacterDevelopment({ name: "Mara Venn" }, profile),
    });
    const resolved = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      characterRecordId: IDS.dossier,
    });
    expect(resolved.context.authority.value?.approval).toBe("approved");
    expect(resolved.context.authority.value?.planned).toBe(true);
    expect(resolved.context.authority.value?.realized).toBe(false);
  });

  it("does not apply one revision number across manuscript and dossier", async () => {
    const first = emptyCharacterDevelopment();
    first.knowledge = [knowledge({ id: "know-rev1", statement: "Revision one fact" })];
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: 1,
      fields: withCharacterDevelopment({ name: "Mara Venn" }, first),
    });

    const mixed = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      focusRecordId: IDS.chapter,
      characterRecordId: IDS.dossier,
      revision: 1,
    });
    expect(mixed.context.editorial.status).toBe("unresolved");
    expect(mixed.characterProfile).toBeNull();
    expect(mixed.characterKnowledge).toEqual([]);

    const dossierOnly = await resolveNarrativeContext(t.db, {
      projectId: IDS.project,
      characterRecordId: IDS.dossier,
      revision: 2,
    });
    expect(dossierOnly.context.editorial.status).toBe("resolved");
    expect(dossierOnly.characterKnowledge.map((item) => item.id)).toEqual(["know-rev1"]);
  });
});
