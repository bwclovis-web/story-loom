import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applyAssignments,
  getAssignmentSnapshot,
  previewAssignments,
} from "@/server/services/assignmentService";
import { createWorkspaceBackup, restoreWorkspaceBackup } from "@/server/services/backupService";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import { createRecord } from "@/server/services/recordService";
import { listAvailableReferences, resolveAvailableReference } from "@/server/services/seriesBibleService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import {
  applyConfirmedSeriesMapping,
  readConfirmedSeries,
} from "@/server/services/seriesMappingApplyService";
import { presentSeriesMappingPreview } from "@/domain/seriesMappingPreview";
import { readLegacySeriesMappingPreview } from "@/server/services/seriesMappingPreviewService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import {
  listAvailableWorldKindTemplates,
  saveWorldKindTemplate,
} from "@/server/services/worldKindTemplateService";
import { createTestDb, type TestDb } from "../helpers";

function enableReader() {
  vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
}

async function membershipCount(t: TestDb, projectId: string) {
  return t.db.seriesMembership.count({ where: { projectId } });
}

describe("A1-WP7e assignment, mapping, and template reconciliation", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("lets a standalone project without a manuscript change book designation", async () => {
    enableReader();
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Empty Press" });
      const project = await createProject(t.db, { workspaceId: workspace.id, title: "World First" });
      expect(await t.db.record.count({ where: { projectId: project.id } })).toBe(0);

      const snap = await getAssignmentSnapshot(t.db, project.id);
      expect(snap.chapters).toEqual([]);
      expect(snap.plan.bookName).toBeNull();

      const preview = await previewAssignments(t.db, project.id, {
        seriesName: snap.plan.seriesName,
        bookName: "Book Zero",
        draftKind: null,
        groups: [],
        worldScopes: [],
      });
      expect(preview.issues).toEqual([]);
      const applied = await applyAssignments(t.db, project.id, {
        plan: preview.plan,
        previewToken: preview.previewToken,
      });
      expect(applied.status).toBe("applied");

      const stored = await t.db.project.findUniqueOrThrow({ where: { id: project.id } });
      expect(stored.bookName).toBe("Book Zero");
      expect(stored.seriesName).toBeNull();
      expect(await membershipCount(t, project.id)).toBe(0);
      expect(await t.db.series.count()).toBe(0);
      expect(await listSeriesBookProjects(t.db, project.id)).toEqual([]);
    } finally {
      await t.cleanup();
    }
  });

  it("keeps a leftover seriesName from creating membership or sibling templates", async () => {
    enableReader();
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Label Press" });
      const labeled = await createProject(t.db, { workspaceId: workspace.id, title: "Labeled" });
      const other = await createProject(t.db, { workspaceId: workspace.id, title: "Other" });
      await t.db.project.update({
        where: { id: labeled.id },
        data: { seriesName: "Harbor Books", bookName: "One" },
      });
      await t.db.project.update({
        where: { id: other.id },
        data: { seriesName: "Harbor Books", bookName: "Two" },
      });
      await saveWorldKindTemplate(t.db, {
        projectId: labeled.id,
        kind: "TideMark",
        fields: [{ key: "phase", label: "Phase", multiline: false }],
        worldScope: "series",
      });
      await createRecord(t.db, labeled.id, {
        type: "worldbuilding",
        title: "Harbour",
        body: "Salt harbour.",
        fields: { kind: "place" },
        authorityStatus: "approved",
        recordId: "rec_wp7e_harbour",
        worldScope: "series",
      });

      const preview = await previewAssignments(t.db, labeled.id, {
        seriesName: "Harbor Books",
        bookName: "Renamed One",
        draftKind: null,
        groups: [],
        worldScopes: [],
      });
      const applied = await applyAssignments(t.db, labeled.id, {
        plan: preview.plan,
        previewToken: preview.previewToken,
      });
      expect(applied.status).toBe("applied");

      const stored = await t.db.project.findUniqueOrThrow({ where: { id: labeled.id } });
      expect(stored.seriesName).toBe("Harbor Books");
      expect(stored.bookName).toBe("Renamed One");
      expect(await membershipCount(t, labeled.id)).toBe(0);
      expect(await t.db.series.count()).toBe(0);
      expect(await listSeriesBookProjects(t.db, other.id)).toEqual([]);
      expect(await resolveAvailableReference(t.db, other.id, "rec_wp7e_harbour")).toBeNull();
      const listed = await listAvailableReferences(t.db, other.id);
      expect(listed.some((row) => row.record.id === "rec_wp7e_harbour")).toBe(false);
      const templates = await listAvailableWorldKindTemplates(t.db, other.id);
      expect(templates.some((row) => row.kind === "TideMark")).toBe(false);
    } finally {
      await t.cleanup();
    }
  });

  it("resolves sibling templates for a Series member without a manuscript", async () => {
    enableReader();
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Member Press" });
      const home = await createProject(t.db, { workspaceId: workspace.id, title: "Home" });
      const sibling = await createProject(t.db, { workspaceId: workspace.id, title: "Sibling" });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Lantern Cycle" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: home.id });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: sibling.id });
      expect(await t.db.record.count({ where: { projectId: { in: [home.id, sibling.id] } } })).toBe(0);

      await saveWorldKindTemplate(t.db, {
        projectId: home.id,
        kind: "TideMark",
        fields: [{ key: "phase", label: "Phase", multiline: false }],
        worldScope: "series",
      });
      await createRecord(t.db, home.id, {
        type: "character_dossier",
        title: "Mara",
        body: "Keeper.",
        fields: { name: "Mara" },
        authorityStatus: "approved",
        recordId: "rec_wp7e_mara",
        worldScope: "series",
      });

      const preview = await previewAssignments(t.db, sibling.id, {
        seriesName: null,
        bookName: "Book Two",
        draftKind: null,
        groups: [],
        worldScopes: [],
      });
      const applied = await applyAssignments(t.db, sibling.id, {
        plan: preview.plan,
        previewToken: preview.previewToken,
      });
      expect(applied.status).toBe("applied");
      expect((await t.db.project.findUniqueOrThrow({ where: { id: sibling.id } })).bookName).toBe("Book Two");
      expect(await membershipCount(t, sibling.id)).toBe(1);

      const siblings = await listSeriesBookProjects(t.db, sibling.id);
      expect(siblings.map((book) => book.id).sort()).toEqual([home.id, sibling.id].sort());
      const templates = await listAvailableWorldKindTemplates(t.db, sibling.id);
      expect(templates.find((row) => row.kind === "TideMark")?.home?.projectId).toBe(home.id);
      expect((await resolveAvailableReference(t.db, sibling.id, "rec_wp7e_mara"))?.isShared).toBe(true);
    } finally {
      await t.cleanup();
    }
  });

  it("keeps membership and sibling templates for a Series member that has a manuscript", async () => {
    enableReader();
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Manuscript Press" });
      const home = await createProject(t.db, { workspaceId: workspace.id, title: "Home" });
      const sibling = await createProject(t.db, { workspaceId: workspace.id, title: "Sibling" });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Lantern Cycle" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: home.id });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: sibling.id });
      await createRecord(t.db, sibling.id, {
        type: "manuscript_chapter",
        title: "Chapter 1",
        body: "The quay is quiet.",
        authorityStatus: "draft",
        recordId: "rec_wp7e_chapter",
      });
      await saveWorldKindTemplate(t.db, {
        projectId: home.id,
        kind: "TideMark",
        fields: [{ key: "phase", label: "Phase", multiline: false }],
        worldScope: "series",
      });

      const snap = await getAssignmentSnapshot(t.db, sibling.id);
      expect(snap.chapters.map((chapter) => chapter.id)).toEqual(["rec_wp7e_chapter"]);
      const preview = await previewAssignments(t.db, sibling.id, {
        seriesName: snap.plan.seriesName,
        bookName: "Book Two",
        draftKind: "zero_draft",
        groups: [],
        worldScopes: [],
      });
      const applied = await applyAssignments(t.db, sibling.id, {
        plan: preview.plan,
        previewToken: preview.previewToken,
      });
      expect(applied.status).toBe("applied");
      expect(await membershipCount(t, sibling.id)).toBe(1);
      const templates = await listAvailableWorldKindTemplates(t.db, sibling.id);
      expect(templates.find((row) => row.kind === "TideMark")?.home?.projectId).toBe(home.id);
      const chapter = await t.db.record.findUniqueOrThrow({ where: { id: "rec_wp7e_chapter" } });
      expect(chapter.body).toBe("The quay is quiet.");
    } finally {
      await t.cleanup();
    }
  });

  it("confirms leftover labels without renaming a Series or detaching a book", async () => {
    enableReader();
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Mapping Press" });
      const member = await createProject(t.db, { workspaceId: workspace.id, title: "Member" });
      const leftover = await createProject(t.db, { workspaceId: workspace.id, title: "Leftover" });
      const series = await createSeries(t.db, { id: "ser_wp7e_live", workspaceId: workspace.id, name: "Lantern Cycle" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: member.id });
      await t.db.project.update({
        where: { id: leftover.id },
        data: { seriesName: "Harbor Books", bookName: "Two" },
      });
      await t.db.project.update({
        where: { id: member.id },
        data: { seriesName: "Lantern Cycle", bookName: "One" },
      });

      const preview = await readLegacySeriesMappingPreview(t.db, workspace.id);
      const applied = await applyConfirmedSeriesMapping(t.db, {
        workspaceId: workspace.id,
        previewToken: preview.previewToken,
      });
      expect(applied.status).toBe("applied");

      const live = await t.db.series.findUniqueOrThrow({ where: { id: series.id } });
      expect(live.name).toBe("Lantern Cycle");
      expect(await membershipCount(t, member.id)).toBe(1);
      expect(
        (await t.db.seriesMembership.findUniqueOrThrow({ where: { projectId: member.id } })).seriesId,
      ).toBe(series.id);
      expect(await membershipCount(t, leftover.id)).toBe(1);
      expect((await t.db.project.findUniqueOrThrow({ where: { id: leftover.id } })).seriesName).toBe("Harbor Books");
      const confirmed = await readConfirmedSeries(t.db, workspace.id);
      expect(confirmed.map((row) => row.name).sort()).toEqual(["Harbor Books", "Lantern Cycle"]);

      const after = presentSeriesMappingPreview(await readLegacySeriesMappingPreview(t.db, workspace.id), confirmed);
      expect(after.proposedGroups).toEqual([]);
      expect(after.standalone.map((row) => row.projectId)).toEqual([]);
      expect(after.previewToken).toBe((await readLegacySeriesMappingPreview(t.db, workspace.id)).previewToken);

      const again = await applyConfirmedSeriesMapping(t.db, {
        workspaceId: workspace.id,
        previewToken: after.previewToken,
      });
      expect(again.status).toBe("already_applied");
      expect(await t.db.seriesMembership.count()).toBe(2);
    } finally {
      await t.cleanup();
    }
  });

  it("classifies confirmed members with blank leftover labels and keeps unresolved groups", async () => {
    enableReader();
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Blank Member Press" });
      const home = await createProject(t.db, { workspaceId: workspace.id, title: "Home" });
      const member = await createProject(t.db, { workspaceId: workspace.id, title: "Member" });
      const leftover = await createProject(t.db, { workspaceId: workspace.id, title: "Leftover" });
      const standalone = await createProject(t.db, { workspaceId: workspace.id, title: "Standalone" });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Lantern Cycle" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: home.id });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: member.id });
      await t.db.project.update({
        where: { id: leftover.id },
        data: { seriesName: "Harbor Books", bookName: "Two" },
      });
      expect(await t.db.record.count({ where: { projectId: { in: [home.id, member.id, leftover.id, standalone.id] } } })).toBe(
        0,
      );

      const preview = await readLegacySeriesMappingPreview(t.db, workspace.id);
      expect(preview.standalone.map((row) => row.projectId).sort()).toEqual([home.id, member.id, standalone.id].sort());
      const confirmed = await readConfirmedSeries(t.db, workspace.id);
      const presented = presentSeriesMappingPreview(preview, confirmed);
      expect(presented.standalone.map((row) => row.projectId)).toEqual([standalone.id]);
      expect(presented.proposedGroups.map((group) => group.seriesName)).toEqual(["Harbor Books"]);
      expect(presented.proposedGroups[0]?.proposedMembers.map((row) => row.projectId)).toEqual([leftover.id]);
      expect(presented.previewToken).toBe(preview.previewToken);

      const applied = await applyConfirmedSeriesMapping(t.db, {
        workspaceId: workspace.id,
        previewToken: presented.previewToken,
      });
      expect(applied.status).toBe("applied");
      const afterConfirmed = await readConfirmedSeries(t.db, workspace.id);
      const after = presentSeriesMappingPreview(await readLegacySeriesMappingPreview(t.db, workspace.id), afterConfirmed);
      expect(after.proposedGroups).toEqual([]);
      expect(after.standalone.map((row) => row.projectId)).toEqual([standalone.id]);
      expect(afterConfirmed.map((row) => row.name).sort()).toEqual(["Harbor Books", "Lantern Cycle"]);
      expect((await t.db.series.findUniqueOrThrow({ where: { id: series.id } })).name).toBe("Lantern Cycle");
      expect(await membershipCount(t, home.id)).toBe(1);
      expect(await membershipCount(t, member.id)).toBe(1);
      expect((await t.db.project.findUniqueOrThrow({ where: { id: leftover.id } })).seriesName).toBe("Harbor Books");
    } finally {
      await t.cleanup();
    }
  });

  it("round-trips designation, leftover labels, and membership in version 2 recovery", async () => {
    enableReader();
    const source = await createTestDb();
    const target = await createTestDb();
    const legacy = await createTestDb();
    try {
      const workspace = await createWorkspace(source.db, { id: "wsp_wp7e_backup", name: "Backup Press" });
      const home = await createProject(source.db, {
        id: "prj_wp7e_home",
        workspaceId: workspace.id,
        title: "Home",
      });
      const leftover = await createProject(source.db, {
        id: "prj_wp7e_label",
        workspaceId: workspace.id,
        title: "Label",
      });
      const series = await createSeries(source.db, {
        id: "ser_wp7e_backup",
        workspaceId: workspace.id,
        name: "Lantern Cycle",
      });
      await createSeriesMembership(source.db, { seriesId: series.id, projectId: home.id });
      await source.db.project.update({
        where: { id: leftover.id },
        data: { seriesName: "Harbor Books" },
      });

      const preview = await previewAssignments(source.db, home.id, {
        seriesName: null,
        bookName: "Book One",
        draftKind: null,
        groups: [],
        worldScopes: [],
      });
      const applied = await applyAssignments(source.db, home.id, {
        plan: preview.plan,
        previewToken: preview.previewToken,
      });
      expect(applied.status).toBe("applied");

      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      const restored = await restoreWorkspaceBackup(target.db, JSON.stringify(backup), { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);

      const restoredHome = await target.db.project.findUniqueOrThrow({ where: { id: home.id } });
      const restoredLabel = await target.db.project.findUniqueOrThrow({ where: { id: leftover.id } });
      expect(restoredHome.bookName).toBe("Book One");
      expect(restoredLabel.seriesName).toBe("Harbor Books");
      expect(await target.db.seriesMembership.count({ where: { projectId: home.id } })).toBe(1);
      expect(await target.db.seriesMembership.count({ where: { projectId: leftover.id } })).toBe(0);
      expect((await target.db.series.findUniqueOrThrow({ where: { id: series.id } })).name).toBe("Lantern Cycle");

      const quiet = await createWorkspace(legacy.db, { name: "Quiet Press" });
      await createProject(legacy.db, { workspaceId: quiet.id, title: "Standalone" });
      const v1 = await createWorkspaceBackup(legacy.db, quiet.id);
      expect(v1.formatVersion).toBe(1);
      const v1Target = await createTestDb();
      try {
        const v1Restore = await restoreWorkspaceBackup(v1Target.db, JSON.stringify(v1), { idStrategy: "preserve" });
        expect(v1Restore.ok).toBe(true);
        expect(await v1Target.db.series.count()).toBe(0);
        expect(await v1Target.db.seriesMembership.count()).toBe(0);
      } finally {
        await v1Target.cleanup();
      }
    } finally {
      await source.cleanup();
      await target.cleanup();
      await legacy.cleanup();
    }
  });
});
