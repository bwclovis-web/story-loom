import { afterEach, describe, expect, it, vi } from "vitest";
import { emptyRetrievalMeta } from "@/assistant/retrievalMeta";
import type { RetrievalContext } from "@/server/services/assistantRetrievalService";
import { executeAssistantTool } from "@/server/services/assistantRetrievalService";
import { createWorkspaceBackup, restoreWorkspaceBackup } from "@/server/services/backupService";
import { loadSeriesDevelopment } from "@/server/services/characterDevelopmentService";
import { MutationRejectedError } from "@/server/services/errors";
import { addPlaceRelation } from "@/server/services/placeRelationService";
import { applyProjectTemplate } from "@/server/services/projectTemplateService";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import { createRecord, updateRecord } from "@/server/services/recordService";
import { listSeriesSharedRecords } from "@/server/services/seriesBibleService";
import { updateSeriesSharedFromSibling } from "@/server/services/seriesBibleService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { addWeaveBeat, createWeaveGrid, listSeriesWeaveBeats } from "@/server/services/weaveService";
import { createTestDb, createTestDbThrough, type TestDb } from "../helpers";

const LEGACY_CUTOFF = "20261125180000_manuscript_story_anchors";

function enableReader() {
  vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
}

function context(projectId: string, scope: RetrievalContext["scope"]): RetrievalContext {
  return {
    projectId,
    scope,
    focusRecordId: null,
    draftId: null,
    excludeRecordIds: new Set(),
    maxResultChars: 20_000,
    meta: emptyRetrievalMeta(scope),
  };
}

async function snapshot(db: TestDb["db"]) {
  const [records, revisions, audits, projects] = await Promise.all([
    db.record.count(),
    db.revision.count(),
    db.auditEntry.count(),
    db.project.count(),
  ]);
  return { records, revisions, audits, projects };
}

describe("gated series membership reader", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("keeps exact label siblings while the gate is off, including when membership exists", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Label Press" });
      const gate = await createProject(t.db, { workspaceId: workspace.id, title: "Gate" });
      const quay = await createProject(t.db, { workspaceId: workspace.id, title: "Quay" });
      const other = await createProject(t.db, { workspaceId: workspace.id, title: "Other" });
      const alone = await createProject(t.db, { workspaceId: workspace.id, title: "Alone" });
      await t.db.project.update({ where: { id: gate.id }, data: { seriesName: "Harbor Books", bookName: "Gate" } });
      await t.db.project.update({ where: { id: quay.id }, data: { seriesName: "Harbor Books", bookName: "Quay" } });
      await t.db.project.update({ where: { id: other.id }, data: { seriesName: "harbor books", bookName: "Other" } });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Different shelf" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: gate.id, seriesPosition: 0 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: other.id, seriesPosition: 2 });

      expect(await listSeriesBookProjects(t.db, gate.id)).toEqual([
        { id: gate.id, title: "Gate", bookName: "Gate" },
        { id: quay.id, title: "Quay", bookName: "Quay" },
      ]);
      expect(await listSeriesBookProjects(t.db, alone.id)).toEqual([]);
      const development = await loadSeriesDevelopment(t.db, gate.id);
      expect(development.standalone).toBe(false);
    } finally {
      await t.cleanup();
    }
  });

  it("uses the label on a database with no Series tables when the gate is on", async () => {
    const t = await createTestDbThrough(LEGACY_CUTOFF);
    try {
      enableReader();
      const tables = await t.db.$queryRawUnsafe<Array<{ name: string }>>(
        `SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('Series', 'SeriesMembership')`,
      );
      expect(tables).toEqual([]);
      const workspace = await createWorkspace(t.db, { name: "Legacy Press" });
      const first = await createProject(t.db, { workspaceId: workspace.id, title: "First" });
      const second = await createProject(t.db, { workspaceId: workspace.id, title: "Second" });
      await t.db.project.update({ where: { id: first.id }, data: { seriesName: "Harbor Books", bookName: "One" } });
      await t.db.project.update({ where: { id: second.id }, data: { seriesName: "Harbor Books", bookName: "Two" } });
      const before = await snapshot(t.db);
      expect((await listSeriesBookProjects(t.db, first.id)).map((book) => book.id)).toEqual([first.id, second.id]);
      expect(await snapshot(t.db)).toEqual(before);
      expect(await t.db.$queryRawUnsafe<Array<{ name: string }>>(
        `SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('Series', 'SeriesMembership')`,
      )).toEqual([]);
    } finally {
      await t.cleanup();
    }
  });

  it("refuses a partial Series schema when the gate is on and writes nothing", async () => {
    const t = await createTestDbThrough(LEGACY_CUTOFF);
    try {
      enableReader();
      const workspace = await createWorkspace(t.db, { name: "Partial Press" });
      const project = await createProject(t.db, { workspaceId: workspace.id, title: "Only" });
      await t.db.project.update({ where: { id: project.id }, data: { seriesName: "Harbor Books" } });
      await t.db.$executeRawUnsafe(
        `CREATE TABLE "Series" ("id" TEXT NOT NULL PRIMARY KEY, "workspaceId" TEXT NOT NULL, "name" TEXT NOT NULL, "createdAt" DATETIME NOT NULL, "trashedAt" DATETIME)`,
      );
      const before = await snapshot(t.db);
      await expect(listSeriesBookProjects(t.db, project.id)).rejects.toBeInstanceOf(MutationRejectedError);
      await expect(listSeriesBookProjects(t.db, project.id)).rejects.toThrow(/SERIES_SCHEMA_REQUIRED/);
      expect(await snapshot(t.db)).toEqual(before);
      const tables = await t.db.$queryRawUnsafe<Array<{ name: string }>>(
        `SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'SeriesMembership'`,
      );
      expect(tables).toEqual([]);
    } finally {
      await t.cleanup();
    }
  });

  it("resolves confirmed membership only when the gate is on", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Member Press" });
      const elsewhere = await createWorkspace(t.db, { name: "Other Press" });
      const gate = await createProject(t.db, { workspaceId: workspace.id, title: "Gate book" });
      const quay = await createProject(t.db, { workspaceId: workspace.id, title: "Quay book" });
      const labelOnly = await createProject(t.db, { workspaceId: workspace.id, title: "Label only" });
      const trashed = await createProject(t.db, { workspaceId: workspace.id, title: "Trashed book" });
      const alone = await createProject(t.db, { workspaceId: workspace.id, title: "Standalone" });
      const foreign = await createProject(t.db, { workspaceId: elsewhere.id, title: "Foreign" });
      await t.db.project.update({ where: { id: gate.id }, data: { seriesName: "Stored Harbor", bookName: "Quay" } });
      await t.db.project.update({ where: { id: quay.id }, data: { seriesName: "Another label", bookName: "Gate" } });
      await t.db.project.update({ where: { id: labelOnly.id }, data: { seriesName: "Stored Harbor", bookName: "Label" } });
      await t.db.project.update({ where: { id: trashed.id }, data: { seriesName: "Stored Harbor", bookName: "Hidden" } });
      await t.db.project.update({ where: { id: foreign.id }, data: { seriesName: "Stored Harbor", bookName: "Abroad" } });

      const live = await createSeries(t.db, { workspaceId: workspace.id, name: "Confirmed shelf" });
      const shelved = await createSeries(t.db, { workspaceId: workspace.id, name: "Shelved" });
      const foreignSeries = await createSeries(t.db, { workspaceId: elsewhere.id, name: "Confirmed shelf" });
      await createSeriesMembership(t.db, { seriesId: live.id, projectId: gate.id, seriesPosition: 5 });
      await createSeriesMembership(t.db, { seriesId: live.id, projectId: quay.id, seriesPosition: 0 });
      await createSeriesMembership(t.db, { seriesId: live.id, projectId: trashed.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: foreignSeries.id, projectId: foreign.id });
      await t.db.project.update({ where: { id: trashed.id }, data: { trashedAt: new Date("2024-04-02T00:00:00.000Z") } });

      const shelvedBook = await createProject(t.db, { workspaceId: workspace.id, title: "Shelved book" });
      await t.db.project.update({ where: { id: shelvedBook.id }, data: { seriesName: "Shelved label", bookName: "One" } });
      await createSeriesMembership(t.db, { seriesId: shelved.id, projectId: shelvedBook.id });
      await t.db.series.update({ where: { id: shelved.id }, data: { trashedAt: new Date("2024-05-01T00:00:00.000Z") } });

      enableReader();
      const before = await snapshot(t.db);
      expect(await listSeriesBookProjects(t.db, gate.id)).toEqual([
        { id: quay.id, title: "Quay book", bookName: "Gate" },
        { id: gate.id, title: "Gate book", bookName: "Quay" },
      ]);
      expect(await listSeriesBookProjects(t.db, labelOnly.id)).toEqual([]);
      expect(await listSeriesBookProjects(t.db, alone.id)).toEqual([]);
      expect(await listSeriesBookProjects(t.db, shelvedBook.id)).toEqual([]);
      expect(await listSeriesBookProjects(t.db, foreign.id)).toEqual([{ id: foreign.id, title: "Foreign", bookName: "Abroad" }]);
      expect(await snapshot(t.db)).toEqual(before);
      expect((await loadSeriesDevelopment(t.db, labelOnly.id)).standalone).toBe(true);
      expect((await loadSeriesDevelopment(t.db, gate.id)).standalone).toBe(false);
    } finally {
      await t.cleanup();
    }
  });

  it("shares a series-scoped reference with members and not with an unconfirmed label", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Reference Press" });
      const home = await createProject(t.db, { workspaceId: workspace.id, title: "Home" });
      const member = await createProject(t.db, { workspaceId: workspace.id, title: "Member" });
      const labelOnly = await createProject(t.db, { workspaceId: workspace.id, title: "Label" });
      await t.db.project.update({ where: { id: home.id }, data: { seriesName: "Harbor Books", bookName: "One" } });
      await t.db.project.update({ where: { id: member.id }, data: { seriesName: "Other name", bookName: "Two" } });
      await t.db.project.update({ where: { id: labelOnly.id }, data: { seriesName: "Harbor Books", bookName: "Three" } });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Harbor" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: home.id });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: member.id });
      await createRecord(t.db, home.id, {
        type: "worldbuilding",
        title: "Shared quay",
        body: "Stone.",
        fields: {},
        authorityStatus: "approved",
        recordId: "rec_reader_quay",
      });
      await createRecord(t.db, home.id, {
        type: "worldbuilding",
        title: "Local alley",
        body: "Private.",
        fields: {},
        authorityStatus: "draft",
        recordId: "rec_reader_alley",
      });
      await t.db.record.update({ where: { id: "rec_reader_quay" }, data: { worldScope: "series" } });
      await t.db.record.update({ where: { id: "rec_reader_alley" }, data: { worldScope: "book" } });

      enableReader();
      expect((await listSeriesSharedRecords(t.db, member.id)).map((row) => row.record.id)).toEqual(["rec_reader_quay"]);
      expect(await listSeriesSharedRecords(t.db, labelOnly.id)).toEqual([]);
      expect((await listSeriesSharedRecords(t.db, home.id)).map((row) => row.record.id)).toEqual([]);
      const status = await t.db.record.findUniqueOrThrow({ where: { id: "rec_reader_quay" }, select: { authorityStatus: true, protected: true, projectId: true } });
      expect(status).toEqual({ authorityStatus: "approved", protected: false, projectId: home.id });
    } finally {
      await t.cleanup();
    }
  });

  it("keeps assistant series scope on the resolver and leaves chapter scope and protection unchanged", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Assist Press" });
      const home = await createProject(t.db, { workspaceId: workspace.id, title: "Home" });
      const member = await createProject(t.db, { workspaceId: workspace.id, title: "Member" });
      const labelOnly = await createProject(t.db, { workspaceId: workspace.id, title: "Label" });
      await t.db.project.update({ where: { id: home.id }, data: { seriesName: "Harbor Books" } });
      await t.db.project.update({ where: { id: member.id }, data: { seriesName: "Other name" } });
      await t.db.project.update({ where: { id: labelOnly.id }, data: { seriesName: "Harbor Books" } });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Harbor" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: home.id });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: member.id });
      await createRecord(t.db, home.id, {
        type: "manuscript_chapter",
        title: "Home chapter",
        body: "The lumenwort grew on the home quay.",
        fields: {},
        authorityStatus: "draft",
        recordId: "rec_reader_home_chapter",
      });
      const chapter = await t.db.record.findUniqueOrThrow({ where: { id: "rec_reader_home_chapter" } });
      await createRecord(t.db, member.id, {
        type: "manuscript_chapter",
        title: "Member chapter",
        body: "The lumenwort grew on the member quay.",
        fields: {},
        authorityStatus: "draft",
      });
      await createRecord(t.db, labelOnly.id, {
        type: "manuscript_chapter",
        title: "Label chapter",
        body: "The lumenwort grew on the label quay.",
        fields: {},
        authorityStatus: "draft",
      });

      const search = (projectId: string, scope: RetrievalContext["scope"]) =>
        executeAssistantTool(t.db, context(projectId, scope), "search_project", JSON.stringify({ query: "lumenwort", includeManuscript: true }));

      const off = JSON.parse((await search(home.id, "series")).output) as { hits: Array<{ projectId: string }> };
      expect(off.hits.map((hit) => hit.projectId).sort()).toEqual([home.id, labelOnly.id].sort());

      enableReader();
      const on = JSON.parse((await search(home.id, "series")).output) as { hits: Array<{ projectId: string }> };
      expect(on.hits.map((hit) => hit.projectId).sort()).toEqual([home.id, member.id].sort());
      const chapterScope = JSON.parse((await search(home.id, "chapter")).output) as { hits: Array<{ projectId: string }> };
      expect(chapterScope.hits.every((hit) => hit.projectId === home.id)).toBe(true);

      await expect(
        updateRecord(t.db, home.id, { recordId: chapter.id, expectedRevision: chapter.currentRevision, body: "Changed." }),
      ).rejects.toThrow(/[Pp]rotected/);
      await expect(
        updateSeriesSharedFromSibling(t.db, member.id, {
          recordId: chapter.id,
          expectedRevision: chapter.currentRevision,
          body: "Sibling edit.",
        }),
      ).rejects.toThrow();
      const saved = await t.db.record.findUniqueOrThrow({
        where: { id: chapter.id },
        select: { body: true, protected: true, authorityStatus: true, currentRevision: true },
      });
      expect(saved.body).toBe("The lumenwort grew on the home quay.");
      expect(saved.protected).toBe(true);
      expect(saved.authorityStatus).toBe("draft");
      expect(saved.currentRevision).toBe(chapter.currentRevision);
    } finally {
      await t.cleanup();
    }
  });

  it("round-trips a version 2 backup of members whose labels differ", async () => {
    const source = await createTestDb();
    const target = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { name: "Backup Press" });
      const gate = await createProject(source.db, { workspaceId: workspace.id, title: "Gate" });
      const quay = await createProject(source.db, { workspaceId: workspace.id, title: "Quay" });
      await source.db.project.update({ where: { id: gate.id }, data: { seriesName: "Label Gate", bookName: "Gate" } });
      await source.db.project.update({ where: { id: quay.id }, data: { seriesName: "Label Quay", bookName: "Quay" } });
      const series = await createSeries(source.db, { workspaceId: workspace.id, name: "  Harbor Books  " });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: gate.id, seriesPosition: 5 });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: quay.id, seriesPosition: 0 });
      await createRecord(source.db, gate.id, {
        type: "worldbuilding",
        title: "Gate quay",
        body: "North.",
        fields: {},
        authorityStatus: "approved",
        recordId: "rec_reader_gate_quay",
      });
      await createRecord(source.db, quay.id, {
        type: "worldbuilding",
        title: "Quay stairs",
        body: "South.",
        fields: {},
        authorityStatus: "approved",
        recordId: "rec_reader_quay_stairs",
      });
      await source.db.record.update({ where: { id: "rec_reader_gate_quay" }, data: { worldScope: "series" } });
      await source.db.record.update({ where: { id: "rec_reader_quay_stairs" }, data: { worldScope: "series" } });
      enableReader();
      await addPlaceRelation(source.db, gate.id, {
        fromRecordId: "rec_reader_gate_quay",
        toRecordId: "rec_reader_quay_stairs",
        kind: "part_of",
        scope: "series",
      });
      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      expect((await listSeriesBookProjects(target.db, gate.id)).map((book) => book.id)).toEqual([gate.id, quay.id]);
      expect((await target.db.project.findUniqueOrThrow({ where: { id: gate.id } })).seriesName).toBe("Label Gate");
    } finally {
      await source.cleanup();
      await target.cleanup();
    }
  });

  it("does not treat a shared label as membership inside a version 2 file", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Version Press" });
      await createSeries(t.db, { workspaceId: workspace.id, name: "Empty shelf" });
      const first = await createProject(t.db, { workspaceId: workspace.id, title: "First" });
      const second = await createProject(t.db, { workspaceId: workspace.id, title: "Second" });
      await t.db.project.update({ where: { id: first.id }, data: { seriesName: "Harbor Books", bookName: "One" } });
      await t.db.project.update({ where: { id: second.id }, data: { seriesName: "Harbor Books", bookName: "Two" } });
      await createRecord(t.db, first.id, {
        type: "worldbuilding",
        title: "From",
        body: "A.",
        fields: {},
        authorityStatus: "approved",
        recordId: "rec_reader_from",
      });
      await createRecord(t.db, second.id, {
        type: "worldbuilding",
        title: "To",
        body: "B.",
        fields: {},
        authorityStatus: "approved",
        recordId: "rec_reader_to",
      });
      await t.db.record.update({ where: { id: "rec_reader_from" }, data: { worldScope: "series" } });
      await t.db.record.update({ where: { id: "rec_reader_to" }, data: { worldScope: "series" } });
      await addPlaceRelation(t.db, first.id, {
        fromRecordId: "rec_reader_from",
        toRecordId: "rec_reader_to",
        kind: "part_of",
        scope: "series",
      });
      const backup = await createWorkspaceBackup(t.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      const target = await createTestDb();
      try {
        const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
        expect(restored.ok).toBe(false);
        if (!restored.ok) {
          expect(restored.issues.some((issue) => issue.code === "BACKUP_INTEGRITY")).toBe(true);
        }
        expect(await target.db.workspace.count()).toBe(0);
        expect(await target.db.series.count()).toBe(0);
      } finally {
        await target.cleanup();
      }
    } finally {
      await t.cleanup();
    }
  });

  it("leaves the series template as labels and leaves workspace Weave beats in place", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Template Press" });
      const project = await createProject(t.db, { workspaceId: workspace.id, title: "Starter" });
      const applied = await applyProjectTemplate(t.db, project.id, "series");
      expect(applied.siblingProjectId).toBeTruthy();
      const siblingId = applied.siblingProjectId as string;
      expect((await listSeriesBookProjects(t.db, project.id)).map((book) => book.id).sort()).toEqual([project.id, siblingId].sort());
      enableReader();
      expect(await listSeriesBookProjects(t.db, project.id)).toEqual([]);
      expect(await listSeriesBookProjects(t.db, siblingId)).toEqual([]);

      vi.unstubAllEnvs();
      const standalone = await createProject(t.db, { workspaceId: workspace.id, title: "Standalone grid" });
      const memberGrid = await createWeaveGrid(t.db, project.id, { title: "Member plan", viewKind: "original" });
      const aloneGrid = await createWeaveGrid(t.db, standalone.id, { title: "Alone plan", viewKind: "original" });
      await addWeaveBeat(t.db, project.id, memberGrid.id, { title: "Member beat", x: 1, y: 1 });
      await addWeaveBeat(t.db, standalone.id, aloneGrid.id, { title: "Alone beat", x: 2, y: 2 });
      enableReader();
      const beats = await listSeriesWeaveBeats(t.db, project.id);
      expect(beats.map((beat) => beat.projectId).sort()).toEqual([project.id, standalone.id].sort());
    } finally {
      await t.cleanup();
    }
  });
});
