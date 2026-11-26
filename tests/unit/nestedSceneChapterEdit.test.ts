/**
 * Nested-scene chapter editing: chapter prose must stay editable while scene
 * bodies stay locked. Unresolved locks must not freeze the whole document.
 */
import { EditorState, StateEffect, StateField } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import {
  chapterTextWithLockFallback,
  mapLockedRangesThroughChangeDetailed,
  recoverNestedLocksInDoc,
  sanitizeLockedRanges,
  sanitizeLockedRangesDetailed,
  replaceWholeDoc,
} from "@/components/writing/MarkdownEditor/MarkdownEditor";
import { composeChapterWithScenes, stripInlinedSceneBodies, type LockedRange } from "@/writing/nestedSceneTail";

const setLockedRanges = StateEffect.define<readonly LockedRange[]>();

type Unresolved = { sceneId?: string; sceneTitle?: string; body: string };
type LockState = {
  ranges: readonly LockedRange[];
  unresolved: readonly Unresolved[];
};

function hitsLocked(from: number, to: number, ranges: readonly LockedRange[]): boolean {
  return ranges.some((range) => from < range.end && to > range.start);
}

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

/** Production rule: only hitsLocked blocks — unresolved must not freeze chapter typing. */
const changeFilter = EditorState.changeFilter.of((tr) => {
  if (!tr.docChanged || tr.annotation(replaceWholeDoc)) return true;
  const ranges = tr.startState.field(lockedRangesField, false)?.ranges ?? [];
  if (ranges.length === 0) return true;
  let allowed = true;
  tr.changes.iterChanges((from, to) => {
    if (hitsLocked(from, to, ranges)) allowed = false;
  });
  return allowed;
});

function stateWithNestedLocks(doc: string, locked: readonly LockedRange[]) {
  return EditorState.create({
    doc,
    extensions: [
      lockedRangesField.init(() => ({
        ranges: sanitizeLockedRanges(locked, doc.length),
        unresolved: [],
      })),
      changeFilter,
    ],
  });
}

function tryInsert(state: EditorState, pos: number, text = "X"): { allowed: boolean; next: EditorState } {
  const before = state.doc.toString();
  const tr = state.update({ changes: { from: pos, insert: text } });
  const allowed = tr.docChanged && tr.state.doc.toString() !== before;
  return { allowed, next: allowed ? tr.state : state };
}

describe("nested scene chapter edit", () => {
  const chapter = "Chapter prose before the break.\n\n---\n\nChapter prose after.";
  const scene = { id: "scn_1", title: "Harbour", body: "Locked scene body." };
  const composed = composeChapterWithScenes(chapter, [scene]);

  it("allows inserting a character in the chapter portion before the locked range", () => {
    const state = stateWithNestedLocks(composed.doc, composed.locked);
    const lock = composed.locked[0]!;
    const insertAt = Math.min(5, lock.start - 1);
    expect(tryInsert(state, insertAt, "Z").allowed).toBe(true);
  });

  it("blocks inserts inside the locked scene body", () => {
    const state = stateWithNestedLocks(composed.doc, composed.locked);
    const lock = composed.locked[0]!;
    expect(tryInsert(state, lock.start + 2, "!").allowed).toBe(false);
  });

  it("keeps locks when mapping a simple insert before the lock", () => {
    const state = stateWithNestedLocks(composed.doc, composed.locked);
    const lock = composed.locked[0]!;
    const tr = state.update({ changes: { from: 3, insert: "Z" } });
    expect(tr.state.field(lockedRangesField).unresolved).toEqual([]);
    expect(tr.state.field(lockedRangesField).ranges[0]).toEqual({
      start: lock.start + 1,
      end: lock.end + 1,
      sceneId: "scn_1",
      sceneTitle: "Harbour",
    });
  });

  it("still allows chapter edits when unresolved.length > 0 and ranges are empty", () => {
    const state = EditorState.create({
      doc: "chapter text here",
      extensions: [
        lockedRangesField.init(() => ({
          ranges: [],
          unresolved: [{ sceneId: "scn_1", sceneTitle: "Harbour", body: "Locked scene body." }],
        })),
        changeFilter,
      ],
    });

    expect(tryInsert(state, 0, "Z").allowed).toBe(true);
  });

  it("recovers a lock by finding the scene body after a stale absolute range", () => {
    const doc = composed.doc;
    const lock = composed.locked[0]!;
    const body = doc.slice(lock.start, lock.end);
    const recovered = recoverNestedLocksInDoc(
      doc,
      [{ sceneId: "scn_1", sceneTitle: "Harbour", body }],
      [],
    );
    expect(recovered.unresolved).toEqual([]);
    expect(recovered.ranges).toEqual([
      { start: lock.start, end: lock.end, sceneId: "scn_1", sceneTitle: "Harbour" },
    ]);
  });

  it("strips unresolved scene bodies from chapter text used for saves", () => {
    const lock = composed.locked[0]!;
    const body = composed.doc.slice(lock.start, lock.end);
    const chapterOnly = chapterTextWithLockFallback(composed.doc, [], [
      { sceneId: "scn_1", sceneTitle: "Harbour", body },
    ]);
    expect(chapterOnly).toBe(chapter);
    expect(chapterOnly).not.toContain("Locked scene body.");
  });

  it("stripInlinedSceneBodies removes absorbed scene prose before rebuild", () => {
    const absorbed = `${chapter}\n\n${scene.body}`;
    expect(stripInlinedSceneBodies(absorbed, [scene])).toBe(chapter);
  });
});
