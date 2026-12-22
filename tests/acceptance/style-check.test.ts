import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createRecord } from "@/server/services/recordService";
import { runManuscriptStyleCheck } from "@/server/services/styleCheckService";
import { countWords } from "@/writing/wordCount";
import { CHAPTER_PROSE, createTestDb, IDS, seedProject, snapshotState, type TestDb } from "../helpers";

describe("manuscript style check", () => {
  let t: TestDb;

  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  });
  afterEach(async () => {
    await t.cleanup();
  });

  it("reads saved chapters without writing", async () => {
    const before = await snapshotState(t.db);
    const result = await runManuscriptStyleCheck(t.db, { projectId: IDS.project });
    expect(result.records.length).toBeGreaterThanOrEqual(0);
    for (const row of result.records) {
      expect(row.currentRevision).toBeGreaterThanOrEqual(1);
      expect(row.savedBodyIdentity).toMatch(/^[0-9a-f]{64}$/);
    }
    expect(await snapshotState(t.db)).toEqual(before);
  });

  it("counts a chapter bar as the chapter plus its linked scenes", async () => {
    const sceneBody = "One two three four.";
    await createRecord(t.db, IDS.project, {
      recordId: "rec_style_scene",
      type: "manuscript_scene",
      title: "Lamp room",
      body: sceneBody,
      authorityStatus: "draft",
      parentRecordId: IDS.chapter,
    });
    const result = await runManuscriptStyleCheck(t.db, { projectId: IDS.project });
    const chapter = result.pacing.find((bar) => bar.id === IDS.chapter);
    const scene = result.pacing.find((bar) => bar.id === "rec_style_scene");
    expect(scene?.words).toBe(countWords(sceneBody));
    expect(chapter?.words).toBe(countWords(CHAPTER_PROSE) + countWords(sceneBody));
  });
});