import { describe, expect, it } from "vitest";
import {
  chapterOffsetToDoc,
  chapterWithoutScenes,
  composeChapterWithScenes,
  docOffsetToChapter,
  passageOwner,
  sceneBreakMarkers,
  stripInlinedSceneBodies,
} from "@/writing/nestedSceneTail";

describe("composeChapterWithScenes", () => {
  it("places each scene after the next scene break, not after the chapter", () => {
    const chapter = "Open.\n---\nMiddle.\n---\nEnd.";
    const composed = composeChapterWithScenes(chapter, [{ body: "First scene." }, { body: "Second scene." }]);
    expect(composed.doc).toBe("Open.\n---\n\nFirst scene.\n\nMiddle.\n---\n\nSecond scene.\n\nEnd.");
    expect(chapterWithoutScenes(composed.doc, composed.locked)).toBe(chapter);
    expect(composed.doc.endsWith("Second scene.\n\nEnd.")).toBe(true);
    const afterFirstBreak = "Open.\n---".length;
    expect(chapterOffsetToDoc(afterFirstBreak, composed.locked)).toBe(afterFirstBreak);
    expect(docOffsetToChapter(afterFirstBreak + 2, composed.locked)).toBe(afterFirstBreak);
    const middle = chapter.indexOf("Middle.");
    expect(composed.doc[chapterOffsetToDoc(middle, composed.locked)]).toBe("M");
  });

  it("stacks extra scenes on the last break", () => {
    const chapter = "Open.\n---\nEnd.";
    const composed = composeChapterWithScenes(chapter, [{ body: "One." }, { body: "Two." }]);
    expect(composed.doc).toBe("Open.\n---\n\nOne.\n\n\nTwo.\n\nEnd.");
    expect(chapterWithoutScenes(composed.doc, composed.locked)).toBe(chapter);
  });

  it("follows the chapter when it has no scene break", () => {
    const composed = composeChapterWithScenes("Only the chapter.", [{ body: "After." }]);
    expect(composed.doc).toBe("Only the chapter.\n\nAfter.");
    expect(chapterWithoutScenes(composed.doc, composed.locked)).toBe("Only the chapter.");
  });

  it("keeps scene identity on locked ranges for rebuild warnings", () => {
    const composed = composeChapterWithScenes("Open.\n---\nEnd.", [
      { id: "scn_1", title: "Harbour", body: "First scene." },
    ]);
    expect(composed.locked).toEqual([
      { start: "Open.\n---".length, end: "Open.\n---\n\nFirst scene.\n".length, sceneId: "scn_1", sceneTitle: "Harbour" },
    ]);
  });

  it("pairs scene-break markers with scenes and maps a quotation back to the scene", () => {
    const chapter = "Open.\n---\nEnd.";
    const scenes = [{ id: "scn_1", title: "Harbour", body: "First scene." }];
    expect(sceneBreakMarkers(chapter, scenes)).toEqual([{ at: "Open.\n---".length, sceneId: "scn_1", title: "Harbour" }]);
    const composed = composeChapterWithScenes(chapter, scenes);
    const sceneAt = composed.doc.indexOf("First scene.");
    expect(passageOwner(composed.doc, composed.locked, sceneAt, sceneAt + "First scene.".length, "ch_1")).toEqual({
      recordId: "scn_1",
      localStart: 0,
      localEnd: "First scene.".length,
    });
    const endAt = composed.doc.indexOf("End.");
    const chapterOwner = passageOwner(composed.doc, composed.locked, endAt, endAt + "End.".length, "ch_1");
    expect(chapterOwner?.recordId).toBe("ch_1");
    expect(chapter.slice(chapterOwner!.localStart, chapterOwner!.localEnd)).toBe("End.");
  });

  it("stripInlinedSceneBodies removes absorbed scene prose without touching chapter", () => {
    const chapter = "Open.\n---\nEnd.";
    const scenes = [{ id: "scn_1", title: "Harbour", body: "First scene." }];
    expect(stripInlinedSceneBodies(`${chapter}\n\nFirst scene.`, scenes)).toBe(chapter);
    expect(stripInlinedSceneBodies(chapter, scenes)).toBe(chapter);
  });
});
