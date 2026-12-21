import { afterEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/server/db";
import { applyDedicatedUnshare, previewDedicatedUnshare } from "@/server/services/assignmentService";
import { applyAssignments, previewAssignments } from "@/server/services/assignmentService";
import { createWorkspaceBackup, restoreWorkspaceBackup } from "@/server/services/backupService";
import { addRecordCard, createBoard } from "@/server/services/boardService";
import { addRecordImages } from "@/server/services/imageService";
import { createProject, createWorkspace } from "@/server/services/projectService";
import { addRecordRelation } from "@/server/services/recordRelationService";
import { createRecord } from "@/server/services/recordService";
import { addWorldMapPin, createWorldMap } from "@/server/services/worldMapService";
import { makePng } from "../imageFixtures";
import { applyDetachFromSeries } from "@/server/services/seriesDetachApplyService";
import { previewDetachFromSeries } from "@/server/services/seriesDetachPreviewService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { createTestDb } from "../helpers";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function seedSeries(db: Db) {
  vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
  const workspace = await createWorkspace(db, { id: "wsp_unshare", name: "Unshare Press" });
  const first = await createProject(db, { id: "prj_unshare_one", workspaceId: workspace.id, title: "First Ledger" });
  const second = await createProject(db, { id: "prj_unshare_two", workspaceId: workspace.id, title: "Second Ledger" });
  const series = await createSeries(db, { id: "ser_unshare", workspaceId: workspace.id, name: "Unshare Cycle" });
  await createSeriesMembership(db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
  await createSeriesMembership(db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });
  await createRecord(db, first.id, {
    recordId: "rec_unshare_shared",
    type: "worldbuilding",
    title: "Shared Harbor",
    body: "A quay.",
    fields: { kind: "place" },
    authorityStatus: "approved",
    worldScope: "series",
  });
  return { workspace, first, second, series };
}

describe("dedicated reviewed unshare", () => {
  it("previews without writing and defaults to keeping the reference shared", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, series } = await seedSeries(source.db);
      const preview = await previewDedicatedUnshare(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        recordIds: [],
      });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") throw new Error("preview failed");
      expect(preview.preview.writesNothing).toBe(true);
      expect(preview.preview.records[0]?.selected).toBe(false);
      const record = await source.db.record.findUnique({ where: { id: "rec_unshare_shared" } });
      expect(record?.worldScope).toBe("series");
    } finally {
      await source.cleanup();
    }
  });

  it("unshares a home reference when no sibling dependent remains", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, series } = await seedSeries(source.db);
      const preview = await previewDedicatedUnshare(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        recordIds: ["rec_unshare_shared"],
      });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") throw new Error("preview failed");
      const result = await applyDedicatedUnshare(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        recordIds: ["rec_unshare_shared"],
        previewToken: preview.preview.previewToken,
        confirmed: true,
      });
      expect(result.status).toBe("applied");
      const record = await source.db.record.findUnique({ where: { id: "rec_unshare_shared" } });
      expect(record?.worldScope).toBe("book");
      expect(record?.projectId).toBe(first.id);
      expect(record?.id).toBe("rec_unshare_shared");
      expect(record?.authorityStatus).toBe("approved");
      expect(await source.db.seriesMembership.findUnique({ where: { projectId: first.id } })).not.toBeNull();
    } finally {
      await source.cleanup();
    }
  });

  it("refuses unshare when a sibling pin would make backup unrestorable", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series } = await seedSeries(source.db);
      await createRecord(source.db, second.id, {
        recordId: "rec_unshare_host",
        type: "worldbuilding",
        title: "Host",
        body: "",
        authorityStatus: "draft",
      });
      const board = await createBoard(source.db, second.id, { title: "Sibling board", templateKey: "blank" });
      await addRecordCard(source.db, second.id, board.id, { recordId: "rec_unshare_shared", x: 8, y: 8 });
      const preview = await previewDedicatedUnshare(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        recordIds: ["rec_unshare_shared"],
      });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") throw new Error("preview failed");
      expect(preview.preview.canApply).toBe(false);
      const result = await applyDedicatedUnshare(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        recordIds: ["rec_unshare_shared"],
        previewToken: preview.preview.previewToken,
        confirmed: true,
      });
      expect(result.status).toBe("rejected");
      const record = await source.db.record.findUnique({ where: { id: "rec_unshare_shared" } });
      expect(record?.worldScope).toBe("series");
    } finally {
      await source.cleanup();
    }
  });

  it("refuses a sibling book unsharing another book's home reference", async () => {
    const source = await createTestDb();
    try {
      const { workspace, second, series } = await seedSeries(source.db);
      const preview = await previewDedicatedUnshare(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: second.id,
        recordIds: ["rec_unshare_shared"],
      });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") throw new Error("preview failed");
      expect(preview.preview.canApply).toBe(false);
    } finally {
      await source.cleanup();
    }
  });

  it("refuses detach after an unrestorable unshare leftover citation", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series } = await seedSeries(source.db);
      await createRecord(source.db, second.id, {
        recordId: "rec_unshare_host",
        type: "worldbuilding",
        title: "Host",
        body: "",
        authorityStatus: "draft",
      });
      const board = await createBoard(source.db, second.id, { title: "Sibling board", templateKey: "blank" });
      const card = await addRecordCard(source.db, second.id, board.id, { recordId: "rec_unshare_shared", x: 8, y: 8 });
      await source.db.record.update({ where: { id: "rec_unshare_shared" }, data: { worldScope: "book" } });
      const preview = await previewDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
      });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") throw new Error("preview failed");
      expect(preview.preview.items.some((item) => item.class === "blocking" && item.dependentId === card.id)).toBe(true);
      const result = await applyDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.preview.previewToken,
        confirmed: true,
      });
      expect(result.status).toBe("rejected");
    } finally {
      await source.cleanup();
    }
  });
});

describe("Upgrade unshare integrity", () => {
  it("refuses Upgrade unshare when a sibling citation would make recovery unrestorable", async () => {
    // Predecessor fingerprint 536159bc4ffed222a4528b92fcc0f0eb3709efb936a0a76ed6c46b338c598bde
    // recorded the defect: Upgrade apply succeeded with a warning, then
    // createWorkspaceBackup threw that the version 2 backup was not restorable.
    const source = await createTestDb();
    try {
      const { workspace, first, second } = await seedSeries(source.db);
      await createRecord(source.db, second.id, {
        recordId: "rec_unshare_host",
        type: "worldbuilding",
        title: "Host",
        body: "",
        authorityStatus: "draft",
      });
      const board = await createBoard(source.db, second.id, { title: "Sibling board", templateKey: "blank" });
      await addRecordCard(source.db, second.id, board.id, { recordId: "rec_unshare_shared", x: 8, y: 8 });
      const before = await createWorkspaceBackup(source.db, workspace.id);
      expect(before.formatVersion).toBe(2);
      const snapshot = await previewAssignments(source.db, first.id, {
        worldScopes: [{ recordId: "rec_unshare_shared", scope: "book" }],
      });
      expect(snapshot.issues.some((issue) => issue.severity === "error")).toBe(true);
      expect(snapshot.previewToken).toBe("");
      const previewRefusal = snapshot.issues.find((issue) => issue.code === "BACKUP_INTEGRITY");
      expect(previewRefusal?.message).toContain("reviewed removal, copy, or remapping");
      expect(previewRefusal?.message).toContain("Dedicated unshare also refuses while those sibling dependents remain.");
      expect(previewRefusal?.message).not.toMatch(/dedicated unshare workflows/);
      const applied = await applyAssignments(source.db, first.id, {
        plan: snapshot.plan,
        previewToken: snapshot.previewToken,
      });
      expect(applied.status).toBe("rejected");
      if (applied.status !== "rejected") throw new Error("expected refusal");
      expect(applied.issues.some((issue) => issue.code === "BACKUP_INTEGRITY")).toBe(true);
      const applyRefusal = applied.issues.find((issue) => issue.code === "BACKUP_INTEGRITY");
      expect(applyRefusal?.message).toContain("reviewed removal, copy, or remapping");
      expect(applyRefusal?.message).toContain("Dedicated unshare also refuses while those sibling dependents remain.");
      expect(applyRefusal?.message).not.toMatch(/dedicated unshare workflows/);
      const record = await source.db.record.findUnique({ where: { id: "rec_unshare_shared" } });
      expect(record?.worldScope).toBe("series");
      expect(record?.id).toBe("rec_unshare_shared");
      expect(record?.projectId).toBe(first.id);
      const after = await createWorkspaceBackup(source.db, workspace.id);
      expect(after.formatVersion).toBe(2);
    } finally {
      await source.cleanup();
    }
  });

  it("refuses Upgrade unshare when a sibling map pin would make recovery unrestorable", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second } = await seedSeries(source.db);
      const [image] = await addRecordImages(
        source.db,
        first.id,
        "rec_unshare_shared",
        [{ filename: "harbor.png", bytes: makePng(8, 8) }],
        { confirmProtected: false },
      );
      const map = await createWorldMap(source.db, second.id, { title: "Sibling chart", imageId: image!.id });
      await addWorldMapPin(source.db, second.id, map.id, {
        recordId: "rec_unshare_shared",
        xNorm: 0.3,
        yNorm: 0.3,
      });
      const snapshot = await previewAssignments(source.db, first.id, {
        worldScopes: [{ recordId: "rec_unshare_shared", scope: "book" }],
      });
      expect(snapshot.issues.some((issue) => issue.severity === "error")).toBe(true);
      const applied = await applyAssignments(source.db, first.id, {
        plan: snapshot.plan,
        previewToken: snapshot.previewToken,
      });
      expect(applied.status).toBe("rejected");
      expect((await source.db.record.findUnique({ where: { id: "rec_unshare_shared" } }))?.worldScope).toBe("series");
      expect((await createWorkspaceBackup(source.db, workspace.id)).formatVersion).toBe(2);
    } finally {
      await source.cleanup();
    }
  });

  it("refuses Upgrade unshare when a sibling map image would make recovery unrestorable", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second } = await seedSeries(source.db);
      const [image] = await addRecordImages(
        source.db,
        first.id,
        "rec_unshare_shared",
        [{ filename: "harbor.png", bytes: makePng(8, 8) }],
        { confirmProtected: false },
      );
      await createWorldMap(source.db, second.id, { title: "Sibling image chart", imageId: image!.id });
      const snapshot = await previewAssignments(source.db, first.id, {
        worldScopes: [{ recordId: "rec_unshare_shared", scope: "book" }],
      });
      expect(snapshot.issues.some((issue) => issue.severity === "error")).toBe(true);
      const applied = await applyAssignments(source.db, first.id, {
        plan: snapshot.plan,
        previewToken: snapshot.previewToken,
      });
      expect(applied.status).toBe("rejected");
      expect((await source.db.record.findUnique({ where: { id: "rec_unshare_shared" } }))?.worldScope).toBe("series");
      expect((await createWorkspaceBackup(source.db, workspace.id)).formatVersion).toBe(2);
    } finally {
      await source.cleanup();
    }
  });

  it("refuses Upgrade unshare when a series-scoped relationship would make recovery unrestorable", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second } = await seedSeries(source.db);
      await createRecord(source.db, second.id, {
        recordId: "rec_unshare_peer",
        type: "worldbuilding",
        title: "Peer Harbor",
        body: "",
        fields: { kind: "place" },
        authorityStatus: "approved",
        worldScope: "series",
      });
      await addRecordRelation(source.db, first.id, {
        fromRecordId: "rec_unshare_shared",
        toRecordId: "rec_unshare_peer",
        kind: "allied_with",
        scope: "series",
      });
      const snapshot = await previewAssignments(source.db, first.id, {
        worldScopes: [{ recordId: "rec_unshare_shared", scope: "book" }],
      });
      expect(snapshot.issues.some((issue) => issue.severity === "error")).toBe(true);
      const applied = await applyAssignments(source.db, first.id, {
        plan: snapshot.plan,
        previewToken: snapshot.previewToken,
      });
      expect(applied.status).toBe("rejected");
      expect((await source.db.record.findUnique({ where: { id: "rec_unshare_shared" } }))?.worldScope).toBe("series");
      expect(await source.db.recordRelation.count({ where: { fromRecordId: "rec_unshare_shared" } })).toBe(1);
      expect((await createWorkspaceBackup(source.db, workspace.id)).formatVersion).toBe(2);
    } finally {
      await source.cleanup();
    }
  });

  it("still applies a valid Upgrade unshare when no unrestorable dependent remains", async () => {
    const source = await createTestDb();
    const restored = await createTestDb();
    try {
      const { workspace, first } = await seedSeries(source.db);
      await source.db.project.update({
        where: { id: first.id },
        data: { seriesName: "Leftover Cycle", bookName: "Book One" },
      });
      const before = await createWorkspaceBackup(source.db, workspace.id);
      expect(before.formatVersion).toBe(2);
      const snapshot = await previewAssignments(source.db, first.id, {
        seriesName: "Leftover Cycle",
        bookName: "Book One",
        worldScopes: [{ recordId: "rec_unshare_shared", scope: "book" }],
      });
      expect(snapshot.issues.filter((issue) => issue.severity === "error")).toEqual([]);
      const applied = await applyAssignments(source.db, first.id, {
        plan: snapshot.plan,
        previewToken: snapshot.previewToken,
      });
      expect(applied.status).toBe("applied");
      if (applied.status !== "applied") throw new Error("upgrade failed");
      expect(applied.assignmentRevision).toBe(snapshot.assignmentRevision + 1);
      const record = await source.db.record.findUnique({ where: { id: "rec_unshare_shared" } });
      expect(record?.worldScope).toBe("book");
      expect(record?.id).toBe("rec_unshare_shared");
      expect(record?.projectId).toBe(first.id);
      const project = await source.db.project.findUnique({ where: { id: first.id } });
      expect(project?.seriesName).toBe("Leftover Cycle");
      expect(project?.bookName).toBe("Book One");
      const audit = await source.db.auditEntry.findFirst({
        where: { projectId: first.id, action: "project.assign" },
        orderBy: { createdAt: "desc" },
      });
      expect(audit).not.toBeNull();
      const after = await createWorkspaceBackup(source.db, workspace.id);
      expect(after.formatVersion).toBe(2);
      const outcome = await restoreWorkspaceBackup(restored.db, after, { idStrategy: "preserve" });
      expect(outcome.ok).toBe(true);
    } finally {
      await source.cleanup();
      await restored.cleanup();
    }
  });
});
