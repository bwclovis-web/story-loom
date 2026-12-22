import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  CHARACTER_DEVELOPMENT_KEY,
  emptyCharacterDevelopment,
  withCharacterDevelopment,
  type KnowledgeItem,
} from "@/domain/characterDevelopment";
import { createWorkspaceBackup, restoreWorkspaceBackup } from "@/server/services/backupService";
import { getRecord, updateRecord } from "@/server/services/recordService";
import { createTestDb, IDS, seedProject, type TestDb } from "../helpers";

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
    persistMode: "named_books",
    persistBookProjectIds: [IDS.project, "prj_missing_named"],
    ...partial,
  };
}

describe("character development named-book recovery", () => {
  let source: TestDb;
  let target: TestDb;

  beforeEach(async () => {
    source = await createTestDb();
    target = await createTestDb();
    await seedProject(source.db);
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [knowledge({ id: "know_named_01", statement: "Knows the quay office" })];
    const current = await getRecord(source.db, IDS.project, IDS.dossier);
    await updateRecord(source.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: current.currentRevision,
      fields: withCharacterDevelopment({ ...current.fields }, profile),
    });
  });

  afterEach(async () => {
    await source.cleanup();
    await target.cleanup();
  });

  it("preserves named-book IDs on restore and reports unresolved IDs", async () => {
    const backup = await createWorkspaceBackup(source.db, IDS.workspace);
    const outcome = await restoreWorkspaceBackup(target.db, JSON.stringify(backup), { idStrategy: "preserve" });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;

    const restored = await getRecord(target.db, IDS.project, IDS.dossier);
    const overlay = restored.fields[CHARACTER_DEVELOPMENT_KEY] as {
      version: number;
      knowledge: Array<{ persistMode?: string; persistBookProjectIds?: string[] }>;
    };
    expect(overlay.version).toBe(1);
    expect(overlay.knowledge[0]?.persistMode).toBe("named_books");
    expect(overlay.knowledge[0]?.persistBookProjectIds).toEqual([IDS.project, "prj_missing_named"]);
    expect(outcome.unresolvedNamedBookKnowledge).toEqual([
      { recordId: IDS.dossier, knowledgeId: "know_named_01", projectId: "prj_missing_named" },
    ]);
  });

  it("remaps live named-book IDs, keeps unresolved IDs, and reports them", async () => {
    const backup = await createWorkspaceBackup(source.db, IDS.workspace);
    const outcome = await restoreWorkspaceBackup(source.db, backup, { idStrategy: "remap" });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;

    const remappedProjectId = outcome.projects[0]!.id;
    expect(remappedProjectId).not.toBe(IDS.project);
    const copy = await createWorkspaceBackup(source.db, outcome.workspaceId);
    const dossier = copy.records.find((row) => row.title === "Mara Venn");
    expect(dossier).toBeTruthy();
    const restored = await getRecord(source.db, remappedProjectId, dossier!.id);
    const overlay = restored.fields[CHARACTER_DEVELOPMENT_KEY] as {
      knowledge: Array<{ persistBookProjectIds?: string[] }>;
    };
    expect(overlay.knowledge[0]?.persistBookProjectIds).toEqual([remappedProjectId, "prj_missing_named"]);
    expect(outcome.unresolvedNamedBookKnowledge).toEqual([
      { recordId: dossier!.id, knowledgeId: "know_named_01", projectId: "prj_missing_named" },
    ]);
  });
});
