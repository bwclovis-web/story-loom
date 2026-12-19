import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  isProjectStartId,
  landingPathForStart,
  resolveProjectStart,
} from "@/domain/projectStarts";
import { applyChapterImport } from "@/server/services/chapterImportService";
import { createProjectFromStart } from "@/server/services/projectCreateService";
import { createWorkspace } from "@/server/services/projectService";
import { createRecord } from "@/server/services/recordService";
import { createTestDb, type TestDb } from "../helpers";

describe("project starting workflows", () => {
  let t: TestDb;
  let workspaceId: string;

  beforeEach(async () => {
    t = await createTestDb();
    const workspace = await createWorkspace(t.db, { name: "Start workspace" });
    workspaceId = workspace.id;
  });

  afterEach(() => t.cleanup());

  it("recognizes start ids and landing paths", () => {
    expect(isProjectStartId("world")).toBe(true);
    expect(isProjectStartId("series")).toBe(false);
    expect(resolveProjectStart("")).toBe("manuscript");
    expect(resolveProjectStart("plan")).toBe("plan");
    expect(landingPathForStart("prj_1", "world")).toBe("/projects/prj_1/world");
    expect(landingPathForStart("prj_1", "plan")).toBe("/projects/prj_1/plan");
    expect(landingPathForStart("prj_1", "manuscript")).toBe("/projects/prj_1/write");
  });

  it("creates a world-first project without manuscript scaffolding", async () => {
    const created = await createProjectFromStart(t.db, {
      workspaceId,
      title: "Ashen Reach",
      start: "world",
      template: "fantasy",
    });
    expect(created.start).toBe("world");
    expect(created.landingPath).toBe(`/projects/${created.projectId}/world`);
    expect(created.template).toBeNull();

    const project = await t.db.project.findFirstOrThrow({ where: { id: created.projectId } });
    expect(project.title).toBe("Ashen Reach");
    expect(project.bookName).toBeNull();
    expect(project.seriesName).toBeNull();
    expect(await t.db.record.count({ where: { projectId: created.projectId } })).toBe(0);
    expect(await t.db.manuscriptDraft.count({ where: { projectId: created.projectId } })).toBe(0);
    expect(await t.db.weaveGrid.count({ where: { projectId: created.projectId } })).toBe(0);
    expect(await t.db.seriesMembership.count({ where: { projectId: created.projectId } })).toBe(0);
    expect(await t.db.project.count({ where: { workspaceId, trashedAt: null } })).toBe(1);
  });

  it("creates a planning-first project without manuscript scaffolding", async () => {
    const created = await createProjectFromStart(t.db, {
      workspaceId,
      title: "Saltmarsh Plan",
      start: "plan",
      template: "mystery",
    });
    expect(created.start).toBe("plan");
    expect(created.landingPath).toBe(`/projects/${created.projectId}/plan`);
    expect(created.template).toBeNull();
    expect(await t.db.record.count({ where: { projectId: created.projectId } })).toBe(0);
    expect(await t.db.weaveGrid.count({ where: { projectId: created.projectId } })).toBe(0);
    expect(await t.db.manuscriptDraft.count({ where: { projectId: created.projectId } })).toBe(0);
  });

  it("keeps manuscript-first templates and Write landing", async () => {
    const created = await createProjectFromStart(t.db, {
      workspaceId,
      title: "River Novel",
      start: "manuscript",
      template: "novel",
    });
    expect(created.start).toBe("manuscript");
    expect(created.landingPath).toBe(`/projects/${created.projectId}/write`);
    expect(created.template?.templateId).toBe("novel");
    expect(
      await t.db.record.count({
        where: { projectId: created.projectId, type: "manuscript_chapter", trashedAt: null },
      }),
    ).toBe(1);
  });

  it("defaults an omitted start to the manuscript workflow", async () => {
    const created = await createProjectFromStart(t.db, {
      workspaceId,
      title: "Fallback Novel",
    });
    expect(created.start).toBe("manuscript");
    expect(created.landingPath).toBe(`/projects/${created.projectId}/write`);
    expect(
      await t.db.record.count({
        where: { projectId: created.projectId, type: "manuscript_chapter", trashedAt: null },
      }),
    ).toBe(1);
  });

  it("adds a later chapter without changing earlier world identifiers", async () => {
    const created = await createProjectFromStart(t.db, {
      workspaceId,
      title: "Later Manuscript",
      start: "world",
    });
    const place = await createRecord(t.db, created.projectId, {
      type: "worldbuilding",
      title: "Glass Harbor",
      body: "Invented harbor notes.",
      fields: { kind: "place" },
      authorityStatus: "draft",
      worldScope: "book",
    });
    const placeId = place.outcomes[0]!.recordId;

    const chapter = await createRecord(t.db, created.projectId, {
      type: "manuscript_chapter",
      title: "Chapter 1",
      body: "The harbor lights came on.",
      authorityStatus: "draft",
    });

    const kept = await t.db.record.findFirstOrThrow({ where: { id: placeId } });
    expect(kept.id).toBe(placeId);
    expect(kept.projectId).toBe(created.projectId);
    expect(kept.title).toBe("Glass Harbor");
    expect(kept.body).toBe("Invented harbor notes.");
    expect(chapter.outcomes[0]!.recordId).not.toBe(placeId);
    expect(
      await t.db.record.count({
        where: { projectId: created.projectId, type: "manuscript_chapter", trashedAt: null },
      }),
    ).toBe(1);
  });

  it("imports a later chapter without changing earlier world identifiers", async () => {
    const created = await createProjectFromStart(t.db, {
      workspaceId,
      title: "Imported Later",
      start: "plan",
    });
    const note = await createRecord(t.db, created.projectId, {
      type: "reference_note",
      title: "Tide table",
      body: "Invented planning note.",
      authorityStatus: "draft",
    });
    const noteId = note.outcomes[0]!.recordId;

    const outcome = await applyChapterImport(t.db, {
      projectId: created.projectId,
      items: [
        {
          filename: "01-Harbor.md",
          content: "# Harbor\n\nThe ferry left at dawn.\n",
          title: "Harbor",
          decision: { action: "create" },
        },
      ],
    });
    expect(outcome.status).toBe("applied");

    const kept = await t.db.record.findFirstOrThrow({ where: { id: noteId } });
    expect(kept.id).toBe(noteId);
    expect(kept.title).toBe("Tide table");
    expect(kept.body).toBe("Invented planning note.");
    expect(
      await t.db.record.count({
        where: { projectId: created.projectId, type: "manuscript_chapter", trashedAt: null },
      }),
    ).toBe(1);
  });
});
