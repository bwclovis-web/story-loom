import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { isWeaveSurface } from "@/domain/weave";
import { MutationRejectedError } from "@/server/services/errors";
import {
  addWeaveBeat,
  createWeaveGrid,
  getWeaveGrid,
} from "@/server/services/weaveService";
import {
  addIdeaToWeaveStage,
  adoptWeaveStructures,
  getWeavePlanPlanning,
  listWeaveGridManuscriptPlacements,
  setWeaveIdeaManuscriptPlacements,
  setWeavePreferredSurface,
} from "@/server/services/weaveStructureService";
import { buildWeaveOutlineView } from "@/weave/outlineView";
import { createTestDb, IDS, seedProject, type TestDb } from "../helpers";

describe("Weave read-only Outline", () => {
  let t: TestDb;

  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  });

  afterEach(async () => {
    await t.cleanup();
  });

  it("presents existing beat identities and refuses to persist outline as preferredSurface", async () => {
    const chapterBefore = await t.db.record.findUniqueOrThrow({
      where: { id: IDS.chapter },
      select: { position: true, parentRecordId: true },
    });
    const adopted = await adoptWeaveStructures(t.db, IDS.project, {
      presetIds: ["three-act"],
      viewKind: "original",
      title: "Invented outline plan",
      clientRequestId: "req-outline-plan",
    });
    expect(adopted.ok).toBe(true);
    if (!adopted.ok) return;

    const planning = await getWeavePlanPlanning(t.db, IDS.project, adopted.gridId);
    const stage = planning.structures[0]?.stages[0];
    expect(stage).toBeTruthy();
    const idea = await addIdeaToWeaveStage(t.db, IDS.project, stage!.id, {
      title: "Find the dry ledger",
      body: "Invented planning note.",
    });
    await setWeaveIdeaManuscriptPlacements(t.db, IDS.project, idea.beatId, [IDS.chapter]);
    await setWeavePreferredSurface(t.db, IDS.project, adopted.gridId, "beat_sheet");

    expect(isWeaveSurface("outline")).toBe(false);
    await expect(
      setWeavePreferredSurface(t.db, IDS.project, adopted.gridId, "outline" as never),
    ).rejects.toBeInstanceOf(MutationRejectedError);

    const after = await getWeavePlanPlanning(t.db, IDS.project, adopted.gridId);
    expect(after.surface).toBe("beat_sheet");
    const grid = await getWeaveGrid(t.db, IDS.project, adopted.gridId);
    expect(grid.beats.map((beat) => beat.id)).toEqual([idea.beatId]);
    const placements = await listWeaveGridManuscriptPlacements(t.db, IDS.project, adopted.gridId);
    expect(placements.get(idea.beatId)).toEqual([IDS.chapter]);

    const outline = buildWeaveOutlineView({
      beats: grid.beats.map((beat) => ({
        id: beat.id,
        title: beat.title,
        threadId: beat.threadId,
        planningRowId: beat.planningRowId,
        cellOrder: beat.cellOrder,
        manuscriptRecordId: beat.manuscriptRecordId,
      })),
      structures: after.structures.map((structure) => ({
        id: structure.id,
        title: structure.title,
        position: structure.position,
        stages: structure.stages.map((row) => ({
          id: row.id,
          title: row.title,
          groupKey: row.groupKey,
          groupTitle: row.groupTitle,
          position: row.position,
          ideas: row.ideas.map((item) => ({ beatId: item.beatId, position: item.position })),
        })),
      })),
      threads: grid.threads.map((thread) => ({
        id: thread.id,
        title: thread.title,
        position: thread.position,
      })),
      planningRows: after.planningRows.map((row) => ({
        id: row.id,
        title: row.title,
        position: row.position,
      })),
      manuscriptChapters: [
        {
          id: IDS.chapter,
          title: "Chapter 1",
          rows: [{ id: IDS.chapter, title: "Chapter 1", kind: "chapter" }],
        },
      ],
      manuscriptLinksByBeat: new Map([
        [idea.beatId, [{ recordId: IDS.chapter, title: "Chapter 1", unavailable: false }]],
      ]),
      sectionTitles: {
        structures: "Structures",
        threads: "Story threads",
        planningRows: "Planning moments",
        manuscript: "Manuscript placements",
        other: "Other beats on this plan",
        unthreaded: "No story thread",
        unplaced: "Unplaced",
      },
    });
    expect(outline.beatIds).toEqual([idea.beatId]);
    expect(outline.sections.some((section) => section.id === "structures")).toBe(true);

    const chapterAfter = await t.db.record.findUniqueOrThrow({
      where: { id: IDS.chapter },
      select: { position: true, parentRecordId: true },
    });
    expect(chapterAfter).toEqual(chapterBefore);
  });

  it("keeps a freeform beat identity on Outline without creating a second beat", async () => {
    const grid = await createWeaveGrid(t.db, IDS.project, {
      title: "Freeform invented plan",
      viewKind: "original",
    });
    const beat = await addWeaveBeat(t.db, IDS.project, grid.id, {
      title: "Loose invented beat",
      x: 40,
      y: 60,
    });
    const loaded = await getWeaveGrid(t.db, IDS.project, grid.id);
    expect(loaded.beats).toHaveLength(1);
    expect(loaded.beats[0]?.id).toBe(beat.id);
    expect(loaded.preferredSurface).toBeNull();
  });
});
