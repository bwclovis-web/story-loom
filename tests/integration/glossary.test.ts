import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WEAVE_CITATION_TYPES } from "@/domain/referenceCapabilities";
import { isLinkableReferenceType } from "@/domain/recordTypes";
import { createTestDb, IDS, makePackage, seedProject, type TestDb } from "../helpers";
import { applyChangePackage } from "@/server/services/changePackageService";
import {
  approveGlossaryTerm,
  createGlossaryTerm,
  getGlossaryTerm,
  listGlossaryTerms,
  restoreGlossaryTerm,
  trashGlossaryTerm,
  updateGlossaryTerm,
} from "@/server/services/glossaryService";
import { linkReference } from "@/server/services/linkService";
import { createRecord, listCodexEntries, listReferenceChoices } from "@/server/services/recordService";
import { searchContextReferences } from "@/server/services/searchService";
import { buildManuscriptExportContext } from "@/server/services/manuscriptExportCompile";
import { MutationRejectedError } from "@/server/services/errors";
import { addRecordCard, createBoard } from "@/server/services/boardService";
import { proposeExtractedFacts } from "@/server/services/establishedFactService";
import { previewReferenceCopy } from "@/server/services/referenceCopyService";
import { createProject, createWorkspace } from "@/server/services/projectService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { listAvailableReferences } from "@/server/services/seriesBibleService";
import { listReferencePickerEntries } from "@/server/services/referencePickerService";
import { addWeaveBeat, addWeaveBeatWorldRef, createWeaveGrid } from "@/server/services/weaveService";

describe("structured glossary", () => {
  let t: TestDb;

  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await t.cleanup();
  });

  it("creates a dedicated term, keeps identity after rename, and defaults to draft author-only", async () => {
    const created = await createGlossaryTerm(t.db, IDS.project, {
      title: "Quay bell",
      term: { definition: "The harbor signal.", alternatives: ["harbor bell"], pronunciation: "" },
    });
    expect(created.record.type).toBe("glossary_term");
    expect(created.record.authorityStatus).toBe("draft");
    expect(created.term.visibility).toBe("author");
    expect(created.term.pronunciation).toBe("");
    const renamed = await updateGlossaryTerm(t.db, IDS.project, {
      recordId: created.record.id,
      expectedRevision: created.record.currentRevision,
      title: "Harbor bell",
      term: { definition: "The harbor signal.", alternatives: ["quay bell"] },
    });
    expect(renamed.record.id).toBe(created.record.id);
    expect(renamed.record.title).toBe("Harbor bell");
    const found = await listGlossaryTerms(t.db, IDS.project, { q: "quay" });
    expect(found.map((item) => item.record.id)).toEqual([created.record.id]);
    const alpha = await listGlossaryTerms(t.db, IDS.project, { letter: "H" });
    expect(alpha[0]?.record.id).toBe(created.record.id);
  });

  it("keeps homonyms as distinct identities and refuses approval without a definition", async () => {
    const first = await createGlossaryTerm(t.db, IDS.project, {
      title: "Tally",
      term: { definition: "A guild count." },
    });
    const second = await createGlossaryTerm(t.db, IDS.project, {
      title: "Tally",
      term: { definition: "A harbor mark." },
    });
    expect(first.record.id).not.toBe(second.record.id);
    const blank = await createGlossaryTerm(t.db, IDS.project, { title: "Blank tally" });
    await expect(
      approveGlossaryTerm(t.db, IDS.project, {
        recordId: blank.record.id,
        expectedRevision: blank.record.currentRevision,
      }),
    ).rejects.toBeInstanceOf(MutationRejectedError);
  });

  it("refuses generic create, manuscript links, copy, boards, and facts, and still finds the term as a standalone reference", async () => {
    await expect(
      createRecord(t.db, IDS.project, {
        type: "glossary_term",
        title: "Generic term",
        authorityStatus: "draft",
        fields: {},
      }),
    ).rejects.toBeInstanceOf(MutationRejectedError);

    const created = await createGlossaryTerm(t.db, IDS.project, {
      title: "Salt tally",
      term: { definition: "A guild count." },
    });
    await expect(linkReference(t.db, IDS.project, IDS.chapter, created.record.id)).rejects.toBeInstanceOf(MutationRejectedError);
    expect(isLinkableReferenceType("glossary_term")).toBe(true);
    const choices = await listReferenceChoices(t.db, IDS.project);
    expect(choices.some((choice) => choice.id === created.record.id)).toBe(false);
    const codex = await listCodexEntries(t.db, IDS.project);
    expect(codex.some((entry) => entry.id === created.record.id)).toBe(false);
    const hits = await searchContextReferences(t.db, { projectId: IDS.project, query: "Salt tally" });
    expect(hits.some((hit) => hit.id === created.record.id)).toBe(true);

    const board = await createBoard(t.db, IDS.project, { title: "Harbor board", templateKey: "blank" });
    await expect(
      addRecordCard(t.db, IDS.project, board.id, { recordId: created.record.id, x: 0, y: 0 }),
    ).rejects.toBeInstanceOf(MutationRejectedError);
    await expect(
      proposeExtractedFacts(t.db, IDS.project, {
        subjectRecordId: created.record.id,
        evidenceKind: "planned",
        statements: ["A counted mark."],
      }),
    ).rejects.toBeInstanceOf(MutationRejectedError);
    const copy = await previewReferenceCopy(t.db, {
      viewingProjectId: IDS.project,
      sourceRecordIds: [created.record.id],
      destinationProjectIds: [IDS.project],
    });
    expect(copy.status).toBe("rejected");
  });

  it("creates a validated glossary term through a change package and refuses an unstructured create", async () => {
    const ok = await applyChangePackage(
      t.db,
      makePackage({
        summary: "Create a glossary term",
        operations: [
          {
            op: "create_record",
            type: "glossary_term",
            title: "Ledger wet",
            body: "",
            fields: {
              glossaryTerm: {
                version: 1,
                definition: "A soaked archive mark.",
                alternatives: [],
                pronunciation: "",
                examples: [],
                categories: [],
                associations: [],
                citations: [IDS.world],
                visibility: "author",
              },
            },
            authorityStatus: "draft",
          },
        ],
      }),
      { projectId: IDS.project },
    );
    expect(ok.status).toBe("applied");

    const refused = await applyChangePackage(
      t.db,
      makePackage({
        summary: "Unstructured glossary create",
        operations: [
          {
            op: "create_record",
            type: "glossary_term",
            title: "Loose term",
            body: "No structured fields.",
            fields: {},
            authorityStatus: "draft",
          },
        ],
      }),
      { projectId: IDS.project },
    );
    expect(refused.status).toBe("rejected");
  });

  it("trashes and restores a term and keeps the beta-reader appendix free of glossary terms", async () => {
    const created = await createGlossaryTerm(t.db, IDS.project, {
      title: "Approved tally",
      term: { definition: "A counted mark." },
      authorityStatus: "approved",
    });
    const exported = await buildManuscriptExportContext(t.db, IDS.project, {
      sceneTitles: false,
      betaReader: { glossaryAppendix: true },
    });
    expect(exported.glossaryAppendix?.some((entry) => entry.title === "Approved tally")).toBe(false);
    await trashGlossaryTerm(t.db, IDS.project, created.record.id);
    await expect(getGlossaryTerm(t.db, IDS.project, created.record.id)).rejects.toThrow(/not found/);
    const restored = await restoreGlossaryTerm(t.db, IDS.project, created.record.id);
    expect(restored.record.id).toBe(created.record.id);
  });

  it("keeps series-scoped terms readable in a confirmed sibling and editable only at home", async () => {
    vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
    const workspace = await createWorkspace(t.db, { id: "wsp_glossary_series", name: "Glossary series" });
    const home = await createProject(t.db, { id: "prj_glossary_home", workspaceId: workspace.id, title: "Home ledger" });
    const sibling = await createProject(t.db, {
      id: "prj_glossary_sib",
      workspaceId: workspace.id,
      title: "Sibling ledger",
    });
    const series = await createSeries(t.db, { id: "ser_glossary", workspaceId: workspace.id, name: "Glossary cycle" });
    await createSeriesMembership(t.db, { seriesId: series.id, projectId: home.id, seriesPosition: 1 });
    await createSeriesMembership(t.db, { seriesId: series.id, projectId: sibling.id, seriesPosition: 2 });

    const shared = await createGlossaryTerm(t.db, home.id, {
      title: "Shared tally",
      term: { definition: "A series count." },
      worldScope: "series",
    });
    const local = await createGlossaryTerm(t.db, home.id, {
      title: "Local tally",
      term: { definition: "A book count." },
      worldScope: "book",
    });
    const siblingList = await listGlossaryTerms(t.db, sibling.id);
    expect(siblingList.map((item) => item.record.id)).toEqual([shared.record.id]);
    expect(siblingList[0]?.home).toBe(false);
    const viewed = await getGlossaryTerm(t.db, sibling.id, shared.record.id);
    expect(viewed.record.id).toBe(shared.record.id);
    await expect(
      updateGlossaryTerm(t.db, sibling.id, {
        recordId: shared.record.id,
        expectedRevision: shared.record.currentRevision,
        title: "Rewritten tally",
      }),
    ).rejects.toBeInstanceOf(MutationRejectedError);
    await expect(getGlossaryTerm(t.db, sibling.id, local.record.id)).rejects.toThrow(/not found/);
  });

  it("omits glossary terms from Weave citation listing and still refuses a Weave cite", async () => {
    const created = await createGlossaryTerm(t.db, IDS.project, {
      title: "Weave tally",
      term: { definition: "A counted mark." },
    });
    expect(WEAVE_CITATION_TYPES).not.toContain("glossary_term");
    const available = await listAvailableReferences(t.db, IDS.project);
    expect(available.some((entry) => entry.record.id === created.record.id)).toBe(true);
    const generic = await listReferencePickerEntries(t.db, IDS.project);
    expect(generic.entries.some((entry) => entry.id === created.record.id)).toBe(true);
    const weaveListed = await listReferencePickerEntries(t.db, IDS.project, WEAVE_CITATION_TYPES);
    expect(weaveListed.entries.some((entry) => entry.id === created.record.id)).toBe(false);
    expect(weaveListed.entries.some((entry) => entry.id === IDS.world)).toBe(true);

    const picker = readFileSync(
      path.resolve(__dirname, "../../src/app/projects/[projectId]/plan/weave/WeaveWorldRefPicker.tsx"),
      "utf8",
    );
    expect(picker).toContain("WEAVE_CITATION_TYPES");
    expect(picker).toContain("loadReferencePickerAction(projectId, WEAVE_CITATION_TYPES)");

    const grid = await createWeaveGrid(t.db, IDS.project, { title: "Glossary grid", viewKind: "original" });
    const beat = await addWeaveBeat(t.db, IDS.project, grid.id, { title: "Harbor beat", x: 1, y: 1 });
    await expect(
      addWeaveBeatWorldRef(t.db, IDS.project, grid.id, beat.id, created.record.id),
    ).rejects.toBeInstanceOf(MutationRejectedError);
    const cited = await addWeaveBeatWorldRef(t.db, IDS.project, grid.id, beat.id, IDS.world);
    expect(cited.worldRefs.map((ref) => ref.recordId)).toEqual([IDS.world]);
  });
});
