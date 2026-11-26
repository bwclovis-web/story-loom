import { describe, expect, it } from "vitest";
import {
  chapterOffsetToDoc,
  chapterWithoutScenes,
  composeChapterWithScenes,
  docOffsetToChapter,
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

  it("stripInlinedSceneBodies removes absorbed scene prose without touching chapter", () => {
    const chapter = "Open.\n---\nEnd.";
    const scenes = [{ id: "scn_1", title: "Harbour", body: "First scene." }];
    expect(stripInlinedSceneBodies(`${chapter}\n\nFirst scene.`, scenes)).toBe(chapter);
    expect(stripInlinedSceneBodies(chapter, scenes)).toBe(chapter);
  });
});
