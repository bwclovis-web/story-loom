import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  classifyEditorialDialogue,
  findEditorialMatches,
} from "@/domain/editorialVocabulary";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createWorkspaceBackup, restoreWorkspaceBackup, validateWorkspaceBackup } from "@/server/services/backupService";
import {
  addEditorialDismissal,
  addEditorialException,
  addEditorialPreference,
  listProjectEditorialVocabulary,
  listSeriesEditorialPreferences,
  previewSeriesEditorialDeletion,
  setEditorialThreshold,
} from "@/server/services/editorialVocabularyService";
import { runEditorialOccurrenceReport } from "@/server/services/editorialOccurrenceService";
import { createProject } from "@/server/services/projectService";
import { applyDetachFromSeries } from "@/server/services/seriesDetachApplyService";
import { previewDetachFromSeries } from "@/server/services/seriesDetachPreviewService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { applySeriesTrash, previewTrashSeries } from "@/server/services/seriesTrashService";
import { deleteFromTrash, restoreProject, trashProject } from "@/server/services/trashService";
import { createTestDb, createTestDbThrough, IDS, seedProject, type TestDb } from "../helpers";

describe("editorial matching", () => {
  it("matches whole words case-insensitively and treats apostrophes as equivalent", () => {
    expect(findEditorialMatches("Don't stop.", "don't", "whole")).toHaveLength(1);
    expect(findEditorialMatches("Don’t stop.", "don't", "whole")).toHaveLength(1);
    expect(findEditorialMatches("catalog", "cat", "whole")).toHaveLength(0);
    expect(findEditorialMatches("well-known", "well", "whole")).toHaveLength(0);
    expect(findEditorialMatches("well-known", "well", "partial")).toHaveLength(1);
  });

  it("labels reliable dialogue and leaves uncertain quotes unresolved", () => {
    const text = 'She said "just wait" and then left.';
    const start = text.indexOf("just");
    expect(classifyEditorialDialogue(text, start, start + 4)).toBe("dialogue");
    expect(classifyEditorialDialogue("just wait", 0, 4)).toBe("narration");
    expect(classifyEditorialDialogue('He wrote "just', 10, 14)).toBe("unresolved");
  });
});

describe("editorial store", () => {
  let t: TestDb;

  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  }, 30000);

  afterEach(async () => {
    await t.cleanup();
  });

  it("records preferences without changing manuscript text", async () => {
    const before = await t.db.record.findUniqueOrThrow({ where: { id: IDS.chapter } });
    await addEditorialPreference(t.db, {
      projectId: IDS.project,
      kind: "avoid",
      phrase: "ledger",
    });
    const after = await t.db.record.findUniqueOrThrow({ where: { id: IDS.chapter } });
    expect(after.body).toBe(before.body);
    expect(after.currentRevision).toBe(before.currentRevision);
    const lists = await listProjectEditorialVocabulary(t.db, IDS.project);
    expect(lists.projectPreferences).toHaveLength(1);
    expect(lists.projectPreferences[0]?.phrase).toBe("ledger");
  });

  it("reports chapter occurrences and does not rewrite prose", async () => {
    await addEditorialPreference(t.db, { projectId: IDS.project, kind: "avoid", phrase: "ledger" });
    await addEditorialPreference(t.db, {
      projectId: IDS.project,
      kind: "preferred",
      phrase: "archive",
    });
    const report = await runEditorialOccurrenceReport(t.db, {
      projectId: IDS.project,
      hasDrafts: false,
      draftId: null,
    });
    expect(report.hits.length).toBeGreaterThan(0);
    expect(report.hits.every((hit) => hit.recordId === IDS.chapter)).toBe(true);
    const chapter = await t.db.record.findUniqueOrThrow({ where: { id: IDS.chapter } });
    expect(chapter.body).toContain("ledger");
  });

  it("records exceptions, dismissals, and thresholds", async () => {
    const preference = await addEditorialPreference(t.db, {
      projectId: IDS.project,
      kind: "avoid",
      phrase: "ledger",
    });
    await addEditorialException(t.db, {
      projectId: IDS.project,
      preferenceId: preference.id,
      contextKind: "dialogue",
    });
    const chapter = await t.db.record.findUniqueOrThrow({ where: { id: IDS.chapter } });
    const start = chapter.body.indexOf("ledger");
    await addEditorialDismissal(t.db, {
      projectId: IDS.project,
      preferenceId: preference.id,
      recordId: chapter.id,
      revisionNumber: chapter.currentRevision,
      startOffset: start,
      endOffset: start + 6,
      excerpt: "ledger",
      reason: "intentional",
    });
    await setEditorialThreshold(t.db, {
      projectId: IDS.project,
      scopeKind: "global",
      threshold: 3,
    });
    const lists = await listProjectEditorialVocabulary(t.db, IDS.project);
    expect(lists.exceptions).toHaveLength(1);
    expect(lists.dismissals).toHaveLength(1);
    expect(lists.thresholds[0]?.threshold).toBe(3);
  });
});

describe("editorial recovery", () => {
  let t: TestDb;

  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  }, 30000);

  afterEach(async () => {
    await t.cleanup();
  });

  it("writes format version 3 and restores editorial rows", async () => {
    await addEditorialPreference(t.db, { projectId: IDS.project, kind: "avoid", phrase: "ledger" });
    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    expect(backup.formatVersion).toBe(3);
    if (backup.formatVersion !== 3) throw new Error("expected version 3");
    expect(backup.editorialPreferences).toHaveLength(1);

    const target = await createTestDb();
    try {
      const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      const lists = await listProjectEditorialVocabulary(target.db, IDS.project);
      expect(lists.projectPreferences).toHaveLength(1);
    } finally {
      await target.cleanup();
    }
  });

  it("restores empty editorial lists from a version 1 or 2 backup", async () => {
    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    expect(backup.formatVersion === 1 || backup.formatVersion === 2).toBe(true);
    const target = await createTestDb();
    try {
      const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      const lists = await listProjectEditorialVocabulary(target.db, IDS.project);
      expect(lists.projectPreferences).toHaveLength(0);
    } finally {
      await target.cleanup();
    }
  });

  it("refuses version 3 when the editorial schema is absent", async () => {
    await addEditorialPreference(t.db, { projectId: IDS.project, kind: "avoid", phrase: "ledger" });
    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    const bare = await createTestDbThroughWithoutEditorial();
    try {
      const validation = await validateWorkspaceBackup(bare.db, backup, { idStrategy: "preserve" });
      expect(validation.ok).toBe(false);
    } finally {
      await bare.cleanup();
    }
  });

  it("refuses a version 3 restore onto a database without editorial tables and writes nothing", async () => {
    await addEditorialPreference(t.db, { projectId: IDS.project, kind: "avoid", phrase: "ledger" });
    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    const bare = await createTestDbThroughWithoutEditorial();
    try {
      const before = {
        workspaces: await bare.db.workspace.count(),
        projects: await bare.db.project.count(),
        records: await bare.db.record.count(),
      };
      const restored = await restoreWorkspaceBackup(bare.db, backup, { idStrategy: "preserve" });
      expect(restored.ok).toBe(false);
      expect(await bare.db.workspace.count()).toBe(before.workspaces);
      expect(await bare.db.project.count()).toBe(before.projects);
      expect(await bare.db.record.count()).toBe(before.records);
    } finally {
      await bare.cleanup();
    }
  });

  it("remaps editorial preference citations on restore as a new workspace", async () => {
    const preference = await addEditorialPreference(t.db, {
      projectId: IDS.project,
      kind: "avoid",
      phrase: "ledger",
    });
    await addEditorialException(t.db, {
      projectId: IDS.project,
      preferenceId: preference.id,
      contextKind: "dialogue",
    });
    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    expect(backup.formatVersion).toBe(3);
    const target = await createTestDb();
    try {
      const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "remap" });
      expect(restored.ok).toBe(true);
      if (!restored.ok) throw new Error("expected restore");
      const restoredProjectId = restored.projects[0]?.id;
      expect(restoredProjectId).toBeTruthy();
      const lists = await listProjectEditorialVocabulary(target.db, restoredProjectId!);
      expect(lists.projectPreferences).toHaveLength(1);
      expect(lists.projectPreferences[0]?.id).not.toBe(preference.id);
      expect(lists.exceptions).toHaveLength(1);
      expect(lists.exceptions[0]?.preferenceId).toBe(lists.projectPreferences[0]?.id);
    } finally {
      await target.cleanup();
    }
  });
});

async function createTestDbThroughWithoutEditorial() {
  return createTestDbThrough("20261218030000_series_identity");
}

describe("editorial trash", () => {
  let t: TestDb;

  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  }, 30000);

  afterEach(async () => {
    await t.cleanup();
  });

  it("hides project-owned rows with the project and restores access", async () => {
    await addEditorialPreference(t.db, { projectId: IDS.project, kind: "avoid", phrase: "ledger" });
    await trashProject(t.db, { projectId: IDS.project, actor: "author" });
    await expect(listProjectEditorialVocabulary(t.db, IDS.project)).rejects.toThrow();
    await restoreProject(t.db, { projectId: IDS.project, actor: "author" });
    const lists = await listProjectEditorialVocabulary(t.db, IDS.project);
    expect(lists.projectPreferences).toHaveLength(1);
  });
});

describe("editorial series recovery", () => {
  let t: TestDb;
  const previousReader = process.env.WORDLY_SERIES_MEMBERSHIP_READER;

  beforeEach(async () => {
    process.env.WORDLY_SERIES_MEMBERSHIP_READER = "on";
    t = await createTestDb();
    await seedProject(t.db);
  }, 30000);

  afterEach(async () => {
    if (previousReader === undefined) delete process.env.WORDLY_SERIES_MEMBERSHIP_READER;
    else process.env.WORDLY_SERIES_MEMBERSHIP_READER = previousReader;
    await t.cleanup();
  });

  it("stops inheriting series preferences after detach and keeps series-owned rows", async () => {
    const series = await createSeries(t.db, { workspaceId: IDS.workspace, name: "Ledger Cycle" });
    await createSeriesMembership(t.db, { seriesId: series.id, projectId: IDS.project });
    const preference = await addEditorialPreference(t.db, {
      seriesId: series.id,
      workspaceId: IDS.workspace,
      kind: "avoid",
      phrase: "ledger",
    });
    const before = await listProjectEditorialVocabulary(t.db, IDS.project);
    expect(before.seriesPreferences.map((row) => row.id)).toContain(preference.id);

    const preview = await previewDetachFromSeries(t.db, {
      workspaceId: IDS.workspace,
      seriesId: series.id,
      projectId: IDS.project,
    });
    expect(preview.status).toBe("ready");
    if (preview.status !== "ready") throw new Error("expected detach preview");
    const detached = await applyDetachFromSeries(t.db, {
      workspaceId: IDS.workspace,
      seriesId: series.id,
      projectId: IDS.project,
      previewToken: preview.preview.previewToken,
      confirmed: true,
    });
    expect(detached.status).toBe("applied");

    const after = await listProjectEditorialVocabulary(t.db, IDS.project);
    expect(after.seriesAvailable).toBe(false);
    expect(after.seriesPreferences).toHaveLength(0);
    expect(await listSeriesEditorialPreferences(t.db, IDS.workspace, series.id)).toHaveLength(1);
  });

  it("names series deletion rows, keeps surviving citations, and reports them unresolved", async () => {
    const series = await createSeries(t.db, { workspaceId: IDS.workspace, name: "Ledger Cycle" });
    await createSeriesMembership(t.db, { seriesId: series.id, projectId: IDS.project });
    const preference = await addEditorialPreference(t.db, {
      seriesId: series.id,
      workspaceId: IDS.workspace,
      kind: "avoid",
      phrase: "ledger",
    });
    const exception = await addEditorialException(t.db, {
      projectId: IDS.project,
      preferenceId: preference.id,
      contextKind: "dialogue",
    });
    const chapter = await t.db.record.findUniqueOrThrow({ where: { id: IDS.chapter } });
    const start = chapter.body.indexOf("ledger");
    await addEditorialDismissal(t.db, {
      projectId: IDS.project,
      preferenceId: preference.id,
      recordId: chapter.id,
      revisionNumber: chapter.currentRevision,
      startOffset: start,
      endOffset: start + 6,
      excerpt: "ledger",
    });
    await setEditorialThreshold(t.db, {
      projectId: IDS.project,
      scopeKind: "term",
      preferenceId: preference.id,
      threshold: 2,
    });

    const detachPreview = await previewDetachFromSeries(t.db, {
      workspaceId: IDS.workspace,
      seriesId: series.id,
      projectId: IDS.project,
    });
    expect(detachPreview.status).toBe("ready");
    if (detachPreview.status !== "ready") throw new Error("expected detach preview");
    expect(
      (
        await applyDetachFromSeries(t.db, {
          workspaceId: IDS.workspace,
          seriesId: series.id,
          projectId: IDS.project,
          previewToken: detachPreview.preview.previewToken,
          confirmed: true,
        })
      ).status,
    ).toBe("applied");

    const trashPreview = await previewTrashSeries(t.db, { workspaceId: IDS.workspace, seriesId: series.id });
    expect(trashPreview.status).toBe("ready");
    if (trashPreview.status !== "ready") throw new Error("expected trash preview");
    expect(
      (
        await applySeriesTrash(t.db, {
          operation: "trash",
          workspaceId: IDS.workspace,
          seriesId: series.id,
          previewToken: trashPreview.preview.previewToken,
          confirmed: true,
        })
      ).status,
    ).toBe("applied");

    const preview = await previewSeriesEditorialDeletion(t.db, series.id);
    expect(preview.seriesOwned.some((row) => row.id === preference.id && row.label.includes("ledger"))).toBe(true);
    expect(preview.survivingCitations.some((row) => row.id === exception.id)).toBe(true);
    expect(preview.survivingCitations.some((row) => row.kind === "dismissal")).toBe(true);
    expect(preview.survivingCitations.some((row) => row.kind === "threshold")).toBe(true);

    const backupsDir = mkdtempSync(path.join(tmpdir(), "wordly-editorial-delete-"));
    const deleted = await deleteFromTrash(
      t.db,
      { kind: "series", seriesId: series.id },
      { databaseFile: t.file, backupsDir, actor: "author" },
    );
    expect(deleted.ok).toBe(true);

    const lists = await listProjectEditorialVocabulary(t.db, IDS.project);
    expect(lists.exceptions.find((row) => row.id === exception.id)?.citationStatus).toBe("unresolved");
    expect(lists.dismissals[0]?.citationStatus).toBe("unresolved");
    expect(lists.thresholds.find((row) => row.preferenceId === preference.id)?.citationStatus).toBe("unresolved");
    expect(await t.db.editorialPreference.count({ where: { id: preference.id } })).toBe(0);
    expect(await t.db.editorialException.count({ where: { id: exception.id } })).toBe(1);

    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    expect(backup.formatVersion).toBe(3);
    const target = await createTestDb();
    try {
      const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      if (!restored.ok) throw new Error("expected restore");
      expect(restored.unresolvedEditorialCitations.some((row) => row.id === exception.id)).toBe(true);
      const restoredLists = await listProjectEditorialVocabulary(target.db, IDS.project);
      expect(restoredLists.exceptions.find((row) => row.id === exception.id)?.citationStatus).toBe("unresolved");
    } finally {
      await target.cleanup();
    }
  });

  it("refuses series-level editorial vocabulary on a partial Series schema", async () => {
    await addEditorialPreference(t.db, { projectId: IDS.project, kind: "avoid", phrase: "ledger" });
    await t.db.$executeRawUnsafe("PRAGMA foreign_keys = OFF");
    await t.db.$executeRawUnsafe('DROP TABLE "SeriesMembership"');
    await t.db.$executeRawUnsafe("PRAGMA foreign_keys = ON");

    const lists = await listProjectEditorialVocabulary(t.db, IDS.project);
    expect(lists.available).toBe(true);
    expect(lists.projectPreferences).toHaveLength(1);
    expect(lists.seriesAvailable).toBe(false);
    expect(lists.seriesRefusal).toMatch(/partial/i);
    expect(lists.seriesPreferences).toHaveLength(0);

    await expect(
      addEditorialPreference(t.db, {
        seriesId: "ser_missing",
        workspaceId: IDS.workspace,
        kind: "avoid",
        phrase: "archive",
      }),
    ).rejects.toThrow(/series name is not used|partial|Series identity/i);

    await createProject(t.db, {
      id: "prj_test_label",
      workspaceId: IDS.workspace,
      title: "Labeled book",
    });
    await t.db.project.update({ where: { id: IDS.project }, data: { seriesName: "Leftover Label" } });
    const again = await listProjectEditorialVocabulary(t.db, IDS.project);
    expect(again.seriesId).toBeNull();
    expect(again.seriesName).toBeNull();
  });
});
