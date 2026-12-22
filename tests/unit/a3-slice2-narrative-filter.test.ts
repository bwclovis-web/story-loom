import { describe, expect, it } from "vitest";
import {
  emptyBookState,
  emptyCharacterDevelopment,
  renderCharacterContextSlice,
  setFieldMeta,
  type CharacterDevelopment,
  type KnowledgeItem,
  type StateChange,
} from "@/domain/characterDevelopment";
import {
  collectOmittedCharacterPhrases,
  profileWithoutSeriesBookOrderFallback,
  refilterConversationSummary,
  refilterPriorMessages,
  slice2NarrativeFilter,
  withSeriesBookOrderFallback,
} from "@/domain/characterWritingContext";
import { exportContextBundle } from "@/server/services/contextExportService";
import {
  prepareCharacterAnalysis,
  requestFurtherAnalysis,
} from "@/server/services/characterAnalysisService";
import { getRecord, updateRecord } from "@/server/services/recordService";
import { createTestDb, IDS, seedProject, type TestDb } from "../helpers";
import { afterEach, beforeEach } from "vitest";
import { characterContextFromFields } from "@/server/services/characterWritingContextService";
import { referenceText } from "@/server/services/assistantService";
import { withCharacterDevelopment } from "@/domain/characterDevelopment";

function approve(profile: CharacterDevelopment, path: string): CharacterDevelopment {
  return setFieldMeta(profile, path, {
    approval: "approved",
    provenance: { origin: "author", note: "", updatedAt: "2026-01-01T00:00:00.000Z" },
  });
}

function knowledge(partial: Partial<KnowledgeItem> & Pick<KnowledgeItem, "id" | "statement">): KnowledgeItem {
  return {
    kind: "knowledge",
    approval: "approved",
    planned: false,
    bookProjectId: "book-1",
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

function change(partial: Partial<StateChange> & Pick<StateChange, "id" | "facet" | "text">): StateChange {
  return {
    presence: "set",
    approval: "approved",
    planned: false,
    bookProjectId: "book-1",
    storyEventId: null,
    chapterRecordId: null,
    sceneRecordId: null,
    sequence: null,
    note: "",
    supersedesId: null,
    correctionNote: "",
    correctedAt: null,
    ...partial,
  };
}

describe("A3 Slice 2 narrative filters", () => {
  it("omits unstructured dossier prose from drafting and editorial unless planning is selected", () => {
    let profile = emptyCharacterDevelopment();
    profile.foundation.appearance = "salt-grey cloak";
    profile = approve(profile, "foundation.appearance");
    const body = "Unstructured quay memory that is not a structured field.";
    const drafting = renderCharacterContextSlice({
      title: "Mara",
      body,
      profile,
      slice: "dialogue",
      narrativeFilter: slice2NarrativeFilter("drafting"),
    });
    const editorial = renderCharacterContextSlice({
      title: "Mara",
      body,
      profile,
      slice: "continuity",
      narrativeFilter: slice2NarrativeFilter("editorial"),
    });
    const planning = renderCharacterContextSlice({
      title: "Mara",
      body,
      profile,
      slice: "spoiler",
      narrativeFilter: slice2NarrativeFilter("planning"),
    });
    expect(drafting).not.toContain("Unstructured quay memory");
    expect(editorial).not.toContain("Unstructured quay memory");
    expect(planning).toContain("Unstructured quay memory");
  });

  it("omits later-series plan text from earlier drafting context instead of relabeling it", () => {
    const profile = emptyCharacterDevelopment();
    profile.seriesPlan.approval = "approved";
    profile.seriesPlan.intendedFinalState = "She becomes harbour master in the last book";
    const drafting = renderCharacterContextSlice({
      title: "Mara",
      profile,
      slice: "dialogue",
      bookProjectId: "book-1",
      point: { bookProjectId: "book-1", storyEventId: null, sequence: null },
      narrativeFilter: slice2NarrativeFilter("drafting"),
    });
    const planning = renderCharacterContextSlice({
      title: "Mara",
      profile,
      slice: "spoiler",
      narrativeFilter: slice2NarrativeFilter("planning"),
    });
    expect(drafting).not.toContain("She becomes harbour master in the last book");
    expect(drafting).not.toContain("Established profile — Series plan");
    expect(planning).toContain("She becomes harbour master in the last book");
    expect(planning).toContain("planned — not established");
  });

  it("does not treat series sibling list order as narrative book order when narrativeIndex is unset", () => {
    const profile = emptyCharacterDevelopment();
    profile.bookStates = [emptyBookState("book-1"), emptyBookState("book-2")];
    profile.stateChanges = [
      change({ id: "later-book", facet: "allegiance", text: "harbour master", bookProjectId: "book-2" }),
    ];
    const withoutFallback = profileWithoutSeriesBookOrderFallback(profile);
    expect(withoutFallback.bookStates.every((book) => book.narrativeIndex === null)).toBe(true);
    const slice = renderCharacterContextSlice({
      title: "Mara",
      profile: withoutFallback,
      slice: "dialogue",
      bookProjectId: "book-1",
      point: { bookProjectId: "book-1", storyEventId: null, sequence: null },
      narrativeFilter: slice2NarrativeFilter("drafting"),
    });
    expect(slice).not.toContain("harbour master");
    const fallback = withSeriesBookOrderFallback(profile, ["book-1", "book-2"]);
    expect(fallback.bookStates.map((book) => book.narrativeIndex)).toEqual([0, 1]);
  });

  it("re-filters selected conversation history against the current story point and mode", () => {
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [
      knowledge({
        id: "later",
        statement: "The ledger was forged in book two",
        fromStoryEventId: "event-later",
        holder: "character",
      }),
    ];
    const phrases = collectOmittedCharacterPhrases({
      profile,
      body: "",
      point: { bookProjectId: "book-1", storyEventId: "event-early", sequence: null },
      edges: [{ earlierId: "event-early", laterId: "event-later" }],
      mode: "drafting",
    });
    const allowed = "Mara keeps the quay office ledger.";
    const filtered = refilterPriorMessages(
      [
        { id: "m1", role: "user" as const, content: "Mara keeps the quay office ledger." },
        { id: "m2", role: "assistant" as const, content: "Earlier answer: The ledger was forged in book two." },
      ],
      { mode: "drafting", allowedTexts: [allowed], omittedPhrases: phrases },
    );
    expect(filtered.kept.map((item) => item.id)).toEqual(["m1"]);
    expect(filtered.omittedCount).toBe(1);
  });

  it("omits a paraphrased earlier assistant answer and summary that phrase matching would keep", () => {
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [
      knowledge({
        id: "later",
        statement: "The ledger was forged in book two",
        fromStoryEventId: "event-later",
        holder: "character",
      }),
    ];
    const phrases = collectOmittedCharacterPhrases({
      profile,
      body: "",
      point: { bookProjectId: "book-1", storyEventId: "event-early", sequence: null },
      edges: [{ earlierId: "event-early", laterId: "event-later" }],
      mode: "drafting",
    });
    const paraphrase = "Those account books were faked later in the series.";
    expect(phrases.some((phrase) => paraphrase.includes(phrase))).toBe(false);
    const allowed = "Mara keeps the quay office ledger.";
    const filtered = refilterPriorMessages(
      [
        { id: "m1", role: "user" as const, content: "Mara keeps the quay office ledger." },
        { id: "m2", role: "assistant" as const, content: paraphrase },
      ],
      { mode: "drafting", allowedTexts: [allowed], omittedPhrases: phrases },
    );
    expect(filtered.kept.map((item) => item.id)).toEqual(["m1"]);
    expect(filtered.kept.some((item) => item.content.includes("faked later"))).toBe(false);
    expect(refilterConversationSummary(paraphrase, { mode: "drafting", allowedTexts: [allowed], omittedPhrases: phrases })).toBe(
      "",
    );
  });

  it("omits a paraphrased earlier user message that phrase matching would keep", () => {
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [
      knowledge({
        id: "later",
        statement: "The ledger was forged in book two",
        fromStoryEventId: "event-later",
        holder: "character",
      }),
    ];
    const phrases = collectOmittedCharacterPhrases({
      profile,
      body: "",
      point: { bookProjectId: "book-1", storyEventId: "event-early", sequence: null },
      edges: [{ earlierId: "event-early", laterId: "event-later" }],
      mode: "drafting",
    });
    const paraphrase = "Those account books were faked later in the series.";
    expect(phrases.some((phrase) => paraphrase.includes(phrase))).toBe(false);
    const allowed = "Mara keeps the quay office ledger.";
    const filtered = refilterPriorMessages(
      [{ id: "u1", role: "user" as const, content: paraphrase }],
      { mode: "drafting", allowedTexts: [allowed], omittedPhrases: phrases },
    );
    expect(filtered.kept).toEqual([]);
    expect(filtered.omittedCount).toBe(1);
    const noDossier = refilterPriorMessages(
      [{ id: "u2", role: "user" as const, content: paraphrase }],
      { mode: "drafting", allowedTexts: [allowed], omittedPhrases: [] },
    );
    expect(noDossier.kept).toEqual([]);
  });

  it("does not keep a spoiler-adjacent fragment that only appears inside a longer allowed sentence", () => {
    const allowed = "Mara does not yet know that the ledger was forged in book two.";
    const fragment = "the ledger was forged in book two";
    expect(allowed.includes(fragment)).toBe(true);
    const filtered = refilterPriorMessages(
      [
        { id: "u1", role: "user" as const, content: fragment },
        { id: "a1", role: "assistant" as const, content: fragment },
      ],
      { mode: "drafting", allowedTexts: [allowed], omittedPhrases: [] },
    );
    expect(filtered.kept).toEqual([]);
    expect(refilterConversationSummary(fragment, { mode: "drafting", allowedTexts: [allowed] })).toBe("");
  });

  it("omits unclassified held notes from editorial continuity slices", () => {
    const profile = emptyCharacterDevelopment();
    profile.migrationHold = [
      {
        id: "hold-1",
        heading: "Unclassified",
        text: "Held later-series harbour plan that is not canon.",
        kind: "unclassified",
        fieldPath: "",
        sourceText: "Held later-series harbour plan that is not canon.",
        note: "",
        decision: "retained",
      },
    ];
    const editorial = renderCharacterContextSlice({
      title: "Mara",
      profile,
      slice: "continuity",
      narrativeFilter: slice2NarrativeFilter("editorial"),
    });
    const planning = renderCharacterContextSlice({
      title: "Mara",
      profile,
      slice: "spoiler",
      narrativeFilter: slice2NarrativeFilter("planning"),
    });
    expect(editorial).not.toContain("Held later-series harbour plan");
    expect(planning).toContain("Held later-series harbour plan");
  });

  it("keeps proofreading reference rendering on the pre-slice fallback path", () => {
    const profile = emptyCharacterDevelopment();
    profile.seriesPlan.approval = "approved";
    profile.seriesPlan.intendedFinalState = "She becomes harbour master in the last book";
    const text = referenceText("Freeform later spoiler prose.", JSON.stringify(withCharacterDevelopment({}, profile)), {
      title: "Mara",
      type: "character_dossier",
      mode: "editorial",
      bookIds: ["book-1", "book-2"],
    });
    expect(text).toContain("Freeform later spoiler prose.");
    expect(text).toContain("Established profile — Series plan");
  });

  it("applies Slice 2 filters on Assist reference rendering", () => {
    const profile = emptyCharacterDevelopment();
    profile.seriesPlan.approval = "approved";
    profile.seriesPlan.intendedFinalState = "She becomes harbour master in the last book";
    const text = referenceText("Freeform later spoiler prose.", JSON.stringify(withCharacterDevelopment({}, profile)), {
      title: "Mara",
      type: "character_dossier",
      mode: "editorial",
      bookIds: ["book-1", "book-2"],
      narrativeSlice2: true,
    });
    expect(text).not.toContain("Freeform later spoiler prose.");
    expect(text).not.toContain("She becomes harbour master in the last book");
  });

  it("honors drafting, editorial, and planning modes in assembled writing context", () => {
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [
      knowledge({ id: "reader", statement: "Narrator tip about the forge", holder: "reader" }),
      knowledge({ id: "plan", statement: "She will learn the forger's name", planned: true, holder: "character" }),
    ];
    const fieldsJson = JSON.stringify(withCharacterDevelopment({}, profile));
    const drafting = characterContextFromFields({
      title: "Mara",
      body: "Unstructured quay memory that is not a structured field.",
      fieldsJson,
      projectId: "book-1",
      mode: "drafting",
    });
    const editorial = characterContextFromFields({
      title: "Mara",
      body: "Unstructured quay memory that is not a structured field.",
      fieldsJson,
      projectId: "book-1",
      mode: "editorial",
    });
    const planning = characterContextFromFields({
      title: "Mara",
      body: "Unstructured quay memory that is not a structured field.",
      fieldsJson,
      projectId: "book-1",
      mode: "planning",
      allowFuturePlans: true,
    });
    expect(drafting).not.toContain("Narrator tip about the forge");
    expect(drafting).not.toContain("Unstructured quay memory");
    expect(editorial).toContain("Narrator tip about the forge");
    expect(editorial).not.toContain("Unstructured quay memory");
    expect(planning).toContain("She will learn the forger's name");
    expect(planning).toContain("Unstructured quay memory");
  });
});

const analysisRuntime = {
  configured: true,
  model: "test-model",
  limits: {
    maxInputChars: 600_000,
    maxOutputTokens: 2_000,
    analysisOutputTokens: 2_000,
    maxRequestsPerHour: 30,
    monthlyTokenCap: 3_000_000,
    requestTimeoutSeconds: 30,
    maxToolCalls: 0,
    maxToolRounds: 0,
    maxToolResultChars: 1_000,
  },
};

describe("A3 Slice 2 export and analysis consumers", () => {
  let t: TestDb;

  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  });

  afterEach(async () => {
    await t.cleanup();
  });

  it("omits later-series plan text and unstructured dossier material from drafting export fields and body", async () => {
    const profile = emptyCharacterDevelopment();
    profile.seriesPlan.approval = "approved";
    profile.seriesPlan.intendedFinalState = "She becomes harbour master in the last book";
    const current = await getRecord(t.db, IDS.project, IDS.dossier);
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: current.currentRevision,
      body: "Unstructured quay memory that is not a structured field.",
      fields: withCharacterDevelopment(current.fields, profile),
    });
    const bundle = await exportContextBundle(t.db, IDS.project, {
      recordIds: [IDS.dossier],
      characterMode: "drafting",
      focusRecordId: IDS.chapter,
    });
    const dossier = bundle.records.find((record) => record.id === IDS.dossier)!;
    const fieldsText = JSON.stringify(dossier.fields);
    expect(dossier.body).not.toContain("Unstructured quay memory");
    expect(dossier.body).not.toContain("She becomes harbour master in the last book");
    expect(fieldsText).not.toContain("Unstructured quay memory");
    expect(fieldsText).not.toContain("She becomes harbour master in the last book");
  });

  it("omits unstructured dossier body from World Bible export when the development overlay is empty", async () => {
    const { buildWorldBibleExportModel } = await import("@/server/services/worldBibleModel");
    const model = await buildWorldBibleExportModel(t.db, IDS.project, { recordIds: [IDS.dossier] }, { mode: "full" });
    const dossier = model.entries.find((entry) => entry.record.id === IDS.dossier);
    expect(dossier?.body ?? "").not.toContain("Archivist. Thirty years old.");
    expect(dossier?.record.body ?? "").not.toContain("Archivist. Thirty years old.");
  });

  it("honors the original drafting mode on analysis resume and further analysis", async () => {
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [
      {
        id: "reader-tip",
        kind: "knowledge",
        statement: "Narrator tip about the forge",
        approval: "approved",
        planned: false,
        bookProjectId: IDS.project,
        fromStoryEventId: null,
        untilStoryEventId: null,
        sceneRecordId: null,
        holder: "reader",
        aiVisibility: "include",
        establishedFactId: null,
        provenance: { origin: "author", note: "" },
      },
    ];
    const current = await getRecord(t.db, IDS.project, IDS.dossier);
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: current.currentRevision,
      fields: withCharacterDevelopment(current.fields, profile),
    });

    const prep = await prepareCharacterAnalysis(t.db, analysisRuntime, {
      projectId: IDS.project,
      characterRecordIds: [IDS.dossier],
      scopeKind: "chapter",
      scopeSpec: { chapterRecordId: IDS.chapter },
      actions: ["motivations"],
      writingMode: "drafting",
    });
    expect(prep.sharedContextText).not.toContain("Narrator tip about the forge");
    await t.db.characterAnalysisRun.update({ where: { id: prep.runId }, data: { status: "cancelled" } });

    await expect(
      prepareCharacterAnalysis(t.db, analysisRuntime, {
        projectId: IDS.project,
        characterRecordIds: [IDS.dossier],
        scopeKind: "chapter",
        scopeSpec: { chapterRecordId: IDS.chapter },
        actions: ["motivations"],
        resumeRunId: prep.runId,
      }),
    ).rejects.toThrow(/original analysis writing mode/);

    await expect(
      prepareCharacterAnalysis(t.db, analysisRuntime, {
        projectId: IDS.project,
        characterRecordIds: [IDS.dossier],
        scopeKind: "chapter",
        scopeSpec: { chapterRecordId: IDS.chapter },
        actions: ["motivations"],
        resumeRunId: prep.runId,
        writingMode: "editorial",
      }),
    ).rejects.toThrow(/original analysis writing mode/);

    const resumed = await prepareCharacterAnalysis(t.db, analysisRuntime, {
      projectId: IDS.project,
      characterRecordIds: [IDS.dossier],
      scopeKind: "chapter",
      scopeSpec: { chapterRecordId: IDS.chapter },
      actions: ["motivations"],
      resumeRunId: prep.runId,
      writingMode: "drafting",
    });
    expect(resumed.sharedContextText).not.toContain("Narrator tip about the forge");

    const { runCharacterAnalysis } = await import("@/server/services/characterAnalysisService");
    const excerpt = "she had checked it every morning";
    const finished = await prepareCharacterAnalysis(t.db, analysisRuntime, {
      projectId: IDS.project,
      characterRecordIds: [IDS.dossier],
      scopeKind: "chapter",
      scopeSpec: { chapterRecordId: IDS.chapter },
      actions: ["motivations"],
      writingMode: "drafting",
    });
    const run = await runCharacterAnalysis(
      t.db,
      {
        async *stream() {},
        async structured() {
          return {
            status: "complete" as const,
            text: JSON.stringify({
              findings: [
                {
                  action: "motivations",
                  observation: "Mara checks the ledger daily.",
                  supportingEvidence: [excerpt],
                  sourceRefs: [{ recordId: IDS.chapter, excerpt, occurrence: 1, kind: "manuscript" }],
                  characterRecordId: IDS.dossier,
                  characterName: "Mara Venn",
                  storyLocation: {
                    bookProjectId: IDS.project,
                    bookLabel: "Test novel",
                    chapterRecordId: IDS.chapter,
                    chapterTitle: "Chapter 1",
                    sceneRecordId: "",
                    sceneTitle: "",
                    storyEventId: "",
                    storyPositionLabel: "Chapter 1",
                  },
                  reasoning: "Habitual checking supports a duty-driven motivation.",
                  uncertain: false,
                  uncertaintyNote: "",
                  suggestedAction: {
                    kind: "profile_field",
                    targetPath: "psychology.coreMotivation",
                    value: "Keep the ledger accurate",
                    reviewCheck: "",
                  },
                  planComparison: "completed_milestone",
                  deliberateChoiceAssessment: "unclear",
                },
              ],
            }),
            usage: { inputTokens: 10, outputTokens: 8, totalTokens: 18 },
          };
        },
      },
      finished,
      new AbortController().signal,
    );
    const further = await requestFurtherAnalysis(t.db, analysisRuntime, IDS.project, run.id, run.findings[0]!.id);
    expect(further.sharedContextText).not.toContain("Narrator tip about the forge");
  });
});
