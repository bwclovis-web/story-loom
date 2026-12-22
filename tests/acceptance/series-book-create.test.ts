import { afterEach, describe, expect, it, vi } from "vitest";
import { createWorkspaceBackup, restoreWorkspaceBackup } from "@/server/services/backupService";
import { createProjectFromStart } from "@/server/services/projectCreateService";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import { createRecord } from "@/server/services/recordService";
import { resolveAvailableReference } from "@/server/services/seriesBibleService";
import {
  applySeriesBookCreate,
  previewSeriesBookCreate,
} from "@/server/services/seriesBookCreateService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import {
  applySeriesLifecycle,
  previewConvertSeries,
  previewJoinSeries,
} from "@/server/services/seriesLifecycleService";
import { applySeriesOrder, readSeriesOrder } from "@/server/services/seriesOrderService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { trashWorkspace } from "@/server/services/trashService";
import * as assignmentService from "@/server/services/assignmentService";
import * as mutationService from "@/server/services/mutationService";
import * as seriesLifecycleService from "@/server/services/seriesLifecycleService";
import { createTestDb, createTestDbThrough } from "../helpers";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function readyPreview(
  db: Awaited<ReturnType<typeof createTestDb>>["db"],
  input: {
    workspaceId: string;
    seriesId: string;
    title: string;
    start?: string;
    template?: string;
    bookName?: string;
    requestId: string;
  },
) {
  const preview = await previewSeriesBookCreate(db, input);
  expect(preview.status).toBe("ready");
  if (preview.status !== "ready") throw new Error("preview");
  return preview.preview;
}

async function applyReady(
  db: Awaited<ReturnType<typeof createTestDb>>["db"],
  preview: Awaited<ReturnType<typeof readyPreview>>,
) {
  return applySeriesBookCreate(db, {
    workspaceId: preview.workspaceId,
    seriesId: preview.seriesId,
    title: preview.title,
    bookName: preview.bookName,
    start: preview.start,
    template: preview.templateId,
    requestId: preview.requestId,
    previewToken: preview.previewToken,
    confirmed: true,
  });
}

describe("series book create", () => {
  it("creates manuscript, plan, and world books in empty and populated series", async () => {
    const source = await createTestDb();
    try {
      expect(source.file.replace(/\\/g, "/")).not.toContain("/prisma/dev.db");
      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
      const workspace = await createWorkspace(source.db, { id: "wsp_sbc_starts", name: "Create Press" });
      const empty = await createSeries(source.db, { id: "ser_sbc_empty", workspaceId: workspace.id, name: "Empty Cycle" });
      const populated = await createSeries(source.db, {
        id: "ser_sbc_live",
        workspaceId: workspace.id,
        name: "Live Cycle",
      });
      const member = await createProject(source.db, {
        id: "prj_sbc_member",
        workspaceId: workspace.id,
        title: "Member Book",
      });
      await createSeriesMembership(source.db, { seriesId: populated.id, projectId: member.id, seriesPosition: 1 });
      await createRecord(source.db, member.id, {
        recordId: "rec_sbc_shared",
        type: "worldbuilding",
        title: "Shared Harbor",
        body: "Invented quay notes.",
        authorityStatus: "draft",
        worldScope: "series",
      });

      const worldPreview = await readyPreview(source.db, {
        workspaceId: workspace.id,
        seriesId: empty.id,
        title: "World Book",
        start: "world",
        requestId: "sbc_world_empty",
      });
      expect(worldPreview.seriesPosition).toBeNull();
      const world = await applyReady(source.db, worldPreview);
      expect(world.status).toBe("applied");
      if (world.status !== "applied") return;
      expect(world.landingPath).toBe(`/projects/${world.projectId}/world`);
      expect(await source.db.record.count({ where: { projectId: world.projectId } })).toBe(0);
      expect(await source.db.weaveGrid.count({ where: { projectId: world.projectId } })).toBe(0);

      const planPreview = await readyPreview(source.db, {
        workspaceId: workspace.id,
        seriesId: populated.id,
        title: "Live Cycle",
        start: "plan",
        bookName: "Book Two",
        requestId: "sbc_plan_live",
      });
      expect(planPreview.newlyAvailable.some((change) => change.recordId === "rec_sbc_shared")).toBe(true);
      const plan = await applyReady(source.db, planPreview);
      expect(plan.status).toBe("applied");
      if (plan.status !== "applied") return;
      expect(plan.landingPath).toBe(`/projects/${plan.projectId}/plan`);
      expect(plan.designationApplied).toBe(true);
      expect(await source.db.record.count({ where: { projectId: plan.projectId } })).toBe(0);

      const manuscriptPreview = await readyPreview(source.db, {
        workspaceId: workspace.id,
        seriesId: populated.id,
        title: "Manuscript Book",
        start: "manuscript",
        template: "novel",
        requestId: "sbc_ms_live",
      });
      const manuscript = await applyReady(source.db, manuscriptPreview);
      expect(manuscript.status).toBe("applied");
      if (manuscript.status !== "applied") return;
      expect(manuscript.landingPath).toBe(`/projects/${manuscript.projectId}/write`);
      expect(
        await source.db.record.count({
          where: { projectId: manuscript.projectId, type: "manuscript_chapter", trashedAt: null },
        }),
      ).toBe(1);

      const created = await source.db.project.findUniqueOrThrow({ where: { id: plan.projectId } });
      expect(created.id).not.toBe(member.id);
      expect(created.seriesName).toBeNull();
      expect(created.bookName).toBe("Book Two");
      const membership = await source.db.seriesMembership.findUniqueOrThrow({ where: { projectId: plan.projectId } });
      expect(membership.seriesId).toBe(populated.id);
      expect(membership.seriesPosition).toBeNull();
      expect((await source.db.seriesMembership.findUniqueOrThrow({ where: { projectId: member.id } })).seriesPosition).toBe(
        1,
      );
      expect((await listSeriesBookProjects(source.db, plan.projectId)).map((row) => row.id).sort()).toEqual(
        [member.id, manuscript.projectId, plan.projectId].sort(),
      );
      expect(await resolveAvailableReference(source.db, plan.projectId, "rec_sbc_shared")).not.toBeNull();
    } finally {
      await source.cleanup();
    }
  });

  it("refuses the Series template, trash, foreign series, and stale confirmation, and ignores the retired switch", async () => {
    const source = await createTestDb();
    try {
      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
      const workspace = await createWorkspace(source.db, { id: "wsp_sbc_safe", name: "Safe Press" });
      const other = await createWorkspace(source.db, { id: "wsp_sbc_other", name: "Other Press" });
      const series = await createSeries(source.db, { id: "ser_sbc_safe", workspaceId: workspace.id, name: "Safe Cycle" });
      const foreign = await createSeries(source.db, { id: "ser_sbc_foreign", workspaceId: other.id, name: "Foreign Cycle" });

      const seriesTemplate = await previewSeriesBookCreate(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        title: "Label Book",
        start: "manuscript",
        template: "series",
        requestId: "sbc_series_template",
      });
      expect(seriesTemplate.status).toBe("rejected");

      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "off");
      const readerOff = await previewSeriesBookCreate(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        title: "Reader Book",
        requestId: "sbc_reader_off",
      });
      expect(readerOff.status).not.toBe("rejected");
      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");

      const missing = await previewSeriesBookCreate(source.db, {
        workspaceId: workspace.id,
        seriesId: "ser_missing",
        title: "Missing Book",
        requestId: "sbc_missing",
      }).catch((error: unknown) => error);
      expect(missing).toBeInstanceOf(Error);

      const foreignPreview = await previewSeriesBookCreate(source.db, {
        workspaceId: workspace.id,
        seriesId: foreign.id,
        title: "Foreign Book",
        requestId: "sbc_foreign",
      }).catch((error: unknown) => error);
      expect(foreignPreview).toBeInstanceOf(Error);

      await source.db.series.update({ where: { id: series.id }, data: { trashedAt: new Date() } });
      const trashedSeries = await previewSeriesBookCreate(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        title: "Trash Series Book",
        requestId: "sbc_trash_series",
      });
      expect(trashedSeries.status).toBe("rejected");
      if (trashedSeries.status === "rejected") {
        expect(trashedSeries.issues.map((issue) => issue.code)).toContain("IN_TRASH");
      }
      await source.db.series.update({ where: { id: series.id }, data: { trashedAt: null } });

      const preview = await readyPreview(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        title: "Stale Book",
        requestId: "sbc_stale",
      });
      await createProject(source.db, { workspaceId: workspace.id, title: "Intervening Book" });
      await createSeriesMembership(source.db, {
        seriesId: series.id,
        projectId: (await source.db.project.findFirstOrThrow({ where: { title: "Intervening Book" } })).id,
      });
      const stale = await applySeriesBookCreate(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        title: "Stale Book",
        requestId: "sbc_stale",
        previewToken: preview.previewToken,
        confirmed: true,
      });
      expect(stale.status).toBe("rejected");
      if (stale.status === "rejected") expect(stale.issues.map((issue) => issue.code)).toContain("STALE_PREVIEW");
      expect(await source.db.project.count({ where: { title: "Stale Book" } })).toBe(0);

      await trashWorkspace(source.db, { workspaceId: workspace.id, actor: "author" });
      const trashedWorkspace = await previewSeriesBookCreate(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        title: "Trash Workspace Book",
        requestId: "sbc_trash_workspace",
      });
      expect(trashedWorkspace.status).toBe("rejected");
    } finally {
      await source.cleanup();
    }
  });

  it("refuses create when the Series schema is unavailable", async () => {
    const source = await createTestDbThrough("20261125180000_manuscript_story_anchors");
    try {
      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
      const workspace = await createWorkspace(source.db, { name: "Unmigrated Press" });
      const preview = await previewSeriesBookCreate(source.db, {
        workspaceId: workspace.id,
        seriesId: "ser_none",
        title: "No Schema Book",
        requestId: "sbc_schema",
      });
      expect(preview.status).toBe("schema");
    } finally {
      await source.cleanup();
    }
  });

  it("rolls back a failed initialization or membership write and ignores matching titles", async () => {
    const source = await createTestDb();
    try {
      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
      const workspace = await createWorkspace(source.db, { id: "wsp_sbc_roll", name: "Rollback Press" });
      const series = await createSeries(source.db, { id: "ser_sbc_roll", workspaceId: workspace.id, name: "Rollback Cycle" });
      const beforeProjects = await source.db.project.count();
      const beforeMemberships = await source.db.seriesMembership.count();
      const beforeRecords = await source.db.record.count();
      const beforeAudits = await source.db.auditEntry.count();

      const preview = await readyPreview(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        title: "Rollback Book",
        start: "manuscript",
        template: "novel",
        requestId: "sbc_roll_init",
      });
      vi.spyOn(mutationService, "applyMutationsInTx").mockRejectedValueOnce(new Error("init failed"));
      await expect(applyReady(source.db, preview)).rejects.toThrow("init failed");
      expect(await source.db.project.count()).toBe(beforeProjects);
      expect(await source.db.seriesMembership.count()).toBe(beforeMemberships);
      expect(await source.db.record.count()).toBe(beforeRecords);
      expect(await source.db.auditEntry.count()).toBe(beforeAudits);

      const membershipPreview = await readyPreview(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        title: "Membership Book",
        start: "world",
        requestId: "sbc_roll_member",
      });
      vi.spyOn(seriesLifecycleService, "writeConfirmedSeriesBookMembershipInTx").mockRejectedValueOnce(
        new Error("membership failed"),
      );
      await expect(applyReady(source.db, membershipPreview)).rejects.toThrow("membership failed");
      expect(await source.db.project.count({ where: { title: "Membership Book" } })).toBe(0);
      expect(await source.db.seriesMembership.count()).toBe(beforeMemberships);

      const first = await readyPreview(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        title: "Same Title",
        start: "world",
        requestId: "sbc_title_one",
      });
      const created = await applyReady(source.db, first);
      expect(created.status).toBe("applied");
      const second = await readyPreview(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        title: "Same Title",
        start: "world",
        requestId: "sbc_title_two",
      });
      const again = await applyReady(source.db, second);
      expect(again.status).toBe("applied");
      if (created.status !== "applied" || again.status !== "applied") return;
      expect(again.projectId).not.toBe(created.projectId);
      expect(await source.db.project.count({ where: { title: "Same Title" } })).toBe(2);

      const retry = await applySeriesBookCreate(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        title: "Same Title",
        start: "world",
        requestId: "sbc_title_one",
        previewToken: first.previewToken,
        confirmed: true,
      });
      expect(retry.status).toBe("already_applied");
      if (retry.status === "already_applied") expect(retry.projectId).toBe(created.projectId);
      expect(await source.db.project.count({ where: { title: "Same Title" } })).toBe(2);
    } finally {
      await source.cleanup();
    }
  });

  it("keeps a created book when designation fails and retries the same request without a second book", async () => {
    const source = await createTestDb();
    try {
      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
      const workspace = await createWorkspace(source.db, { id: "wsp_sbc_desig", name: "Designation Press" });
      const series = await createSeries(source.db, {
        id: "ser_sbc_desig",
        workspaceId: workspace.id,
        name: "Designation Cycle",
      });
      const preview = await readyPreview(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        title: "Designation Book",
        start: "world",
        bookName: "Book Three",
        requestId: "sbc_desig_fail",
      });

      vi.spyOn(assignmentService, "applyAssignments").mockRejectedValueOnce(new Error("designation failed"));
      const pending = await applyReady(source.db, preview);
      expect(pending.status).toBe("created_designation_pending");
      if (pending.status !== "created_designation_pending") return;
      expect(pending.designationApplied).toBe(false);
      expect(pending.requestedDesignation).toBe("Book Three");
      expect(pending.upgradePath).toBe(`/projects/${pending.projectId}/upgrade`);
      expect(await source.db.project.count({ where: { title: "Designation Book" } })).toBe(1);
      expect((await source.db.project.findUniqueOrThrow({ where: { id: pending.projectId } })).bookName).toBeNull();
      expect((await source.db.seriesMembership.findUniqueOrThrow({ where: { projectId: pending.projectId } })).seriesId).toBe(
        series.id,
      );

      vi.spyOn(assignmentService, "applyAssignments").mockResolvedValueOnce({
        status: "rejected",
        issues: [{ severity: "error", code: "STALE_PREVIEW", message: "Assignment preview is stale." }],
      });
      const rejectedDesignation = await applySeriesBookCreate(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        title: "Designation Book",
        bookName: "Book Three",
        start: "world",
        requestId: "sbc_desig_fail",
        previewToken: preview.previewToken,
        confirmed: true,
      });
      expect(rejectedDesignation.status).toBe("created_designation_pending");
      expect(await source.db.project.count({ where: { title: "Designation Book" } })).toBe(1);

      const recovered = await applySeriesBookCreate(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        title: "Designation Book",
        bookName: "Book Three",
        start: "world",
        requestId: "sbc_desig_fail",
        previewToken: preview.previewToken,
        confirmed: true,
      });
      expect(recovered.status).toBe("already_applied");
      if (recovered.status !== "already_applied") return;
      expect(recovered.projectId).toBe(pending.projectId);
      expect(recovered.designationApplied).toBe(true);
      expect((await source.db.project.findUniqueOrThrow({ where: { id: pending.projectId } })).bookName).toBe("Book Three");
      expect(await source.db.project.count({ where: { title: "Designation Book" } })).toBe(1);
    } finally {
      await source.cleanup();
    }
  });

  it("preserves standalone create, Join, Convert, ordering, and version 2 recovery", async () => {
    const source = await createTestDb();
    const target = await createTestDb();
    try {
      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
      const workspace = await createWorkspace(source.db, { id: "wsp_sbc_keep", name: "Keep Press" });
      const standalone = await createProjectFromStart(source.db, {
        workspaceId: workspace.id,
        title: "Standalone Novel",
        start: "manuscript",
        template: "series",
      });
      expect(standalone.template?.templateId).toBe("series");
      expect(standalone.template?.siblingProjectId).toBeTruthy();
      expect(await source.db.seriesMembership.count()).toBe(0);

      const series = await createSeries(source.db, { id: "ser_sbc_keep", workspaceId: workspace.id, name: "Keep Cycle" });
      const preview = await readyPreview(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        title: "Created Member",
        start: "plan",
        requestId: "sbc_keep_create",
      });
      const created = await applyReady(source.db, preview);
      expect(created.status).toBe("applied");
      if (created.status !== "applied") return;

      const joinBook = await createProject(source.db, {
        workspaceId: workspace.id,
        title: "Join Book",
      });
      const joinPreview = await previewJoinSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: joinBook.id,
      });
      expect(joinPreview.status).toBe("ready");
      if (joinPreview.status !== "ready") return;
      const joined = await applySeriesLifecycle(source.db, {
        operation: "join",
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: joinBook.id,
        previewToken: joinPreview.preview.previewToken,
        confirmed: true,
      });
      expect(joined.status).toBe("applied");

      const convertBook = await createProject(source.db, {
        workspaceId: workspace.id,
        title: "Convert Book",
      });
      const convertPreview = await previewConvertSeries(source.db, {
        workspaceId: workspace.id,
        projectId: convertBook.id,
        name: "Convert Cycle",
      });
      expect(convertPreview.status).toBe("ready");
      if (convertPreview.status !== "ready") return;
      const converted = await applySeriesLifecycle(source.db, {
        operation: "convert",
        workspaceId: workspace.id,
        projectId: convertBook.id,
        name: "Convert Cycle",
        previewToken: convertPreview.preview.previewToken,
        confirmed: true,
      });
      expect(converted.status).toBe("applied");

      const order = await readSeriesOrder(source.db, workspace.id, series.id);
      expect(order.status).toBe("ready");
      if (order.status !== "ready") return;
      const unpositioned = order.view.members.find((member) => member.projectId === created.projectId);
      expect(unpositioned?.seriesPosition).toBeNull();
      const placed = await applySeriesOrder(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: created.projectId,
        operation: "place_at_end",
        expectedSeriesPosition: null,
      });
      expect(placed.status).toBe("applied");

      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      if (backup.formatVersion !== 2) return;
      expect(backup.seriesMemberships.some((row) => row.projectId === created.projectId && row.seriesId === series.id)).toBe(
        true,
      );
      const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      const restoredMembership = await target.db.seriesMembership.findUniqueOrThrow({
        where: { projectId: created.projectId },
      });
      expect(restoredMembership.seriesId).toBe(series.id);
      expect((await target.db.project.findUniqueOrThrow({ where: { id: created.projectId } })).id).toBe(created.projectId);
    } finally {
      await source.cleanup();
      await target.cleanup();
    }
  });
});
