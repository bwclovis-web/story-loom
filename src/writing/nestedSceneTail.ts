/**
 * Scene text shown inside a chapter editor. Locked ranges are the scene
 * bodies: they are visible in the chapter window and are not part of the
 * saved chapter.
 *
 * Each scene, in book order, is placed after the next scene break in the
 * chapter (`---`, `***`, `* * *`, `#`, `⁂`). Scenes past the last break
 * follow that break. With no break, they follow the chapter.
 *
 * Optional `sceneId` / `sceneTitle` identify the authoritative scene record
 * so the editor can warn and rebuild if a lock is discarded. These are
 * client editing locks, not server-side record protection.
 */

export interface LockedRange {
  start: number;
  end: number;
  sceneId?: string;
  sceneTitle?: string;
}

export interface NestedSceneInput {
  body: string;
  id?: string;
  title?: string;
}

export interface ComposedChapter {
  doc: string;
  locked: LockedRange[];
}

const SCENE_BREAK = /^ {0,3}(?:([-*_])(?:[ \t]*\1){2,}|#|⁂)[ \t]*$/;

type SceneEntry = { id?: string; title?: string; body: string };

function sceneEntries(scenes: readonly NestedSceneInput[]): SceneEntry[] {
  return scenes
    .map((scene) => ({
      id: scene.id,
      title: scene.title,
      body: scene.body.replace(/^\n+/, "").replace(/\s+$/, ""),
    }))
    .filter((scene) => scene.body.length > 0);
}

function lockFor(start: number, end: number, scene: SceneEntry): LockedRange {
  return {
    start,
    end,
    ...(scene.id ? { sceneId: scene.id } : {}),
    ...(scene.title ? { sceneTitle: scene.title } : {}),
  };
}

export function composeChapterWithScenes(
  chapter: string,
  scenes: readonly NestedSceneInput[],
): ComposedChapter {
  const bodies = sceneEntries(scenes);
  if (bodies.length === 0) return { doc: chapter, locked: [] };

  const lines = chapter.split("\n");
  const breaks = lines.flatMap((line, index) => (SCENE_BREAK.test(line) ? [index] : []));
  if (breaks.length === 0) {
    let doc = chapter;
    const locked: LockedRange[] = [];
    for (const scene of bodies) {
      const chunk = `\n\n${scene.body}`;
      const start = doc.length;
      doc += chunk;
      locked.push(lockFor(start, doc.length, scene));
    }
    return { doc, locked };
  }

  const atBreak = new Map<number, SceneEntry[]>();
  breaks.forEach((lineNo, index) => {
    if (index < bodies.length) atBreak.set(lineNo, [bodies[index]!]);
  });
  if (bodies.length > breaks.length) {
    const last = breaks[breaks.length - 1]!;
    atBreak.set(last, [...(atBreak.get(last) ?? []), ...bodies.slice(breaks.length)]);
  }

  let doc = "";
  const locked: LockedRange[] = [];
  lines.forEach((line, index) => {
    if (index > 0) doc += "\n";
    doc += line;
    for (const scene of atBreak.get(index) ?? []) {
      const chunk = `\n\n${scene.body}\n`;
      const start = doc.length;
      doc += chunk;
      locked.push(lockFor(start, doc.length, scene));
    }
  });
  return { doc, locked };
}

/** Scene prose stored in locked ranges, without the blank lines the composer adds. */
export function sceneBodiesFromDoc(doc: string, locked: readonly LockedRange[]): string[] {
  return locked
    .map((range) => doc.slice(range.start, range.end).replace(/^\n+/, "").replace(/\s+$/, ""))
    .filter((body) => body.length > 0);
}

/** Chapter text with scene ranges removed. */
export function chapterWithoutScenes(doc: string, locked: readonly LockedRange[]): string {
  const ranges = [...locked].sort((a, b) => a.start - b.start);
  let out = "";
  let cursor = 0;
  for (const range of ranges) {
    out += doc.slice(cursor, range.start);
    cursor = range.end;
  }
  return out + doc.slice(cursor);
}

/**
 * Remove inlined nested-scene bodies from chapter text (e.g. after locks were
 * dropped and scene prose was briefly treated as chapter). Used before rebuild
 * so compose does not duplicate scenes.
 */
export function stripInlinedSceneBodies(chapter: string, scenes: readonly NestedSceneInput[]): string {
  let out = chapter;
  for (const scene of sceneEntries(scenes)) {
    const variants = [`\n\n${scene.body}\n`, `\n\n${scene.body}`, scene.body];
    let removed = false;
    for (const variant of variants) {
      const at = out.indexOf(variant);
      if (at < 0) continue;
      out = out.slice(0, at) + out.slice(at + variant.length);
      removed = true;
      break;
    }
    if (!removed) continue;
  }
  return out;
}

/** Map an offset in the saved chapter onto the composed editor document. */
export function chapterOffsetToDoc(offset: number, locked: readonly LockedRange[]): number {
  let remaining = Math.max(0, offset);
  let last = 0;
  for (const range of locked) {
    const gap = range.start - last;
    if (remaining <= gap) return last + remaining;
    remaining -= gap;
    last = range.end;
  }
  return last + remaining;
}

/** Map an editor offset back onto the saved chapter. Points inside a scene land at its start. */
export function docOffsetToChapter(offset: number, locked: readonly LockedRange[]): number {
  let removed = 0;
  for (const range of locked) {
    if (offset <= range.start) return offset - removed;
    if (offset >= range.end) removed += range.end - range.start;
    else return range.start - removed;
  }
  return offset - removed;
}
