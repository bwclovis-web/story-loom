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

export interface SceneBreakMarker {
  /** Offset just after the scene-break line in the chapter text. */
  at: number;
  sceneId: string;
  title: string;
}

/** Pair scene-break lines with linked scenes, in the same order the chapter editor nests them. */
export function sceneBreakMarkers(doc: string, scenes: readonly NestedSceneInput[]): SceneBreakMarker[] {
  const bodies = sceneEntries(scenes).filter((scene): scene is SceneEntry & { id: string } => Boolean(scene.id));
  if (bodies.length === 0) return [];
  const lines = doc.split("\n");
  const breaks: number[] = [];
  let offset = 0;
  lines.forEach((line, index) => {
    if (SCENE_BREAK.test(line)) breaks.push(offset + line.length);
    offset += line.length + (index < lines.length - 1 ? 1 : 0);
  });
  const markers: SceneBreakMarker[] = [];
  const place = (scene: SceneEntry & { id: string }, at: number) => {
    markers.push({ at, sceneId: scene.id, title: scene.title ?? "" });
  };
  if (breaks.length === 0) {
    for (const scene of bodies) place(scene, doc.length);
    return markers;
  }
  breaks.forEach((at, index) => {
    const scene = bodies[index];
    if (scene) place(scene, at);
  });
  if (bodies.length > breaks.length) {
    const at = breaks[breaks.length - 1]!;
    for (const scene of bodies.slice(breaks.length)) place(scene, at);
  }
  return markers;
}

function sceneBodyBounds(doc: string, range: LockedRange): { start: number; end: number } | null {
  if (!range.sceneId || range.end <= range.start) return null;
  const chunk = doc.slice(range.start, range.end);
  const lead = chunk.match(/^\n*/)?.[0].length ?? 0;
  const rest = chunk.slice(lead);
  const trail = rest.match(/\s*$/)?.[0].length ?? 0;
  const start = range.start + lead;
  const end = range.end - trail;
  if (end <= start) return null;
  return { start, end };
}

/**
 * Which saved record holds a quotation in a composed chapter.
 * Offsets are local to that record's body. A quote that crosses the chapter
 * and a scene, or that sits only in the blank lines around a scene, is refused.
 */
export function passageOwner(
  doc: string,
  locked: readonly LockedRange[],
  start: number,
  end: number,
  chapterId: string,
): { recordId: string; localStart: number; localEnd: number } | null {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start || end > doc.length) return null;
  const at = (offset: number): { recordId: string; local: number } | null => {
    for (const range of locked) {
      if (offset < range.start || offset >= range.end) continue;
      const bounds = sceneBodyBounds(doc, range);
      if (!bounds || offset < bounds.start || offset >= bounds.end || !range.sceneId) return null;
      return { recordId: range.sceneId, local: offset - bounds.start };
    }
    return { recordId: chapterId, local: docOffsetToChapter(offset, locked) };
  };
  const left = at(start);
  const right = at(end - 1);
  if (!left || !right || left.recordId !== right.recordId) return null;
  if (left.recordId === chapterId) {
    return { recordId: chapterId, localStart: left.local, localEnd: docOffsetToChapter(end, locked) };
  }
  return { recordId: left.recordId, localStart: left.local, localEnd: right.local + 1 };
}
