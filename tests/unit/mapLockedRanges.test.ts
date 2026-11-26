import { history, invertedEffects, redo, undo } from "@codemirror/commands";
import { EditorState, StateEffect, StateField } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import {
  mapLockedRangesThroughChange,
  mapLockedRangesThroughChangeDetailed,
  recoverNestedLocksInDoc,
  sanitizeLockedRanges,
  sanitizeLockedRangesDetailed,
} from "@/components/writing/MarkdownEditor/MarkdownEditor";
import { composeChapterWithScenes } from "@/writing/nestedSceneTail";

const setLockedRanges = StateEffect.define<readonly { start: number; end: number; sceneId?: string; sceneTitle?: string }[]>();

type LockState = {
  ranges: readonly { start: number; end: number; sceneId?: string; sceneTitle?: string }[];
  unresolved: readonly { sceneId?: string; sceneTitle?: string; body: string }[];
};

const lockedRangesField = StateField.define<LockState>({
  create: () => ({ ranges: [], unresolved: [] }),
  update(value, tr) {
    for (const effect of tr.effects) {
      if (effect.is(setLockedRanges)) {
        const { kept, discarded } = sanitizeLockedRangesDetailed(
          effect.value,
          tr.state.doc.length,
          tr.state.doc.toString(),
        );
        return { ranges: kept, unresolved: discarded };
      }
    }
    if (!tr.docChanged) return value;
    const { kept, discarded } = mapLockedRangesThroughChangeDetailed(
      value.ranges,
      tr.changes,
      tr.state.doc.length,
      tr.startState.doc.toString(),
    );
    if (discarded.length === 0) return { ranges: kept, unresolved: value.unresolved };
    return recoverNestedLocksInDoc(tr.state.doc.toString(), [...value.unresolved, ...discarded], kept);
  },
});

function stateWithLocks(doc: string, locked: readonly { start: number; end: number; sceneId?: string; sceneTitle?: string }[]) {
  return EditorState.create({
    doc,
    extensions: [
      lockedRangesField.init(() => ({
        ranges: sanitizeLockedRanges(locked, doc.length),
        unresolved: [],
      })),
      history(),
      invertedEffects.of((tr) => {
        const found: ReturnType<typeof setLockedRanges.of>[] = [];
        for (const effect of tr.effects) {
          if (effect.is(setLockedRanges)) {
            found.push(setLockedRanges.of(tr.startState.field(lockedRangesField).ranges));
          }
        }
        return found;
      }),
    ],
  });
}

describe("mapLockedRangesThroughChange", () => {
  it("drops ranges that sit past the start document instead of clamping onto leftover text", () => {
    const start = EditorState.create({ doc: "a".repeat(100) });
    const tr = start.update({ changes: { from: 0, to: 100, insert: "b".repeat(80) } });
    const stale = [{ start: 90, end: 120, sceneId: "scn_1", sceneTitle: "Dock" }];
    expect(() => mapLockedRangesThroughChange(stale, tr.changes, tr.state.doc.length)).not.toThrow();
    expect(mapLockedRangesThroughChange(stale, tr.changes, tr.state.doc.length)).toEqual([]);
    const detailed = mapLockedRangesThroughChangeDetailed(stale, tr.changes, tr.state.doc.length, start.doc.toString());
    expect(detailed.kept).toEqual([]);
    expect(detailed.discarded).toEqual([
      { sceneId: "scn_1", sceneTitle: "Dock", body: "a".repeat(10) },
    ]);
  });

  it("drops ranges that start entirely after the document", () => {
    const start = EditorState.create({ doc: "hello" });
    const tr = start.update({ changes: { from: 5, insert: "!" } });
    expect(mapLockedRangesThroughChange([{ start: 10, end: 14 }], tr.changes, tr.state.doc.length)).toEqual([]);
  });

  it("maps a valid locked range through a preceding insert and keeps scene identity", () => {
    const start = EditorState.create({ doc: "aaLOCKEDbb" });
    const tr = start.update({ changes: { from: 0, insert: "XX" } });
    const mapped = mapLockedRangesThroughChange(
      [{ start: 2, end: 8, sceneId: "scn_a", sceneTitle: "Locked" }],
      tr.changes,
      tr.state.doc.length,
    );
    expect(mapped).toEqual([{ start: 4, end: 10, sceneId: "scn_a", sceneTitle: "Locked" }]);
  });

  it("rejects absolute locks that do not fit the document after setLockedRanges and records unresolved identity", () => {
    const start = stateWithLocks("short", []);
    const tr = start.update({
      effects: setLockedRanges.of([{ start: 0, end: 500, sceneId: "scn_x", sceneTitle: "Gone" }]),
    });
    expect(tr.state.field(lockedRangesField).ranges).toEqual([]);
    expect(tr.state.field(lockedRangesField).unresolved).toEqual([
      { sceneId: "scn_x", sceneTitle: "Gone", body: "short" },
    ]);
  });

  it("clears unresolved state when locks are rebuilt from authoritative scene data", () => {
    const chapter = "Chapter prose.\n\n";
    const scene = { id: "scn_1", title: "Harbour", body: "Scene body here." };
    const composed = composeChapterWithScenes(chapter, [scene]);
    let state = stateWithLocks("x", []);
    state = state.update({
      effects: setLockedRanges.of([{ start: 0, end: 99, sceneId: scene.id, sceneTitle: scene.title }]),
    }).state;
    expect(state.field(lockedRangesField).unresolved.length).toBe(1);

    state = state.update({
      changes: { from: 0, to: 1, insert: composed.doc },
      effects: setLockedRanges.of(composed.locked),
    }).state;
    expect(state.field(lockedRangesField).ranges).toEqual(composed.locked);
    expect(state.field(lockedRangesField).unresolved).toEqual([]);
    expect(composed.locked[0]?.sceneId).toBe("scn_1");
  });

  it("restores prior locks on undo of a nest compose instead of remapping leftovers", () => {
    const chapter = "Chapter prose.\n\n";
    const scene = "Scene body here.";
    const composed = composeChapterWithScenes(chapter, [{ body: scene, id: "scn_1", title: "Scene" }]);
    let state = stateWithLocks(chapter, []);
    state = state.update({
      changes: { from: 0, to: chapter.length, insert: composed.doc },
      effects: setLockedRanges.of(composed.locked),
    }).state;
    expect(state.field(lockedRangesField).ranges).toEqual(composed.locked);

    const dispatch = (tr: { state: EditorState }) => {
      state = tr.state;
    };
    state = undo({ state, dispatch } as never) ? state : state;
    expect(state.doc.toString()).toBe(chapter);
    expect(state.field(lockedRangesField).ranges).toEqual([]);

    state = redo({ state, dispatch } as never) ? state : state;
    expect(state.doc.toString()).toBe(composed.doc);
    expect(state.field(lockedRangesField).ranges).toEqual(composed.locked);
  });
});

describe("sanitizeLockedRanges", () => {
  it("keeps only ranges inside the document", () => {
    expect(sanitizeLockedRanges([{ start: 0, end: 3 }, { start: 1, end: 99 }], 5)).toEqual([{ start: 0, end: 3 }]);
  });
});
