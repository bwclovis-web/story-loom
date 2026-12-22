import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { applyAssignments, previewAssignments } from "@/server/services/assignmentService";
import { createWorkspaceBackup, restoreWorkspaceBackup } from "@/server/services/backupService";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import { createRecord } from "@/server/services/recordService";
import { createSeries, createSeriesMembership, SeriesIdentityError } from "@/server/services/seriesIdentityService";
import { createTestDb, type TestDb } from "../helpers";
import { L } from "../fixtures/legacy/ids";

const LEGACY_BACKUP = path.resolve(__dirname, "..", "fixtures", "legacy", L.files.fullBackup);

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx)$/.test(entry)) out.push(full);
  }
  return out;
}

async function counts(t: TestDb) {
  return {
    projects: await t.db.project.count(),
    records: await t.db.record.count(),
    revisions: await t.db.revision.count(),
    series: await t.db.series.count(),
    memberships: await t.db.seriesMembership.count(),
  };
}

describe("series identity foundation", () => {
  it("keeps structural membership writes out of public mutation surfaces", () => {
    const root = path.resolve(__dirname, "..", "..", "src");
    const hits = walk(root).filter((file) => {
      if (file.endsWith(`${path.sep}seriesIdentityService.ts`)) return false;
      return readFileSync(file, "utf8").includes("seriesIdentityService");
    });
    expect(hits).toEqual([]);
  });

  it("creates an empty series and leaves a standalone project without membership", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "North Archive Press" });
      const standalone = await createProject(t.db, { workspaceId: workspace.id, title: "The Coast Road" });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Lantern Archives" });

      expect(await t.db.seriesMembership.count()).toBe(0);
      expect(series.workspaceId).toBe(workspace.id);
      const project = await t.db.project.findUniqueOrThrow({ where: { id: standalone.id } });
      expect(project.seriesName).toBeNull();
      expect(project.id).toBe(standalone.id);
      await expect(listSeriesBookProjects(t.db, standalone.id)).resolves.toEqual([]);
    } finally {
      await t.cleanup();
    }
  });

  it("allows one membership per project and refuses a cross-workspace pair", async () => {
    const t = await createTestDb();
    try {
      const home = await createWorkspace(t.db, { name: "North Archive Press" });
      const other = await createWorkspace(t.db, { name: "South Ledger Press" });
      const first = await createProject(t.db, { workspaceId: home.id, title: "Lantern One" });
      const second = await createProject(t.db, { workspaceId: home.id, title: "Lantern Two" });
      const outsider = await createProject(t.db, { workspaceId: other.id, title: "Salt Road" });
      const series = await createSeries(t.db, { workspaceId: home.id, name: "Lantern Archives" });
      const otherSeries = await createSeries(t.db, { workspaceId: other.id, name: "Lantern Archives" });

      const membership = await createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id });
      expect(membership.workspaceId).toBe(home.id);
      expect(membership.seriesPosition).toBeNull();

      const unset = await createSeriesMembership(t.db, { seriesId: series.id, projectId: second.id, seriesPosition: null });
      expect(unset.seriesPosition).toBeNull();

      await expect(createSeriesMembership(t.db, { seriesId: series.id, projectId: first.id })).rejects.toBeInstanceOf(
        SeriesIdentityError,
      );
      await expect(
        createSeriesMembership(t.db, { seriesId: otherSeries.id, projectId: first.id }),
      ).rejects.toThrow(/another workspace/);
      await expect(
        createSeriesMembership(t.db, { seriesId: series.id, projectId: outsider.id }),
      ).rejects.toThrow(/another workspace/);

      await expect(
        t.db.seriesMembership.create({
          data: { projectId: outsider.id, seriesId: series.id, workspaceId: home.id },
        }),
      ).rejects.toMatchObject({ code: "P2003" });

      const placed = await createSeriesMembership(t.db, {
        seriesId: otherSeries.id,
        projectId: outsider.id,
        seriesPosition: 1,
      });
      expect(placed.seriesPosition).toBe(1);
      const third = await createProject(t.db, { workspaceId: other.id, title: "Salt Road Sequel" });
      await expect(
        createSeriesMembership(t.db, { seriesId: otherSeries.id, projectId: third.id, seriesPosition: 1 }),
      ).rejects.toThrow(/already used/);
      await expect(
        t.db.seriesMembership.create({
          data: { projectId: third.id, seriesId: otherSeries.id, workspaceId: other.id, seriesPosition: 1 },
        }),
      ).rejects.toMatchObject({ code: "P2002" });

      expect(await t.db.project.count()).toBe(4);
      expect((await t.db.project.findUniqueOrThrow({ where: { id: outsider.id } })).seriesName).toBeNull();
    } finally {
      await t.cleanup();
    }
  });

  it("refuses deletes that would remove or cascade into a project", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "North Archive Press" });
      const project = await createProject(t.db, { workspaceId: workspace.id, title: "Lantern One" });
      const created = await createRecord(t.db, project.id, {
        type: "manuscript_chapter",
        title: "Chapter 1",
        body: "A lantern on an invented coast.",
        authorityStatus: "draft",
      });
      const recordId = created.outcomes[0].recordId;
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Lantern Archives" });
      const empty = await createSeries(t.db, { workspaceId: workspace.id, name: "Unused Shelf" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: project.id, seriesPosition: 2 });
      const before = await counts(t);

      const keys = await t.db.$queryRawUnsafe<Array<{ table: string; on_delete: string }>>(
        `PRAGMA foreign_key_list('SeriesMembership')`,
      );
      expect(new Set(keys.map((key) => key.on_delete))).toEqual(new Set(["RESTRICT"]));
      expect(new Set(keys.map((key) => key.table))).toEqual(new Set(["Project", "Series"]));
      const seriesKeys = await t.db.$queryRawUnsafe<Array<{ table: string; on_delete: string }>>(
        `PRAGMA foreign_key_list('Series')`,
      );
      expect(seriesKeys.map((key) => [key.table, key.on_delete])).toEqual([["Workspace", "RESTRICT"]]);

      await expect(t.db.series.delete({ where: { id: series.id } })).rejects.toBeTruthy();
      await expect(t.db.project.delete({ where: { id: project.id } })).rejects.toBeTruthy();
      await expect(t.db.workspace.delete({ where: { id: workspace.id } })).rejects.toBeTruthy();
      expect(await counts(t)).toEqual(before);
      expect(await t.db.record.findUnique({ where: { id: recordId } })).not.toBeNull();
      expect(await t.db.revision.count({ where: { recordId } })).toBeGreaterThan(0);

      await t.db.seriesMembership.delete({ where: { projectId: project.id } });
      expect(await t.db.project.findUnique({ where: { id: project.id } })).not.toBeNull();
      expect(await t.db.record.findUnique({ where: { id: recordId } })).not.toBeNull();
      expect(await t.db.series.findUnique({ where: { id: series.id } })).not.toBeNull();

      await t.db.series.delete({ where: { id: empty.id } });
      expect(await t.db.project.findUnique({ where: { id: project.id } })).not.toBeNull();
      expect(await t.db.record.count()).toBe(before.records);
      expect(await t.db.revision.count()).toBe(before.revisions);
    } finally {
      await t.cleanup();
    }
  });

  it("keeps leftover seriesName labels and assignment apply from creating membership or siblings", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "North Archive Press" });
      const first = await createProject(t.db, { workspaceId: workspace.id, title: "Lantern One" });
      const second = await createProject(t.db, { workspaceId: workspace.id, title: "Lantern Two" });
      const alone = await createProject(t.db, { workspaceId: workspace.id, title: "The Coast Road" });

      for (const projectId of [first.id, second.id]) {
        const preview = await previewAssignments(t.db, projectId, {
          seriesName: "Lantern Archives",
          bookName: projectId === first.id ? "Book One" : "Book Two",
          groups: [],
          worldScopes: [],
        });
        expect(preview.issues).toEqual([]);
        const applied = await applyAssignments(t.db, projectId, {
          plan: preview.plan,
          previewToken: preview.previewToken,
        });
        expect(applied.status).toBe("applied");
      }

      await expect(listSeriesBookProjects(t.db, first.id)).resolves.toEqual([]);
      await expect(listSeriesBookProjects(t.db, second.id)).resolves.toEqual([]);
      await expect(listSeriesBookProjects(t.db, alone.id)).resolves.toEqual([]);
      expect(await t.db.series.count()).toBe(0);
      expect(await t.db.seriesMembership.count()).toBe(0);
      expect((await t.db.project.findUniqueOrThrow({ where: { id: first.id } })).seriesName).toBe("Lantern Archives");
      expect((await t.db.project.findUniqueOrThrow({ where: { id: alone.id } })).seriesName).toBeNull();
    } finally {
      await t.cleanup();
    }
  });

  it("restores a legacy v1 backup without creating series membership", async () => {
    const t = await createTestDb();
    const copy = await createTestDb();
    try {
      const backup = readFileSync(LEGACY_BACKUP, "utf8");
      const restored = await restoreWorkspaceBackup(t.db, backup, { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      expect(await t.db.series.count()).toBe(0);
      expect(await t.db.seriesMembership.count()).toBe(0);
      expect(await t.db.project.findUnique({ where: { id: L.project } })).not.toBeNull();
      expect(await t.db.record.count({ where: { projectId: L.project } })).toBeGreaterThan(0);

      const workspace = await createWorkspace(t.db, { name: "North Archive Press" });
      const project = await createProject(t.db, { workspaceId: workspace.id, title: "Lantern One" });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Lantern Archives" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: project.id, seriesPosition: 1 });
      const portable = await createWorkspaceBackup(t.db, workspace.id);
      expect(portable.formatVersion).toBe(2);
      const roundTrip = await restoreWorkspaceBackup(copy.db, portable, { idStrategy: "preserve" });
      expect(roundTrip.ok).toBe(true);
      expect(await copy.db.series.count()).toBe(1);
      expect(await copy.db.seriesMembership.count()).toBe(1);
      const restoredSeries = await copy.db.series.findUniqueOrThrow({ where: { id: series.id } });
      expect(restoredSeries.name).toBe("Lantern Archives");
      const restoredMembership = await copy.db.seriesMembership.findUniqueOrThrow({ where: { projectId: project.id } });
      expect(restoredMembership.seriesId).toBe(series.id);
      expect(restoredMembership.seriesPosition).toBe(1);
      const restoredProject = await copy.db.project.findUniqueOrThrow({ where: { id: project.id } });
      expect(restoredProject.id).toBe(project.id);
      expect(restoredProject.seriesName).toBeNull();
    } finally {
      await t.cleanup();
      await copy.cleanup();
    }
  });
});
