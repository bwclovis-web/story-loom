import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256, stableStringify } from "@/domain/json";
import type { Db } from "@/server/db";
import {
  backupChecksum,
  createWorkspaceBackup,
  restoreWorkspaceBackup,
  validateWorkspaceBackup,
} from "@/server/services/backupService";
import { MutationRejectedError } from "@/server/services/errors";
import { linkReference } from "@/server/services/linkService";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import { createRecord, moveRecordToTrash } from "@/server/services/recordService";
import { listReferencePickerEntries } from "@/server/services/referencePickerService";
import { resolveAvailableReference } from "@/server/services/seriesBibleService";
import { applyDetachFromSeries } from "@/server/services/seriesDetachApplyService";
import { previewDetachFromSeries } from "@/server/services/seriesDetachPreviewService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { addWeaveBeat, addWeaveBeatWorldRef, createWeaveGrid, getWeaveGrid } from "@/server/services/weaveService";
import { createSceneFromWeaveBeat } from "@/server/services/weavePresetService";
import { createTestDb } from "../helpers";

afterEach(() => {
  vi.unstubAllEnvs();
});

function enableReader() {
  vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
}

function resign<T extends { checksum: string }>(backup: T): T {
  const { checksum: _ignored, ...body } = backup;
  return { ...body, checksum: backupChecksum(body) } as T;
}

async function fingerprint(db: Db) {
  const [workspaces, records, refs, memberships] = await Promise.all([
    db.workspace.findMany({ orderBy: { id: "asc" }, select: { id: true } }),
    db.record.findMany({ orderBy: { id: "asc" }, select: { id: true, projectId: true, title: true, body: true } }),
    db.weaveBeatWorldRef.findMany({ orderBy: { id: "asc" } }),
    db.seriesMembership.findMany({ orderBy: { projectId: "asc" } }),
  ]);
  return sha256(stableStringify({ workspaces, records, refs, memberships }));
}

async function seedSeries(db: Db) {
  enableReader();
  const workspace = await createWorkspace(db, { id: "wsp_a4s2", name: "A4S2 Press" });
  const first = await createProject(db, { id: "prj_a4s2_one", workspaceId: workspace.id, title: "First Ledger" });
  const second = await createProject(db, { id: "prj_a4s2_two", workspaceId: workspace.id, title: "Second Ledger" });
  const series = await createSeries(db, { id: "ser_a4s2", workspaceId: workspace.id, name: "A4S2 Cycle" });
  await createSeriesMembership(db, { seriesId: series.id, projectId: first.id, seriesPosition: 1 });
  await createSeriesMembership(db, { seriesId: series.id, projectId: second.id, seriesPosition: 2 });
  await createRecord(db, first.id, {
    recordId: "rec_a4s2_local",
    type: "worldbuilding",
    title: "Local Well",
    body: "A well.",
    authorityStatus: "draft",
    worldScope: "book",
  });
  await createRecord(db, first.id, {
    recordId: "rec_a4s2_shared_one",
    type: "worldbuilding",
    title: "Shared Harbor",
    body: "A quay.",
    authorityStatus: "draft",
    worldScope: "series",
  });
  await createRecord(db, second.id, {
    recordId: "rec_a4s2_shared_two",
    type: "worldbuilding",
    title: "Shared Light",
    body: "A lamp.",
    authorityStatus: "draft",
    worldScope: "series",
  });
  await createRecord(db, second.id, {
    recordId: "rec_a4s2_book_two",
    type: "worldbuilding",
    title: "Book Two Shed",
    body: "A shed.",
    authorityStatus: "draft",
    worldScope: "book",
  });
  await createRecord(db, first.id, {
    recordId: "rec_a4s2_chapter",
    type: "manuscript_chapter",
    title: "Chapter 1",
    body: "The quay was quiet.",
    authorityStatus: "draft",
  });
  return { workspace, first, second, series };
}

async function addBeat(db: Db, projectId: string, title: string) {
  const grid = await createWeaveGrid(db, projectId, { title: `${title} grid`, viewKind: "original" });
  const beat = await addWeaveBeat(db, projectId, grid.id, { title, x: 1, y: 1 });
  return { grid, beat };
}

describe("A4-S2 Weave citations, restore, and detach", () => {
  it("uses an isolated temporary database", async () => {
    const t = await createTestDb();
    try {
      const file = t.file.replace(/\\/g, "/").toLowerCase();
      expect(file.endsWith("/prisma/dev.db")).toBe(false);
      expect(file.includes("c:/repos/wordlyeditor/prisma/dev.db")).toBe(false);
    } finally {
      await t.cleanup();
    }
  });

  it("lists and cites a series-shared reference available to the current book", async () => {
    const t = await createTestDb();
    try {
      const { first, second } = await seedSeries(t.db);
      expect((await listSeriesBookProjects(t.db, first.id)).map((book) => book.id).sort()).toEqual(
        [first.id, second.id].sort(),
      );
      const listed = await listReferencePickerEntries(t.db, first.id);
      expect(listed.entries.map((entry) => entry.id)).toEqual(
        expect.arrayContaining(["rec_a4s2_local", "rec_a4s2_shared_one", "rec_a4s2_shared_two"]),
      );
      expect(listed.entries.map((entry) => entry.id)).not.toContain("rec_a4s2_book_two");
      expect(await resolveAvailableReference(t.db, first.id, "rec_a4s2_shared_two")).not.toBeNull();

      const { grid, beat } = await addBeat(t.db, first.id, "Harbor beat");
      const cited = await addWeaveBeatWorldRef(t.db, first.id, grid.id, beat.id, "rec_a4s2_shared_two");
      expect(cited.worldRefs).toHaveLength(1);
      expect(cited.worldRefs[0]?.recordId).toBe("rec_a4s2_shared_two");
      expect(cited.worldRefs[0]?.unavailable).toBe(false);
      const stored = await t.db.weaveBeatWorldRef.findFirstOrThrow({ where: { beatId: beat.id } });
      expect(stored.projectId).toBe(first.id);
      expect(stored.recordId).toBe("rec_a4s2_shared_two");

      const canvas = readFileSync(
        path.resolve(__dirname, "../../src/app/projects/[projectId]/plan/weave/WeaveCanvas.tsx"),
        "utf8",
      );
      expect(canvas).toContain("WeaveWorldRefPicker");
      expect(canvas).not.toContain("worldChoices");
      const picker = readFileSync(
        path.resolve(__dirname, "../../src/app/projects/[projectId]/plan/weave/WeaveWorldRefPicker.tsx"),
        "utf8",
      );
      expect(picker).toContain("loadReferencePickerAction(projectId, WEAVE_CITATION_TYPES)");
    } finally {
      await t.cleanup();
    }
  });

  it("keeps standalone citations within the book and refuses a sibling record", async () => {
    const t = await createTestDb();
    try {
      enableReader();
      const workspace = await createWorkspace(t.db, { name: "Solo Press" });
      const book = await createProject(t.db, { workspaceId: workspace.id, title: "Solo Ledger" });
      const other = await createProject(t.db, { workspaceId: workspace.id, title: "Other Ledger" });
      await createRecord(t.db, book.id, {
        recordId: "rec_a4s2_solo",
        type: "worldbuilding",
        title: "Solo Harbor",
        body: "A local quay.",
        authorityStatus: "draft",
      });
      await createRecord(t.db, other.id, {
        recordId: "rec_a4s2_other",
        type: "worldbuilding",
        title: "Other Harbor",
        body: "Another quay.",
        authorityStatus: "draft",
        worldScope: "series",
      });
      const listed = await listReferencePickerEntries(t.db, book.id);
      expect(listed.entries.map((entry) => entry.id)).toEqual(["rec_a4s2_solo"]);
      const { grid, beat } = await addBeat(t.db, book.id, "Solo beat");
      const cited = await addWeaveBeatWorldRef(t.db, book.id, grid.id, beat.id, "rec_a4s2_solo");
      expect(cited.worldRefs[0]?.recordId).toBe("rec_a4s2_solo");
      await expect(addWeaveBeatWorldRef(t.db, book.id, grid.id, beat.id, "rec_a4s2_other")).rejects.toBeInstanceOf(
        MutationRejectedError,
      );
    } finally {
      await t.cleanup();
    }
  });

  it("keeps an unavailable citation visible and does not delete it", async () => {
    const t = await createTestDb();
    try {
      const { first } = await seedSeries(t.db);
      const { grid, beat } = await addBeat(t.db, first.id, "Unavailable beat");
      await addWeaveBeatWorldRef(t.db, first.id, grid.id, beat.id, "rec_a4s2_shared_two");
      await moveRecordToTrash(t.db, "prj_a4s2_two", "rec_a4s2_shared_two", false);
      const view = await getWeaveGrid(t.db, first.id, grid.id);
      expect(view.beats[0]?.worldRefs).toHaveLength(1);
      expect(view.beats[0]?.worldRefs[0]?.recordId).toBe("rec_a4s2_shared_two");
      expect(view.beats[0]?.worldRefs[0]?.unavailable).toBe(true);
      expect(await t.db.weaveBeatWorldRef.count()).toBe(1);
    } finally {
      await t.cleanup();
    }
  });

  it("creates an empty scene and copies only manuscript links this book already accepts", async () => {
    const t = await createTestDb();
    try {
      const { first } = await seedSeries(t.db);
      const { grid, beat } = await addBeat(t.db, first.id, "Scene beat");
      await addWeaveBeatWorldRef(t.db, first.id, grid.id, beat.id, "rec_a4s2_local");
      await addWeaveBeatWorldRef(t.db, first.id, grid.id, beat.id, "rec_a4s2_shared_two");
      const created = await createSceneFromWeaveBeat(t.db, first.id, beat.id, { chapterId: "rec_a4s2_chapter" });
      expect(created.manuscriptRecordId).toBeTruthy();
      const scene = await t.db.record.findUniqueOrThrow({ where: { id: created.manuscriptRecordId! } });
      expect(scene.body).toBe("");
      expect(scene.parentRecordId).toBe("rec_a4s2_chapter");
      const links = await t.db.recordLink.findMany({ where: { fromRecordId: scene.id }, orderBy: { toRecordId: "asc" } });
      expect(links.map((link) => link.toRecordId)).toEqual(["rec_a4s2_local"]);
      expect(created.worldRefs.map((ref) => ref.recordId).sort()).toEqual(
        ["rec_a4s2_local", "rec_a4s2_shared_two"].sort(),
      );
    } finally {
      await t.cleanup();
    }
  });

  it("restores a series-compatible Weave citation and a same-book citation", async () => {
    const source = await createTestDb();
    const target = await createTestDb();
    try {
      const { workspace, first } = await seedSeries(source.db);
      const { grid, beat } = await addBeat(source.db, first.id, "Restore beat");
      await addWeaveBeatWorldRef(source.db, first.id, grid.id, beat.id, "rec_a4s2_local");
      await addWeaveBeatWorldRef(source.db, first.id, grid.id, beat.id, "rec_a4s2_shared_two");
      const backup = await createWorkspaceBackup(source.db, workspace.id);
      expect(backup.formatVersion).toBe(2);
      const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      const refs = await target.db.weaveBeatWorldRef.findMany({ orderBy: { recordId: "asc" } });
      expect(refs.map((ref) => ref.recordId)).toEqual(["rec_a4s2_local", "rec_a4s2_shared_two"]);
      expect(refs.every((ref) => ref.projectId === first.id)).toBe(true);
    } finally {
      await source.cleanup();
      await target.cleanup();
    }
  });

  it("refuses restore of invalid Weave citations and writes nothing", async () => {
    const source = await createTestDb();
    const target = await createTestDb();
    try {
      const { workspace, first, second } = await seedSeries(source.db);
      const { grid, beat } = await addBeat(source.db, first.id, "Refuse beat");
      await addWeaveBeatWorldRef(source.db, first.id, grid.id, beat.id, "rec_a4s2_shared_two");
      const backup = await createWorkspaceBackup(source.db, workspace.id);
      if (backup.formatVersion === 1) throw new Error("expected a Series-capable backup");
      const before = await fingerprint(target.db);

      const missing = resign({
        ...backup,
        weaveBeatWorldRefs: (backup.weaveBeatWorldRefs ?? []).map((ref) => ({ ...ref, recordId: "rec_missing_cite" })),
      });
      const missingRestore = await restoreWorkspaceBackup(target.db, missing, { idStrategy: "preserve" });
      expect(missingRestore.ok).toBe(false);
      expect(await fingerprint(target.db)).toBe(before);

      const bookScoped = resign({
        ...backup,
        weaveBeatWorldRefs: (backup.weaveBeatWorldRefs ?? []).map((ref) => ({ ...ref, recordId: "rec_a4s2_book_two" })),
      });
      const bookScopedRestore = await restoreWorkspaceBackup(target.db, bookScoped, { idStrategy: "preserve" });
      expect(bookScopedRestore.ok).toBe(false);
      expect(await fingerprint(target.db)).toBe(before);

      const detachedMemberships = (backup.seriesMemberships ?? []).filter((row) => row.projectId !== first.id);
      const detached = resign({
        ...backup,
        seriesMemberships: detachedMemberships,
        counts: { ...backup.counts, seriesMemberships: detachedMemberships.length },
      });
      const detachedRestore = await restoreWorkspaceBackup(target.db, detached, { idStrategy: "preserve" });
      expect(detachedRestore.ok).toBe(false);
      expect(await fingerprint(target.db)).toBe(before);

      const unconfirmed = resign({
        ...backup,
        seriesMemberships: [],
        counts: { ...backup.counts, seriesMemberships: 0 },
        projects: backup.projects.map((project) =>
          project.id === first.id || project.id === second.id ? { ...project, seriesName: "Leftover Cycle" } : project,
        ),
      });
      const unconfirmedRestore = await restoreWorkspaceBackup(target.db, unconfirmed, { idStrategy: "preserve" });
      expect(unconfirmedRestore.ok).toBe(false);
      expect(await fingerprint(target.db)).toBe(before);

      await linkReference(source.db, first.id, "rec_a4s2_chapter", "rec_a4s2_local");
      const withLink = await createWorkspaceBackup(source.db, workspace.id);
      const siblingManuscript = resign({
        ...withLink,
        recordLinks: (withLink.recordLinks ?? []).map((link) => ({ ...link, toRecordId: "rec_a4s2_shared_two" })),
      });
      const manuscriptRestore = await restoreWorkspaceBackup(target.db, siblingManuscript, { idStrategy: "preserve" });
      expect(manuscriptRestore.ok).toBe(false);
      expect(await fingerprint(target.db)).toBe(before);
      const manuscriptValidation = await validateWorkspaceBackup(target.db, siblingManuscript, { idStrategy: "preserve" });
      expect(manuscriptValidation.ok).toBe(false);
    } finally {
      await source.cleanup();
      await target.cleanup();
    }
  });

  it("classifies sibling Weave citations as blocking and same-book citations as remaining valid", async () => {
    const source = await createTestDb();
    try {
      const { workspace, first, second, series } = await seedSeries(source.db);
      const leaving = await addBeat(source.db, first.id, "Leaving beat");
      const sibling = await addBeat(source.db, second.id, "Sibling beat");
      const same = await addWeaveBeatWorldRef(source.db, first.id, leaving.grid.id, leaving.beat.id, "rec_a4s2_local");
      const outbound = await addWeaveBeatWorldRef(
        source.db,
        first.id,
        leaving.grid.id,
        leaving.beat.id,
        "rec_a4s2_shared_two",
      );
      const inbound = await addWeaveBeatWorldRef(
        source.db,
        second.id,
        sibling.grid.id,
        sibling.beat.id,
        "rec_a4s2_shared_one",
      );
      const before = await fingerprint(source.db);
      const preview = await previewDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
      });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") return;
      expect(await fingerprint(source.db)).toBe(before);
      const sameRef = same.worldRefs.find((ref) => ref.recordId === "rec_a4s2_local");
      const outboundRef = outbound.worldRefs.find((ref) => ref.recordId === "rec_a4s2_shared_two");
      const inboundRef = inbound.worldRefs.find((ref) => ref.recordId === "rec_a4s2_shared_one");
      const sameItem = preview.preview.items.find((item) => item.dependentId === sameRef?.id);
      const outboundItem = preview.preview.items.find((item) => item.dependentId === outboundRef?.id);
      const inboundItem = preview.preview.items.find((item) => item.dependentId === inboundRef?.id);
      expect(sameItem?.class).toBe("remaining_valid");
      expect(outboundItem?.class).toBe("blocking");
      expect(inboundItem?.class).toBe("blocking");
      expect(sameItem?.containerTitle).toBe("Leaving beat grid / Leaving beat");
      expect(outboundItem?.containerTitle).toBe("Leaving beat grid / Leaving beat");
      expect(inboundItem?.containerTitle).toBe("Sibling beat grid / Sibling beat");

      const refused = await applyDetachFromSeries(source.db, {
        workspaceId: workspace.id,
        seriesId: series.id,
        projectId: first.id,
        previewToken: preview.preview.previewToken,
        confirmed: true,
      });
      expect(refused.status).toBe("rejected");
      expect(await source.db.seriesMembership.findUnique({ where: { projectId: first.id } })).not.toBeNull();
      expect(await source.db.weaveBeatWorldRef.count()).toBe(3);
    } finally {
      await source.cleanup();
    }
  });
});
