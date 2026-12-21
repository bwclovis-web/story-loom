"use client";

import { defaultKeymap, history, historyKeymap, invertedEffects, redo, undo } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { searchKeymap } from "@codemirror/search";
import { Annotation, Compartment, EditorState, RangeSetBuilder, StateEffect, StateField } from "@codemirror/state";
import {
  Decoration,
  drawSelection,
  EditorView,
  keymap,
  placeholder as cmPlaceholder,
  WidgetType,
} from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from "react";
import type { SpellFlag } from "@/spelling/dictionary";
import type { CodexEntry } from "@/writing/codexSuggest";
import type { EditorSurface } from "../EditorSurface";
import { buildCodexIndex, codexHoverExtension, findCodexHitInLine, type CodexOpenHandler } from "./codexHover";
import { livePreviewExtension } from "./livePreview";
import { setSpellFlagsEffect, spellDecorationExtension } from "./spellDecorations";
import { manuscriptTheme } from "./theme";
import {
  chapterOffsetToDoc,
  chapterWithoutScenes,
  composeChapterWithScenes,
  docOffsetToChapter,
  sceneBodiesFromDoc,
  sceneBreakMarkers,
  type LockedRange,
  type NestedSceneInput,
} from "@/writing/nestedSceneTail";
import { WRITE } from "@/ui/labels";

export type EditorChrome = "live" | "raw";

/** A nested-scene lock that was dropped because it no longer belongs to the document. */
export interface UnresolvedNestedLock {
  sceneId?: string;
  sceneTitle?: string;
  /** Scene body at discard time — enough to rebuild from authoritative scene data. */
  body: string;
}

export interface MarkdownEditorProps {
  id?: string;
  className?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
  initialDoc: string;
  /**
   * Ranges in `initialDoc` that stay visible but are omitted from `value` and
   * `onChange`, so a chapter save does not store scene text.
   */
  lockedRanges?: readonly LockedRange[];
  editable?: boolean;
  language?: string;
  chrome?: EditorChrome;
  placeholder?: string;
  spellFlags?: readonly SpellFlag[];
  currentSpellFlag?: SpellFlag | null;
  codexEntries?: readonly CodexEntry[];
  /** Open a matched reference (hover tip button or Ctrl/Cmd-click on the name). */
  onCodexOpen?: CodexOpenHandler;
  onChange?: (doc: string) => void;
  onSelectionChange?: (selection: { start: number; end: number }) => void;
  onDomKeyDown?: (event: KeyboardEvent) => void;
  /** Fired when nested-scene locks are discarded or cleared by a rebuild. */
  onUnresolvedLocksChange?: (unresolved: readonly UnresolvedNestedLock[]) => void;
  /**
   * Linked scenes in book order. Their labels and scene-break markers open the
   * scene. Omitted from the saved chapter.
   */
  sceneLinks?: readonly (NestedSceneInput & { href: string })[];
}

/** Marks a full-document replace so spell marks rebuild instead of mapping across a length mismatch. */
export const replaceWholeDoc = Annotation.define<boolean>();

const setLockedRanges = StateEffect.define<readonly LockedRange[]>();

function identityOf(range: LockedRange): Pick<LockedRange, "sceneId" | "sceneTitle"> {
  return {
    ...(range.sceneId ? { sceneId: range.sceneId } : {}),
    ...(range.sceneTitle ? { sceneTitle: range.sceneTitle } : {}),
  };
}

/** Keep only ranges that belong to `docLength` (start document or absolute compose). */
export function sanitizeLockedRanges(ranges: readonly LockedRange[], docLength: number): LockedRange[] {
  return ranges.filter((range) => range.start >= 0 && range.end <= docLength && range.end > range.start);
}

export function sanitizeLockedRangesDetailed(
  ranges: readonly LockedRange[],
  docLength: number,
  docText?: string,
): { kept: LockedRange[]; discarded: UnresolvedNestedLock[] } {
  const kept: LockedRange[] = [];
  const discarded: UnresolvedNestedLock[] = [];
  for (const range of ranges) {
    if (range.start >= 0 && range.end <= docLength && range.end > range.start) {
      kept.push(range);
      continue;
    }
    discarded.push({
      ...identityOf(range),
      body: docText ? docText.slice(Math.max(0, range.start), Math.min(docText.length, range.end)) : "",
    });
  }
  return { kept, discarded };
}

/**
 * Map locked scene ranges through a transaction's start document.
 * Ranges that are not fully inside the start doc are dropped — never clamped onto
 * unrelated chapter text.
 */
export function mapLockedRangesThroughChange(
  ranges: readonly LockedRange[],
  changes: { length: number; mapPos: (pos: number, assoc?: number) => number },
  nextLength: number,
): LockedRange[] {
  return mapLockedRangesThroughChangeDetailed(ranges, changes, nextLength).kept;
}

export function mapLockedRangesThroughChangeDetailed(
  ranges: readonly LockedRange[],
  changes: { length: number; mapPos: (pos: number, assoc?: number) => number },
  nextLength: number,
  startDoc?: string,
): { kept: LockedRange[]; discarded: UnresolvedNestedLock[] } {
  const fromLen = changes.length;
  const kept: LockedRange[] = [];
  const discarded: UnresolvedNestedLock[] = [];
  for (const range of ranges) {
    if (range.start < 0 || range.end > fromLen || range.start >= range.end) {
      discarded.push({
        ...identityOf(range),
        body: startDoc ? startDoc.slice(Math.max(0, range.start), Math.min(startDoc.length, range.end)) : "",
      });
      continue;
    }
    const start = changes.mapPos(range.start, 1);
    const end = changes.mapPos(range.end, -1);
    if (end > start && start >= 0 && end <= nextLength) {
      kept.push({ start, end, ...identityOf(range) });
    } else {
      discarded.push({
        ...identityOf(range),
        body: startDoc ? startDoc.slice(range.start, range.end) : "",
      });
    }
  }
  return { kept, discarded };
}

/**
 * Re-attach nested-scene locks by finding their bodies in the document after a
 * mapping/sanitize miss. Avoids freezing chapter editing when offsets went stale
 * but the scene prose is still on screen.
 */
export function recoverNestedLocksInDoc(
  doc: string,
  unresolved: readonly UnresolvedNestedLock[],
  alreadyKept: readonly LockedRange[] = [],
): { ranges: LockedRange[]; unresolved: UnresolvedNestedLock[] } {
  const ranges: LockedRange[] = [...alreadyKept];
  const still: UnresolvedNestedLock[] = [];
  const overlaps = (start: number, end: number) => ranges.some((range) => start < range.end && end > range.start);

  for (const item of unresolved) {
    const raw = item.body;
    if (!raw) {
      still.push(item);
      continue;
    }
    const trimmed = raw.replace(/^\n+/, "").replace(/\s+$/, "");
    const candidates: string[] = [];
    if (raw) candidates.push(raw);
    if (trimmed && trimmed !== raw) {
      candidates.push(`\n\n${trimmed}\n`, `\n\n${trimmed}`, trimmed);
    }
    let placed = false;
    for (const candidate of candidates) {
      if (!candidate) continue;
      let from = 0;
      while (from <= doc.length) {
        const at = doc.indexOf(candidate, from);
        if (at < 0) break;
        const end = at + candidate.length;
        if (!overlaps(at, end)) {
          ranges.push({
            start: at,
            end,
            ...(item.sceneId ? { sceneId: item.sceneId } : {}),
            ...(item.sceneTitle ? { sceneTitle: item.sceneTitle } : {}),
          });
          placed = true;
          break;
        }
        from = at + 1;
      }
      if (placed) break;
    }
    if (!placed) still.push(item);
  }

  ranges.sort((a, b) => a.start - b.start || a.end - b.end);
  return { ranges, unresolved: still };
}

/** Chapter text for React/save when some locks may have been dropped. */
export function chapterTextWithLockFallback(
  doc: string,
  ranges: readonly LockedRange[],
  unresolved: readonly UnresolvedNestedLock[],
): string {
  let chapter = chapterWithoutScenes(doc, ranges);
  if (unresolved.length === 0) return chapter;
  for (const item of unresolved) {
    const raw = item.body;
    if (!raw) continue;
    const trimmed = raw.replace(/^\n+/, "").replace(/\s+$/, "");
    for (const candidate of [raw, `\n\n${trimmed}\n`, `\n\n${trimmed}`, trimmed]) {
      if (!candidate) continue;
      const at = chapter.indexOf(candidate);
      if (at < 0) continue;
      chapter = chapter.slice(0, at) + chapter.slice(at + candidate.length);
      break;
    }
  }
  return chapter;
}

type LockState = {
  ranges: readonly LockedRange[];
  unresolved: readonly UnresolvedNestedLock[];
};

const lockedRangesField = StateField.define<LockState>({
  create: () => ({ ranges: [], unresolved: [] }),
  update(value, tr) {
    for (const effect of tr.effects) {
      if (effect.is(setLockedRanges)) {
        // Absolute locks must belong to the document after this transaction.
        // Rebuild clears unresolved state — authoritative scene data is back.
        const { kept, discarded } = sanitizeLockedRangesDetailed(
          effect.value,
          tr.state.doc.length,
          tr.state.doc.toString(),
        );
        // Absolute setLockedRanges is authoritative: do not content-match recover
        // here (a truncated stale range could lock the whole short document).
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
    // Mapping miss: scene prose often remains in the doc — re-attach by body.
    return recoverNestedLocksInDoc(tr.state.doc.toString(), [...value.unresolved, ...discarded], kept);
  },
});

function rangesOf(state: EditorState): readonly LockedRange[] {
  return state.field(lockedRangesField, false)?.ranges ?? [];
}

function unresolvedOf(state: EditorState): readonly UnresolvedNestedLock[] {
  return state.field(lockedRangesField, false)?.unresolved ?? [];
}

function hitsLocked(from: number, to: number, ranges: readonly LockedRange[]): boolean {
  return ranges.some((range) => from < range.end && to > range.start);
}

const sceneMark = Decoration.mark({
  class: "cm-nested-scene",
  attributes: { title: "Scene. Edit it on its own page. It is not saved with the chapter." },
});

class NestedSceneLabelWidget extends WidgetType {
  constructor(
    readonly title: string,
    readonly href: string | null,
  ) {
    super();
  }
  eq(other: NestedSceneLabelWidget) {
    return this.title === other.title && this.href === other.href;
  }
  toDOM() {
    const label = WRITE.nestedSceneLabel(this.title);
    const el = this.href ? document.createElement("a") : document.createElement("span");
    el.className = "cm-nested-scene-label";
    el.textContent = label;
    el.title = this.href ? WRITE.nestedSceneOpenHint : WRITE.nestedSceneLabelHint;
    el.setAttribute("contenteditable", "false");
    if (el instanceof HTMLAnchorElement && this.href) {
      el.href = this.href;
      el.draggable = false;
    }
    return el;
  }
  ignoreEvent() {
    return true;
  }
}

type SceneLink = NestedSceneInput & { href: string };

const setSceneLinks = StateEffect.define<readonly SceneLink[]>();

const sceneLinksField = StateField.define<readonly SceneLink[]>({
  create: () => [],
  update(value, tr) {
    for (const effect of tr.effects) if (effect.is(setSceneLinks)) return effect.value;
    return value;
  },
});

function sceneDecorations(doc: string, ranges: readonly LockedRange[], links: readonly SceneLink[]) {
  const builder = new RangeSetBuilder<Decoration>();
  const hrefById = new Map(links.map((link) => [link.id, link.href]));
  const ordered = [...ranges].sort((a, b) => a.start - b.start || a.end - b.end);
  for (const range of ordered) {
    if (range.end <= range.start) continue;
    const href = range.sceneId ? (hrefById.get(range.sceneId) ?? null) : null;
    builder.add(
      range.start,
      range.start,
      Decoration.widget({
        widget: new NestedSceneLabelWidget(range.sceneTitle ?? "", href),
        side: -1,
        block: false,
      }),
    );
    builder.add(range.start, range.end, sceneMark);
  }
  if (ordered.length === 0) {
    for (const marker of sceneBreakMarkers(doc, links)) {
      const href = hrefById.get(marker.sceneId);
      if (!href) continue;
      builder.add(
        marker.at,
        marker.at,
        Decoration.widget({
          widget: new NestedSceneLabelWidget(marker.title, href),
          side: 1,
          block: false,
        }),
      );
    }
  }
  return builder.finish();
}

const nestedSceneMarks = StateField.define({
  create(state) {
    return sceneDecorations(
      state.doc.toString(),
      state.field(lockedRangesField, false)?.ranges ?? [],
      state.field(sceneLinksField, false) ?? [],
    );
  },
  update(_value, tr) {
    return sceneDecorations(
      tr.state.doc.toString(),
      tr.state.field(lockedRangesField, false)?.ranges ?? [],
      tr.state.field(sceneLinksField, false) ?? [],
    );
  },
  provide: (field) => EditorView.decorations.from(field),
});

function flagsInDoc(flags: readonly SpellFlag[], current: SpellFlag | null, ranges: readonly LockedRange[]) {
  const map = (flag: SpellFlag): SpellFlag => ({
    ...flag,
    start: chapterOffsetToDoc(flag.start, ranges),
    end: chapterOffsetToDoc(flag.end, ranges),
  });
  return { flags: flags.map(map), current: current ? map(current) : null };
}

const mdHighlight = HighlightStyle.define([
  { tag: tags.heading, fontWeight: "600" },
  { tag: tags.strong, fontWeight: "700" },
  { tag: tags.emphasis, fontStyle: "italic" },
  { tag: tags.strikethrough, textDecoration: "line-through" },
  { tag: tags.link, color: "var(--color-accent)" },
  { tag: tags.url, color: "var(--color-text-muted)" },
  { tag: tags.quote, color: "var(--color-text-muted)", fontStyle: "italic" },
  { tag: tags.monospace, fontFamily: "var(--font-mono, ui-monospace, monospace)" },
]);

function createSurface(view: EditorView, host: HTMLElement): EditorSurface {
  return {
    get value() {
      return chapterTextWithLockFallback(
        view.state.doc.toString(),
        rangesOf(view.state),
        unresolvedOf(view.state),
      );
    },
    set value(next: string) {
      const current = view.state.doc.toString();
      const ranges = rangesOf(view.state);
      const composed = composeChapterWithScenes(
        next,
        sceneBodiesFromDoc(current, ranges).map((body) => ({ body })),
      );
      if (composed.doc === current) return;
      view.dispatch({
        changes: { from: 0, to: current.length, insert: composed.doc },
        effects: setLockedRanges.of(composed.locked),
        annotations: replaceWholeDoc.of(true),
        userEvent: "input",
      });
    },
    get selectionStart() {
      return docOffsetToChapter(view.state.selection.main.from, rangesOf(view.state));
    },
    get selectionEnd() {
      return docOffsetToChapter(view.state.selection.main.to, rangesOf(view.state));
    },
    setSelectionRange(start, end) {
      const ranges = rangesOf(view.state);
      const len = view.state.doc.length;
      const from = Math.max(0, Math.min(chapterOffsetToDoc(start, ranges), len));
      const to = Math.max(0, Math.min(chapterOffsetToDoc(end, ranges), len));
      view.dispatch({ selection: { anchor: from, head: to }, scrollIntoView: true });
    },
    focus(options) {
      // Always preventScroll: cm-content is as tall as the doc, and a plain
      // focus() scrolls the outer write column to the chapter start.
      view.contentDOM.focus({ preventScroll: options?.preventScroll !== false });
    },
    blur() {
      view.contentDOM.blur();
    },
    get scrollTop() {
      return view.scrollDOM.scrollTop;
    },
    set scrollTop(value: number) {
      view.scrollDOM.scrollTop = value;
    },
    get clientHeight() {
      return view.scrollDOM.clientHeight;
    },
    get clientWidth() {
      return view.scrollDOM.clientWidth;
    },
    applyEdit(edit) {
      const current = view.state.doc.toString();
      const ranges = rangesOf(view.state);
      const chapter = chapterWithoutScenes(current, ranges);
      const start = Math.max(0, Math.min(edit.start, chapter.length));
      const end = Math.max(start, Math.min(edit.end, chapter.length));
      const next = chapter.slice(0, start) + edit.text + chapter.slice(end);
      const composed = composeChapterWithScenes(
        next,
        sceneBodiesFromDoc(current, ranges).map((body) => ({ body })),
      );
      view.focus();
      view.dispatch({
        changes: { from: 0, to: current.length, insert: composed.doc },
        effects: setLockedRanges.of(composed.locked),
        annotations: replaceWholeDoc.of(true),
        selection: { anchor: chapterOffsetToDoc(start + edit.text.length, composed.locked) },
        userEvent: "input.type",
      });
      return "native";
    },
    undo() {
      return undo(view);
    },
    redo() {
      return redo(view);
    },
    containsElement(el) {
      return el instanceof Node && host.contains(el);
    },
    setComposedChapter(chapter, scenes) {
      const composed = composeChapterWithScenes(chapter, scenes);
      const current = view.state.doc.toString();
      if (composed.doc === current) {
        view.dispatch({ effects: setLockedRanges.of(composed.locked) });
        return;
      }
      view.dispatch({
        changes: { from: 0, to: current.length, insert: composed.doc },
        effects: setLockedRanges.of(composed.locked),
        annotations: replaceWholeDoc.of(true),
        userEvent: "input",
      });
    },
    getUnresolvedNestedLocks() {
      return unresolvedOf(view.state);
    },
  };
}

export const MarkdownEditor = forwardRef<EditorSurface, MarkdownEditorProps>(function MarkdownEditor(
  {
    id,
    className,
    "aria-label": ariaLabel,
    "aria-describedby": ariaDescribedBy,
    initialDoc,
    lockedRanges = [],
    editable = true,
    language = "en",
    chrome = "live",
    placeholder,
    spellFlags = [],
    currentSpellFlag = null,
    codexEntries = [],
    onCodexOpen,
    onChange,
    onSelectionChange,
    onDomKeyDown,
    onUnresolvedLocksChange,
    sceneLinks = [],
  },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const surfaceRef = useRef<EditorSurface | null>(null);
  const chromeCompartment = useRef(new Compartment());
  const editableCompartment = useRef(new Compartment());
  const attrsCompartment = useRef(new Compartment());
  const codexCompartment = useRef(new Compartment());
  const onChangeRef = useRef(onChange);
  const onSelectionRef = useRef(onSelectionChange);
  const onKeyDownRef = useRef(onDomKeyDown);
  const onCodexOpenRef = useRef(onCodexOpen);
  const onUnresolvedRef = useRef(onUnresolvedLocksChange);
  const codexEntriesRef = useRef(codexEntries);
  const sceneLinksRef = useRef(sceneLinks);
  onChangeRef.current = onChange;
  onSelectionRef.current = onSelectionChange;
  onKeyDownRef.current = onDomKeyDown;
  onCodexOpenRef.current = onCodexOpen;
  onUnresolvedRef.current = onUnresolvedLocksChange;
  codexEntriesRef.current = codexEntries;
  sceneLinksRef.current = sceneLinks;

  useImperativeHandle(ref, () => {
    const live = () => surfaceRef.current;
    return {
      get value() {
        return live()?.value ?? "";
      },
      set value(next: string) {
        const surface = live();
        if (surface) surface.value = next;
      },
      get selectionStart() {
        return live()?.selectionStart ?? 0;
      },
      get selectionEnd() {
        return live()?.selectionEnd ?? 0;
      },
      setSelectionRange(start, end, direction) {
        live()?.setSelectionRange(start, end, direction);
      },
      focus(options) {
        live()?.focus(options);
      },
      blur() {
        live()?.blur?.();
      },
      get scrollTop() {
        return live()?.scrollTop ?? 0;
      },
      set scrollTop(value: number) {
        const surface = live();
        if (surface) surface.scrollTop = value;
      },
      get clientHeight() {
        return live()?.clientHeight ?? 0;
      },
      get clientWidth() {
        return live()?.clientWidth ?? 0;
      },
      applyEdit(edit) {
        return live()?.applyEdit?.(edit) ?? "direct";
      },
      undo() {
        return live()?.undo?.() ?? false;
      },
      redo() {
        return live()?.redo?.() ?? false;
      },
      containsElement(el) {
        return live()?.containsElement?.(el) ?? false;
      },
      setComposedChapter(chapter, scenes) {
        live()?.setComposedChapter?.(chapter, scenes);
      },
      getUnresolvedNestedLocks() {
        return live()?.getUnresolvedNestedLocks?.() ?? [];
      },
    };
  }, []);

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let selectionRaf = 0;

    const state = EditorState.create({
      doc: initialDoc,
      extensions: [
        lockedRangesField.init(() => ({
          ranges: sanitizeLockedRanges(lockedRanges, initialDoc.length),
          unresolved: [],
        })),
        sceneLinksField,
        nestedSceneMarks,
        EditorView.baseTheme({
          ".cm-nested-scene": {
            backgroundColor: "color-mix(in srgb, var(--color-accent) 16%, transparent)",
            borderRadius: "2px",
          },
          ".cm-nested-scene-label": {
            display: "inline-block",
            margin: "0.35em 0.35em 0.15em 0",
            padding: "0.1em 0.45em",
            borderRadius: "3px",
            fontSize: "0.75em",
            fontWeight: "600",
            letterSpacing: "0.02em",
            color: "var(--color-text-muted)",
            backgroundColor: "color-mix(in srgb, var(--color-accent) 22%, transparent)",
            border: "1px solid color-mix(in srgb, var(--color-accent) 35%, transparent)",
            userSelect: "none",
          },
          "a.cm-nested-scene-label": {
            color: "var(--color-accent)",
            textDecoration: "underline",
            cursor: "pointer",
          },
        }),
        history(),
        // Undo/redo of nest recomposes must restore prior locks, not remap leftovers.
        invertedEffects.of((tr) => {
          const found: ReturnType<typeof setLockedRanges.of>[] = [];
          for (const effect of tr.effects) {
            if (effect.is(setLockedRanges)) {
              found.push(setLockedRanges.of(tr.startState.field(lockedRangesField).ranges));
            }
          }
          return found;
        }),
        markdown(),
        drawSelection(),
        syntaxHighlighting(mdHighlight),
        manuscriptTheme,
        spellDecorationExtension(),
        EditorState.changeFilter.of((tr) => {
          if (!tr.docChanged || tr.annotation(replaceWholeDoc)) return true;
          const ranges = rangesOf(tr.startState);
          // Block edits that touch locked scene bodies. Unresolved locks must not
          // freeze chapter prose — save stays blocked in WriteEditor until rebuild.
          if (ranges.length === 0) return true;
          let allowed = true;
          tr.changes.iterChanges((from, to) => {
            if (hitsLocked(from, to, ranges)) allowed = false;
          });
          return allowed;
        }),
        chromeCompartment.current.of(livePreviewExtension(chrome === "live")),
        codexCompartment.current.of(
          codexHoverExtension(codexEntries, {
            onOpen: (entry) => onCodexOpenRef.current?.(entry),
          }),
        ),
        editableCompartment.current.of(EditorView.editable.of(editable)),
        attrsCompartment.current.of(
          EditorView.contentAttributes.of({
            id: id ?? "",
            role: "textbox",
            "aria-multiline": "true",
            "aria-label": ariaLabel ?? "",
            "aria-describedby": ariaDescribedBy ?? "",
            lang: language,
            spellcheck: "false",
          }),
        ),
        keymap.of([...historyKeymap, ...defaultKeymap, ...searchKeymap]),
        EditorView.lineWrapping,
        placeholder ? cmPlaceholder(placeholder) : [],
        EditorView.updateListener.of((update) => {
          const ranges = rangesOf(update.state);
          const unresolved = unresolvedOf(update.state);
          if (update.docChanged) {
            // Active locks strip scene ranges; unresolved bodies are stripped by
            // content so a dropped lock cannot fold scene prose into chapter saves.
            onChangeRef.current?.(
              chapterTextWithLockFallback(update.state.doc.toString(), ranges, unresolved),
            );
          }
          const prevUnresolved = unresolvedOf(update.startState);
          if (
            unresolved !== prevUnresolved &&
            (unresolved.length !== prevUnresolved.length ||
              unresolved.some((u, i) => u.sceneId !== prevUnresolved[i]?.sceneId || u.body !== prevUnresolved[i]?.body))
          ) {
            onUnresolvedRef.current?.(unresolved);
          }
          if (update.selectionSet || update.docChanged) {
            const sel = update.state.selection.main;
            const next = {
              start: docOffsetToChapter(sel.from, ranges),
              end: docOffsetToChapter(sel.to, ranges),
            };
            // Coalesce selection chatter while dragging so React work stays off the hot path.
            if (selectionRaf) cancelAnimationFrame(selectionRaf);
            selectionRaf = requestAnimationFrame(() => {
              selectionRaf = 0;
              onSelectionRef.current?.(next);
            });
          }
        }),
        EditorView.domEventHandlers({
          keydown(event) {
            onKeyDownRef.current?.(event);
            return false;
          },
          click(event, view) {
            if (!(event.metaKey || event.ctrlKey) || !onCodexOpenRef.current) return false;
            const pos = view.posAtCoords({ x: event.clientX, y: event.clientY });
            if (pos == null) return false;
            const entries = codexEntriesRef.current;
            if (!entries.length) return false;
            const line = view.state.doc.lineAt(pos);
            const hit = findCodexHitInLine(line.text, pos - line.from, buildCodexIndex(entries));
            if (!hit) return false;
            event.preventDefault();
            onCodexOpenRef.current(hit.entry);
            return true;
          },
        }),
      ],
    });

    const view = new EditorView({ state, parent: host });
    viewRef.current = view;
    surfaceRef.current = createSurface(view, host);
    view.dispatch({
      effects: [
        setSpellFlagsEffect.of(flagsInDoc(spellFlags, currentSpellFlag, lockedRanges)),
        setSceneLinks.of(sceneLinksRef.current),
      ],
    });

    return () => {
      if (selectionRaf) cancelAnimationFrame(selectionRaf);
      view.destroy();
      viewRef.current = null;
      surfaceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount once; updates via compartments
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: chromeCompartment.current.reconfigure(livePreviewExtension(chrome === "live")),
    });
  }, [chrome]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.field(sceneLinksField, false) ?? [];
    if (current === sceneLinks) return;
    view.dispatch({ effects: setSceneLinks.of(sceneLinks) });
  }, [sceneLinks]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: editableCompartment.current.reconfigure(EditorView.editable.of(editable)),
    });
  }, [editable]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: attrsCompartment.current.reconfigure(
        EditorView.contentAttributes.of({
          id: id ?? "",
          role: "textbox",
          "aria-multiline": "true",
          "aria-label": ariaLabel ?? "",
          "aria-describedby": ariaDescribedBy ?? "",
          lang: language,
          spellcheck: "false",
        }),
      ),
    });
  }, [id, ariaLabel, ariaDescribedBy, language]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: setSpellFlagsEffect.of(flagsInDoc(spellFlags, currentSpellFlag, rangesOf(view.state))),
    });
  }, [spellFlags, currentSpellFlag]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: codexCompartment.current.reconfigure(
        codexHoverExtension(codexEntries, {
          onOpen: (entry) => onCodexOpenRef.current?.(entry),
        }),
      ),
    });
  }, [codexEntries]);

  return (
    <div
      ref={hostRef}
      className={`markdown-editor manuscript-text ${className ?? ""}`.trim()}
      data-chrome={chrome}
    />
  );
});
