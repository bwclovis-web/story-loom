"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { IssueList } from "@/components/IssueList";
import type { DraftOption } from "@/components/drafts/DraftControls";
import { ContextRail, ContextRailToggle, useContextRail } from "@/components/shell/ContextRail";
import { CloseIcon } from "@/components/shell/icons";
import { BoardOverflowMenu } from "@/components/ui/BoardOverflowMenu";
import { Button, ButtonLink } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { CanvasToolbar, CanvasToolbarGroup } from "@/components/ui/CanvasToolbar";
import { IconButton } from "@/components/ui/IconButton";
import { SegmentedControl, SegmentedOption } from "@/components/ui/SegmentedControl";
import { WRITE_DRAFT_COOKIE, writePreference } from "@/components/shell/preferences";
import type { Issue } from "@/domain/issues";
import type { RewriteSourceView } from "@/server/services/draftService";
import {
  WEAVE_DECISIONS,
  WEAVE_DECISION_LABELS,
  WEAVE_LAYOUT_LABELS,
  type WeaveLayoutMode,
} from "@/domain/weave";
import type {
  WeaveBeatView,
  WeaveGridView,
  WeaveSetupPayoffView,
  WeaveThreadView,
} from "@/server/services/weaveService";
import { previewRewriteSourceAction } from "@/app/projects/[projectId]/drafts/actions";
import { WeaveBeatBadges } from "@/components/weave/WeaveBeatBadges";
import { DRAFT, SCENE_META, SHELL, WEAVE, WRITE } from "@/ui/labels";
import { MANUSCRIPT_SCENE_STATUSES } from "@/writing/manuscriptStructure";
import { type WeaveLinkFilter } from "@/weave/beatLinkFilter";
import {
  beatMatchesBoardFilters,
  beatSignals,
  type WeaveBoardExtraFilter,
} from "@/weave/beatCardSignals";
import { CreateSceneFromBeat } from "./CreateSceneFromBeat";
import { PlanChaptersFlow } from "./PlanChaptersFlow";
import { WeaveWorldRefPicker } from "./WeaveWorldRefPicker";
import {
  addWeaveBeatAction,
  addWeaveBeatWorldRefAction,
  addWeaveSetupPayoffAction,
  deleteWeaveGridAction,
  listManuscriptRewriteSourcesAction,
  moveWeaveBeatAction,
  removeWeaveBeatAction,
  removeWeaveBeatWorldRefAction,
  removeWeaveSetupPayoffAction,
  renameWeaveGridAction,
  saveWeaveGridAsTemplateAction,
  setWeaveLayoutModeAction,
  setWeavePreferredSurfaceAction,
  updateWeaveBeatAction,
} from "./actions";
import {
  DEFAULT_BOARD_ZOOM,
  DEFAULT_PLOT_ORIENTATION,
  boardZoomPercent,
  canZoomBoardIn,
  canZoomBoardOut,
  isDefaultBoardZoom,
  parsePlotOrientation,
  resetBoardZoom,
  scalePointerDelta,
  zoomBoardIn,
  zoomBoardOut,
  type PlotOrientation,
} from "@/weave/boardView";
import { WeavePlotGrid, type PlotDensity, type PlotGridChapter } from "./WeavePlotGrid";

export interface SeriesBookOption {
  id: string;
  title: string;
  bookName: string | null;
}

type DirtyBeatDraft = { title: string; body: string };

function dirtyStorageKey(gridId: string) {
  return `storyloom-weave-dirty:${gridId}`;
}

function readDirtyDrafts(gridId: string): Record<string, DirtyBeatDraft> {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(dirtyStorageKey(gridId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, DirtyBeatDraft>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeDirtyDrafts(gridId: string, drafts: Record<string, DirtyBeatDraft>) {
  if (typeof window === "undefined") return;
  try {
    if (Object.keys(drafts).length === 0) sessionStorage.removeItem(dirtyStorageKey(gridId));
    else sessionStorage.setItem(dirtyStorageKey(gridId), JSON.stringify(drafts));
  } catch {
    /* ignore quota */
  }
}

export interface ManuscriptChoice {
  id: string;
  title: string;
  typeLabel: string;
}

export interface SeriesBeatChoice {
  id: string;
  title: string;
  gridId: string;
  gridTitle: string;
  projectId: string;
  projectTitle: string;
  bookName: string | null;
}

function mergeBeatsPreservingDirty(
  prev: WeaveBeatView[],
  next: WeaveBeatView[],
  dirtyIds: ReadonlySet<string>,
): WeaveBeatView[] {
  const prevById = new Map(prev.map((b) => [b.id, b]));
  return next.map((b) => {
    const local = prevById.get(b.id);
    if (!local || !dirtyIds.has(b.id)) return b;
    return {
      ...b,
      title: local.title,
      body: local.body,
      x: local.x,
      y: local.y,
      width: local.width,
      height: local.height,
    };
  });
}

function beatCenter(beat: WeaveBeatView) {
  return { x: beat.x + beat.width / 2, y: beat.y + beat.height / 2 };
}

export function WeaveCanvas({
  projectId,
  grid: initial,
  projectTitle,
  bookName,
  seriesBooks = [],
  drafts = [],
  activeDraftId = null,
  planLabel,
  manuscriptChoices,
  manuscriptChapters,
  otherDraftRowByRecordId = {},
  seriesBeats,
  continuityByRecord = {},
  hideLayoutToggle = false,
  showChapterEmptyState = false,
  initialBeatId = null,
}: {
  projectId: string;
  grid: WeaveGridView;
  projectTitle?: string;
  bookName?: string | null;
  seriesBooks?: SeriesBookOption[];
  drafts?: DraftOption[];
  activeDraftId?: string | null;
  planLabel?: string;
  manuscriptChoices: ManuscriptChoice[];
  manuscriptChapters: PlotGridChapter[];
  /** manuscript record id → visible row id, when the beat is linked on the rewrite pair. */
  otherDraftRowByRecordId?: Record<string, string>;
  seriesBeats: SeriesBeatChoice[];
  continuityByRecord?: Record<string, number>;
  /** Surface toggle lives above the canvas — hide the legacy Grid/Freeform switch. */
  hideLayoutToggle?: boolean;
  /** Chapter grid with no manuscript rows yet. */
  showChapterEmptyState?: boolean;
  initialBeatId?: string | null;
}) {
  const continuityMap = useMemo(() => new Map(Object.entries(continuityByRecord)), [continuityByRecord]);
  const siblingSeriesBeats = useMemo(
    () => seriesBeats.filter((beat) => beat.projectId !== projectId),
    [seriesBeats, projectId],
  );
  const router = useRouter();
  const idPrefix = useId();
  const railId = `${idPrefix}-weave-rail`;
  const titleId = `${railId}-title`;
  const rail = useContextRail();
  const [grid, setGrid] = useState(initial);
  const [beats, setBeats] = useState(() => {
    const stored = readDirtyDrafts(initial.id);
    return initial.beats.map((b) => {
      const d = stored[b.id];
      return d ? { ...b, title: d.title, body: d.body } : b;
    });
  });
  const [threads, setThreads] = useState<WeaveThreadView[]>(initial.threads);
  const [layoutMode, setLayoutMode] = useState<WeaveLayoutMode>(initial.layoutMode);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialBeatId && initial.beats.some((beat) => beat.id === initialBeatId) ? initialBeatId : null,
  );
  const [decisionFilter, setDecisionFilter] = useState<string>("all");
  const [linkKind, setLinkKind] = useState<WeaveLinkFilter["kind"]>("all");
  const [linkPov, setLinkPov] = useState("");
  const [sceneStatusFilter, setSceneStatusFilter] = useState<WeaveBoardExtraFilter["sceneStatus"]>("all");
  const [continuityFilter, setContinuityFilter] = useState<WeaveBoardExtraFilter["continuity"]>("all");
  const [showSeriesPanel, setShowSeriesPanel] = useState(false);
  const [density, setDensity] = useState<PlotDensity>("compact");
  const [orientation, setOrientation] = useState<PlotOrientation>(DEFAULT_PLOT_ORIENTATION);
  const [zoom, setZoom] = useState(DEFAULT_BOARD_ZOOM);
  const [hiddenThreadIds, setHiddenThreadIds] = useState<string[]>([]);
  const [mobileThreadId, setMobileThreadId] = useState<string | null>(null);
  const [narrow, setNarrow] = useState(false);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [pending, startTransition] = useTransition();
  const [planChaptersOpen, setPlanChaptersOpen] = useState(false);
  const [title, setTitle] = useState(initial.title);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [templateTitle, setTemplateTitle] = useState("");
  const [setupFrom, setSetupFrom] = useState("");
  const [setupTo, setSetupTo] = useState("");
  const [rewriteSources, setRewriteSources] = useState<RewriteSourceView[]>([]);
  const [compareSourceId, setCompareSourceId] = useState("");
  const [comparePreview, setComparePreview] = useState<{
    title: string;
    body: string;
    revisionNumber: number;
  } | null>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const dirtyIdsRef = useRef(new Set(Object.keys(readDirtyDrafts(initial.id))));
  const dragRef = useRef<{
    beatId: string;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  useEffect(() => {
    setGrid(initial);
    setTitle(initial.title);
    setLayoutMode(initial.layoutMode);
    setThreads(initial.threads);
    setBeats((prev) => mergeBeatsPreservingDirty(prev, initial.beats, dirtyIdsRef.current));
  }, [initial]);

  const persistDirty = useCallback(
    (list: WeaveBeatView[]) => {
      const next: Record<string, DirtyBeatDraft> = {};
      for (const id of dirtyIdsRef.current) {
        const beat = list.find((b) => b.id === id);
        if (beat) next[id] = { title: beat.title, body: beat.body };
      }
      writeDirtyDrafts(initial.id, next);
    },
    [initial.id],
  );

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 759px)");
    const sync = () => {
      setNarrow(mq.matches);
      if (!mq.matches) setMobileThreadId(null);
      else if (threads[0]) setMobileThreadId((id) => id ?? threads[0]!.id);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [threads]);

  const selected = beats.find((b) => b.id === selectedId) ?? null;

  const linkFilter: WeaveLinkFilter = linkKind === "pov" ? { kind: "pov", pov: linkPov } : { kind: linkKind };
  const extraFilter: WeaveBoardExtraFilter = {
    sceneStatus: sceneStatusFilter,
    continuity: continuityFilter,
  };
  const povChoices = useMemo(() => {
    const names = new Set<string>();
    for (const beat of beats) {
      const pov = beat.manuscriptPov.trim();
      if (pov) names.add(pov);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [beats]);
  const visibleBeats = useMemo(() => {
    return beats.filter((beat) =>
      beatMatchesBoardFilters(beat, {
        decisionFilter,
        linkFilter,
        extra: extraFilter,
        signals: beatSignals(beat, grid.setupPayoffs, continuityMap),
      }),
    );
  }, [beats, decisionFilter, linkKind, linkPov, sceneStatusFilter, continuityFilter, grid.setupPayoffs, continuityMap]);

  const canvasSize = useMemo(() => {
    let width = 960;
    let height = 720;
    for (const beat of beats) {
      width = Math.max(width, beat.x + beat.width + 96);
      height = Math.max(height, beat.y + beat.height + 96);
    }
    return { width, height };
  }, [beats]);

  const sceneChapters = useMemo(
    () =>
      manuscriptChapters
        .filter((chapter) => chapter.id !== "__unplaced_scenes__")
        .map((chapter) => ({ id: chapter.id, title: chapter.title })),
    [manuscriptChapters],
  );

  const visibleIds = useMemo(() => new Set(visibleBeats.map((b) => b.id)), [visibleBeats]);

  const localLinks = useMemo(
    () => grid.setupPayoffs.filter((l) => beats.some((b) => b.id === l.fromBeatId) && beats.some((b) => b.id === l.toBeatId)),
    [grid.setupPayoffs, beats],
  );

  const relatedLinks = useMemo(() => {
    if (!selected) return [] as WeaveSetupPayoffView[];
    return grid.setupPayoffs.filter((l) => l.fromBeatId === selected.id || l.toBeatId === selected.id);
  }, [grid.setupPayoffs, selected]);

  const markDirty = (beatId: string) => {
    dirtyIdsRef.current.add(beatId);
  };
  const clearDirty = (beatId: string) => {
    dirtyIdsRef.current.delete(beatId);
  };

  useEffect(() => {
    persistDirty(beats);
  }, [beats, persistDirty]);

  useEffect(() => {
    if (!selected?.manuscriptRecordId || selected.manuscriptUnavailable) {
      setRewriteSources([]);
      setCompareSourceId("");
      setComparePreview(null);
      return;
    }
    const manuscriptRecordId = selected.manuscriptRecordId;
    let cancelled = false;
    void (async () => {
      const result = await listManuscriptRewriteSourcesAction(projectId, manuscriptRecordId);
      if (cancelled) return;
      if (!result.ok) {
        setRewriteSources([]);
        return;
      }
      setRewriteSources(result.sources);
      setCompareSourceId(result.sources[0]?.toRecordId ?? "");
      setComparePreview(null);
    })();
    return () => {
      cancelled = true;
    };
  }, [projectId, selected?.id, selected?.manuscriptRecordId, selected?.manuscriptUnavailable]);

  const selectBeat = useCallback(
    (beat: WeaveBeatView) => {
      setSelectedId(beat.id);
      if (!rail.visible) rail.toggle();
    },
    [rail],
  );

  const fitRect = useCallback((targets: WeaveBeatView[]) => {
    const el = surfaceRef.current;
    if (!el || !targets.length) return;
    const pad = 48;
    const minX = Math.min(...targets.map((b) => b.x));
    const minY = Math.min(...targets.map((b) => b.y));
    const maxX = Math.max(...targets.map((b) => b.x + b.width));
    const maxY = Math.max(...targets.map((b) => b.y + b.height));
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    el.scrollTo({
      left: Math.max(0, midX * zoom - el.clientWidth / 2),
      top: Math.max(0, midY * zoom - el.clientHeight / 2 + pad / 2),
      behavior: "smooth",
    });
  }, [zoom]);

  const onPointerDown = (e: ReactPointerEvent, beat: WeaveBeatView) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      beatId: beat.id,
      startX: e.clientX,
      startY: e.clientY,
      originX: beat.x,
      originY: beat.y,
    };
    selectBeat(beat);
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    const drag = dragRef.current;
    if (!drag || drag.beatId !== e.currentTarget.getAttribute("data-beat-id")) return;
    const x = Math.max(0, Math.round(drag.originX + scalePointerDelta(e.clientX - drag.startX, zoom)));
    const y = Math.max(0, Math.round(drag.originY + scalePointerDelta(e.clientY - drag.startY, zoom)));
    markDirty(drag.beatId);
    setBeats((list) => list.map((b) => (b.id === drag.beatId ? { ...b, x, y } : b)));
  };

  const onPointerUp = () => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    const beat = beats.find((b) => b.id === drag.beatId);
    if (!beat) return;
    if (beat.x === drag.originX && beat.y === drag.originY) return;
    startTransition(async () => {
      const result = await moveWeaveBeatAction(projectId, grid.id, beat.id, { x: beat.x, y: beat.y });
      if (!result.ok) {
        setIssues(result.issues);
        setBeats(initial.beats);
        dirtyIdsRef.current.clear();
        return;
      }
      clearDirty(beat.id);
      setBeats((list) => list.map((b) => (b.id === result.beat.id ? result.beat : b)));
      router.refresh();
    });
  };

  const dropPoint = () => {
    const el = surfaceRef.current;
    if (!el) return { x: 40, y: 40 };
    return { x: Math.round(el.scrollLeft / zoom + 48), y: Math.round(el.scrollTop / zoom + 48) };
  };

  const onSurfaceKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      setSelectedId(null);
      return;
    }
    if (e.key === "Home") {
      e.preventDefault();
      fitRect(visibleBeats);
      return;
    }
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    if (!visibleBeats.length) return;
    e.preventDefault();
    const ordered = [...visibleBeats].sort((a, b) => a.y - b.y || a.x - b.x);
    const idx = selectedId ? ordered.findIndex((b) => b.id === selectedId) : -1;
    let nextIdx = idx;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") nextIdx = idx < 0 ? 0 : Math.min(ordered.length - 1, idx + 1);
    else nextIdx = idx <= 0 ? ordered.length - 1 : idx - 1;
    const next = ordered[nextIdx];
    if (next) {
      selectBeat(next);
      fitRect([next]);
    }
  };

  const decisionClass = (decision: string) =>
    decision ? ` board-card-decision-${decision}` : "";

  const setLayout = (next: WeaveLayoutMode) => {
    setLayoutMode(next);
    startTransition(async () => {
      const result = await setWeaveLayoutModeAction(projectId, grid.id, next);
      if (!result.ok) {
        setIssues(result.issues);
        setLayoutMode(initial.layoutMode);
        return;
      }
      setIssues([]);
      router.refresh();
    });
  };

  const addBeat = () => {
    if (layoutMode === "plot_grid" && threads[0]) {
      const firstRow = manuscriptChapters[0]?.rows[0];
      const visibleThread =
        threads.find((t) => !hiddenThreadIds.includes(t.id)) ?? threads[0];
      startTransition(async () => {
        const result = await addWeaveBeatAction(projectId, grid.id, {
          title: "Beat",
          x: 40,
          y: 40,
          threadId: visibleThread.id,
          manuscriptRecordId: firstRow?.id ?? null,
          cellOrder: 0,
        });
        if (!result.ok) {
          setIssues(result.issues);
          return;
        }
        setBeats((list) => [...list, result.beat]);
        selectBeat(result.beat);
        router.refresh();
      });
      return;
    }
    const { x, y } = dropPoint();
    startTransition(async () => {
      const result = await addWeaveBeatAction(projectId, grid.id, {
        title: "Beat",
        x,
        y,
      });
      if (!result.ok) {
        setIssues(result.issues);
        return;
      }
      setBeats((list) => [...list, result.beat]);
      selectBeat(result.beat);
      router.refresh();
    });
  };

  const isPlotGrid = layoutMode === "plot_grid";
  const visibleThreadCount = threads.filter((t) => !hiddenThreadIds.includes(t.id)).length;
  const hasManuscriptRows = manuscriptChapters.some((chapter) => chapter.id !== "__unplaced_scenes__");
  const chapterGridEmpty = showChapterEmptyState && isPlotGrid && !hasManuscriptRows;

  return (
    <div className={`write-layout reference-write-layout board-layout${isPlotGrid ? " plot-grid-layout" : ""}`}>
      <div className="write-main board-main">
        {isPlotGrid ? (
          <div className="plot-grid-selectors" role="group" aria-label={WEAVE.selectorsAria}>
            {projectTitle ? (
              <span className="plot-grid-selector plot-grid-selector-static">
                <span className="plot-grid-selector-icon" aria-hidden="true">
                  ▦
                </span>
                {projectTitle}
              </span>
            ) : null}
            {seriesBooks.length > 1 ? (
              <label className="plot-grid-selector plot-grid-selector-control">
                <span className="sr-only">{WEAVE.bookSelector}</span>
                <select
                  value={projectId}
                  aria-label={WEAVE.bookSelector}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    if (nextId && nextId !== projectId) {
                      router.push(`/projects/${encodeURIComponent(nextId)}/plan/weave`);
                    }
                  }}
                >
                  {seriesBooks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bookName || b.title}
                    </option>
                  ))}
                </select>
              </label>
            ) : bookName ? (
              <span className="plot-grid-selector plot-grid-selector-static">{bookName}</span>
            ) : null}
            {drafts.length > 0 ? (
              <label className="plot-grid-selector plot-grid-selector-control">
                <span className="sr-only">{WEAVE.planSelector}</span>
                <select
                  value={activeDraftId ?? ""}
                  aria-label={WEAVE.planSelector}
                  onChange={(e) => {
                    writePreference(WRITE_DRAFT_COOKIE, e.target.value);
                    router.refresh();
                  }}
                >
                  {drafts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : planLabel ? (
              <span className="plot-grid-selector plot-grid-selector-static">{planLabel}</span>
            ) : null}
          </div>
        ) : null}

        <div className="doc-toolbar">
          <h2 className="board-title-display">{isPlotGrid ? WEAVE.plotGridHeading : title}</h2>
          <div className="doc-toolbar-end">
            <ContextRailToggle rail={rail} controls={railId} />
          </div>
        </div>

        {!isPlotGrid ? (
          <>
            <p className="board-meta small muted">
              <span>{grid.viewLabel}</span>
              <span>{WEAVE_LAYOUT_LABELS[layoutMode]}</span>
              <span>{WEAVE.beatsCount(beats.length)}</span>
            </p>
            <p className="small muted" style={{ margin: 0 }}>
              {WEAVE.layoutHint}
            </p>
          </>
        ) : null}
        <IssueList issues={issues} />

        {chapterGridEmpty ? (
          <div className="panel weave-chapter-empty">
            <p className="small muted" style={{ margin: 0 }}>
              {WEAVE.chapterGridEmpty}
            </p>
            <div className="row" style={{ gap: "0.5rem", flexWrap: "wrap", marginTop: "0.65rem" }}>
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  startTransition(async () => {
                    await setWeavePreferredSurfaceAction(projectId, grid.id, "beat_sheet");
                    router.refresh();
                  })
                }
              >
                {WEAVE.chapterGridToBeatSheet}
              </Button>
              <Button type="button" size="sm" variant="secondary" onClick={() => setPlanChaptersOpen(true)}>
                {WEAVE.planChapters}
              </Button>
            </div>
          </div>
        ) : null}
        {planChaptersOpen ? (
          <PlanChaptersFlow
            projectId={projectId}
            gridId={grid.id}
            beats={beats}
            manuscriptChoices={manuscriptChoices}
            draftId={activeDraftId}
            onClose={() => setPlanChaptersOpen(false)}
          />
        ) : null}

        <CanvasToolbar label={WEAVE.beatCanvas}>
          {!hideLayoutToggle ? (
            <CanvasToolbarGroup>
              <SegmentedControl label={WEAVE.toolbarView}>
                <SegmentedOption
                  selected={isPlotGrid}
                  disabled={pending}
                  onClick={() => {
                    if (!isPlotGrid) setLayout("plot_grid");
                  }}
                >
                  {WEAVE.layoutPlotGrid}
                </SegmentedOption>
                <SegmentedOption
                  selected={!isPlotGrid}
                  disabled={pending}
                  onClick={() => {
                    if (isPlotGrid) setLayout("freeform");
                  }}
                >
                  {WEAVE.layoutFreeform}
                </SegmentedOption>
              </SegmentedControl>
            </CanvasToolbarGroup>
          ) : null}

          <CanvasToolbarGroup grow>
            {isPlotGrid ? (
              <Button type="button" size="sm" variant="secondary" onClick={() => setPlanChaptersOpen(true)}>
                {WEAVE.planChapters}
              </Button>
            ) : null}
            {isPlotGrid ? (
              <details className="board-threads-menu">
                <summary>{WEAVE.threadsControl(visibleThreadCount)}</summary>
                <div className="board-threads-menu-body">
                  {threads.length === 0 ? (
                    <p className="small muted">{WEAVE.noThreadsYet}</p>
                  ) : (
                    <ul className="stack">
                      {threads.map((t, i) => {
                        const checked = !hiddenThreadIds.includes(t.id);
                        return (
                          <li key={t.id}>
                            <Checkbox
                              checked={checked}
                              onChange={() => {
                                setHiddenThreadIds((ids) => {
                                  if (checked) {
                                    if (ids.length + 1 >= threads.length) return ids;
                                    return [...ids, t.id];
                                  }
                                  return ids.filter((id) => id !== t.id);
                                });
                              }}
                              label={
                                <>
                                  <span className={`plot-grid-thread-dot thread-tone-${i % 6}`} aria-hidden="true" />
                                  <span>{t.title}</span>
                                </>
                              }
                            />
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </details>
            ) : null}
            <label className="small board-toolbar-select">
              <span className="sr-only">{WEAVE.filterDecision}</span>
              <select
                value={decisionFilter}
                aria-label={WEAVE.filterLabeled}
                onChange={(e) => setDecisionFilter(e.target.value)}
              >
                <option value="all">{WEAVE.filterAll}</option>
                <option value="unset">{WEAVE.decisionUnset}</option>
                {WEAVE_DECISIONS.map((d) => (
                  <option key={d} value={d}>
                    {WEAVE_DECISION_LABELS[d]}
                  </option>
                ))}
              </select>
            </label>
            {isPlotGrid ? (
              <details className="board-filters-menu">
                <summary>{WEAVE.filtersControl}</summary>
                <div className="board-filters-menu-body">
                  <label className="small board-toolbar-select">
                    <span>{WEAVE.filterLinks}</span>
                    <select
                      value={linkKind}
                      aria-label={WEAVE.filterLinks}
                      onChange={(e) => setLinkKind(e.target.value as WeaveLinkFilter["kind"])}
                    >
                      <option value="all">{WEAVE.filterLinksAll}</option>
                      <option value="character">{WEAVE.filterCharacters}</option>
                      <option value="location">{WEAVE.filterLocations}</option>
                      <option value="pov">{WEAVE.filterPov}</option>
                    </select>
                  </label>
                  {linkKind === "pov" ? (
                    <label className="small board-toolbar-select">
                      <span>{WEAVE.filterPov}</span>
                      <select value={linkPov} aria-label={WEAVE.filterPov} onChange={(e) => setLinkPov(e.target.value)}>
                        <option value="">{WEAVE.filterPovAny}</option>
                        {povChoices.map((pov) => (
                          <option key={pov} value={pov}>
                            {pov}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                  <label className="small board-toolbar-select">
                    <span>{WEAVE.filterStatus}</span>
                    <select
                      value={sceneStatusFilter}
                      aria-label={WEAVE.filterStatus}
                      onChange={(e) => setSceneStatusFilter(e.target.value as WeaveBoardExtraFilter["sceneStatus"])}
                    >
                      <option value="all">{WEAVE.filterStatusAll}</option>
                      <option value="unset">{WEAVE.filterStatusUnset}</option>
                      {MANUSCRIPT_SCENE_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {SCENE_META[status]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="small board-toolbar-select">
                    <span>{WEAVE.filterContinuity}</span>
                    <select
                      value={continuityFilter}
                      aria-label={WEAVE.filterContinuity}
                      onChange={(e) => setContinuityFilter(e.target.value as WeaveBoardExtraFilter["continuity"])}
                    >
                      <option value="all">{WEAVE.filterContinuityAll}</option>
                      <option value="open">{WEAVE.filterContinuityOpen}</option>
                      <option value="clear">{WEAVE.filterContinuityClear}</option>
                    </select>
                  </label>
                </div>
              </details>
            ) : null}
            {siblingSeriesBeats.length ? (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setShowSeriesPanel((open) => !open)}
              >
                {showSeriesPanel ? WEAVE.seriesPanelHide : WEAVE.seriesPanelToggle}
              </Button>
            ) : null}
            {isPlotGrid ? (
              <label className="small board-toolbar-select">
                <span className="sr-only">{WEAVE.density}</span>
                <select
                  value={density}
                  aria-label={WEAVE.density}
                  onChange={(e) => setDensity(e.target.value as PlotDensity)}
                >
                  <option value="compact">{WEAVE.densityLabeled(WEAVE.densityCompact)}</option>
                  <option value="comfortable">{WEAVE.densityLabeled(WEAVE.densityComfortable)}</option>
                </select>
              </label>
            ) : null}
            {isPlotGrid && !narrow ? (
              <label className="small board-toolbar-select">
                <span className="sr-only">{WEAVE.orientation}</span>
                <select
                  value={orientation}
                  aria-label={WEAVE.orientation}
                  onChange={(e) => setOrientation(parsePlotOrientation(e.target.value))}
                >
                  <option value="scenes-rows">{WEAVE.orientationLabeled(WEAVE.orientationScenesRows)}</option>
                  <option value="threads-rows">{WEAVE.orientationLabeled(WEAVE.orientationThreadsRows)}</option>
                </select>
              </label>
            ) : null}
            <div className="board-zoom" role="group" aria-label={WEAVE.zoom}>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                aria-label={WEAVE.zoomOut}
                disabled={!canZoomBoardOut(zoom)}
                onClick={() => setZoom((current) => zoomBoardOut(current))}
              >
                −
              </Button>
              <span className="board-zoom-readout" aria-live="polite">
                {WEAVE.zoomReadout(boardZoomPercent(zoom))}
              </span>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                aria-label={WEAVE.zoomIn}
                disabled={!canZoomBoardIn(zoom)}
                onClick={() => setZoom((current) => zoomBoardIn(current))}
              >
                +
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={isDefaultBoardZoom(zoom)}
                onClick={() => setZoom(resetBoardZoom())}
              >
                {WEAVE.zoomReset}
              </Button>
            </div>
            {isPlotGrid && narrow && threads.length ? (
              <label className="small">
                <span className="sr-only">{WEAVE.chooseMobileThread}</span>
                <select
                  value={mobileThreadId ?? threads[0]!.id}
                  aria-label={WEAVE.chooseMobileThread}
                  onChange={(e) => setMobileThreadId(e.target.value)}
                >
                  {threads.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            {!isPlotGrid ? (
              <>
                <Button
                  type="button"
                  disabled={!selected}
                  onClick={() => selected && fitRect([selected])}
                  variant="secondary"
                  size="sm"
                >
                  {WEAVE.fitSelection}
                </Button>
                <Button
                  type="button"
                  disabled={!visibleBeats.length}
                  onClick={() => fitRect(visibleBeats)}
                  variant="secondary"
                  size="sm"
                >
                  {WEAVE.fitAll}
                </Button>
              </>
            ) : null}
          </CanvasToolbarGroup>

          <CanvasToolbarGroup actions>
            <Button
              type="button"
              disabled={pending}
              onClick={addBeat}
              variant={isPlotGrid ? "primary" : "secondary"}
              size="sm"
            >
              {isPlotGrid ? WEAVE.addBeatPrimary : WEAVE.addBeat}
            </Button>
          </CanvasToolbarGroup>

          <BoardOverflowMenu summary={WEAVE.overflowMenu} summaryLabel={SHELL.moreActions}>
              <form
                className="row"
                style={{ gap: "0.35rem", flexWrap: "wrap" }}
                onSubmit={(e) => {
                  e.preventDefault();
                  startTransition(async () => {
                    const result = await renameWeaveGridAction(projectId, grid.id, title);
                    if (!result.ok) setIssues(result.issues);
                    else {
                      setIssues([]);
                      router.refresh();
                    }
                  });
                }}
              >
                <label className="board-title-field">
                  <span className="sr-only">{WEAVE.renameGrid}</span>
                  <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required />
                </label>
                <Button type="submit" disabled={pending} variant="secondary" size="sm">
                  {WEAVE.renameGrid}
                </Button>
              </form>
              <form
                className="row"
                style={{ gap: "0.35rem", flexWrap: "wrap" }}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!templateTitle.trim()) return;
                  startTransition(async () => {
                    const result = await saveWeaveGridAsTemplateAction(projectId, grid.id, { title: templateTitle });
                    if (!result.ok) setIssues(result.issues);
                    else {
                      setTemplateTitle("");
                      router.push(`/projects/${encodeURIComponent(projectId)}/plan/weave/templates`);
                    }
                  });
                }}
              >
                <input
                  value={templateTitle}
                  onChange={(e) => setTemplateTitle(e.target.value)}
                  placeholder={WEAVE.templateTitle}
                  aria-label={WEAVE.saveGridAsTemplate}
                />
                <Button type="submit" disabled={pending || !templateTitle.trim()} variant="secondary" size="sm">
                  {WEAVE.saveGridAsTemplate}
                </Button>
              </form>
              {isPlotGrid ? (
                <form
                  className="stack"
                  style={{ gap: "0.5rem" }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!setupFrom || !setupTo) return;
                    startTransition(async () => {
                      const result = await addWeaveSetupPayoffAction(projectId, {
                        fromBeatId: setupFrom,
                        toBeatId: setupTo,
                      });
                      if (!result.ok) setIssues(result.issues);
                      else {
                        setSetupFrom("");
                        setSetupTo("");
                        router.refresh();
                      }
                    });
                  }}
                >
                  <p className="small muted" style={{ margin: 0 }}>
                    {WEAVE.setupPayoff}
                  </p>
                  <label className="small">
                    {WEAVE.setupBeat}
                    <select value={setupFrom} onChange={(e) => setSetupFrom(e.target.value)} required>
                      <option value="">{WEAVE.chooseBeat}</option>
                      {seriesBeats.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title} — {b.bookName || b.projectTitle} / {b.gridTitle}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="small">
                    {WEAVE.payoffBeat}
                    <select value={setupTo} onChange={(e) => setSetupTo(e.target.value)} required>
                      <option value="">{WEAVE.chooseBeat}</option>
                      {seriesBeats.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title} — {b.bookName || b.projectTitle} / {b.gridTitle}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Button type="submit" disabled={pending || !setupFrom || !setupTo} size="sm">
                    {WEAVE.addSetupPayoff}
                  </Button>
                </form>
              ) : null}
              <p className="small muted" style={{ margin: 0 }}>
                {WEAVE.bookOrderNote}
              </p>
              {!confirmDelete ? (
                <Button type="button" onClick={() => setConfirmDelete(true)} variant="secondary" size="sm">
                  {WEAVE.deleteGrid}
                </Button>
              ) : (
                <Button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      const result = await deleteWeaveGridAction(projectId, grid.id);
                      if (!result.ok) {
                        setIssues(result.issues);
                        return;
                      }
                      router.push(`/projects/${encodeURIComponent(projectId)}/plan/weave`);
                    })
                  }
                  size="sm"
                >
                  {WEAVE.confirmDeleteGrid(grid.title)}
                </Button>
              )}
          </BoardOverflowMenu>
        </CanvasToolbar>

        {isPlotGrid ? (
          <WeavePlotGrid
            projectId={projectId}
            gridId={grid.id}
            threads={threads}
            beats={beats}
            chapters={manuscriptChapters}
            otherDraftRowByRecordId={otherDraftRowByRecordId}
            selectedId={selectedId}
            decisionFilter={decisionFilter}
            linkFilter={linkFilter}
            extraFilter={extraFilter}
            setupPayoffs={grid.setupPayoffs}
            continuityByRecord={continuityMap}
            density={density}
            orientation={orientation}
            zoom={zoom}
            hiddenThreadIds={hiddenThreadIds}
            mobileThreadId={narrow ? mobileThreadId ?? threads[0]?.id ?? null : null}
            onSelectBeat={(beat) => {
              if (beat) selectBeat(beat);
              else setSelectedId(null);
            }}
            onIssues={setIssues}
            onBeatsChange={setBeats}
            onThreadsChange={setThreads}
          />
        ) : null}

        {showSeriesPanel && siblingSeriesBeats.length ? (
          <section className="panel weave-series-panel" aria-labelledby={`${idPrefix}-series`}>
            <h2 id={`${idPrefix}-series`}>{WEAVE.seriesPanelHeading}</h2>
            <p className="small muted">{WEAVE.seriesPanelLead}</p>
            <ul className="stack" style={{ listStyle: "none", padding: 0, margin: 0, gap: "0.35rem" }}>
              {siblingSeriesBeats.map((beat) => (
                <li key={beat.id} className="row" style={{ flexWrap: "wrap", gap: "0.35rem", alignItems: "baseline" }}>
                  <strong className="small">{beat.title}</strong>
                  <span className="small muted">
                    {beat.bookName || beat.projectTitle} · {beat.gridTitle}
                  </span>
                  <Link
                    className="small"
                    href={`/projects/${encodeURIComponent(beat.projectId)}/plan/weave/${encodeURIComponent(beat.gridId)}`}
                  >
                    {WEAVE.seriesOpenGrid}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {layoutMode === "freeform" ? (
        <div
          ref={surfaceRef}
          className="board-surface board-surface-max"
          role="listbox"
          aria-label={WEAVE.beatCanvas}
          aria-description={WEAVE.keyboardHint}
          aria-activedescendant={selectedId ? `${idPrefix}-beat-${selectedId}` : undefined}
          tabIndex={0}
          onClick={() => setSelectedId(null)}
          onKeyDown={onSurfaceKeyDown}
        >
          <div
            className="board-canvas-size"
            style={{ width: canvasSize.width * zoom, height: canvasSize.height * zoom }}
          >
          <div
            className="board-canvas-zoom"
            style={{
              width: canvasSize.width,
              height: canvasSize.height,
              transform: `scale(${zoom})`,
              transformOrigin: "0 0",
            }}
          >
          <svg
            className="board-links-layer sized"
            width={canvasSize.width}
            height={canvasSize.height}
            aria-hidden="true"
          >
            <defs>
              <marker
                id={`${idPrefix}-payoff-arrow`}
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M0,0 L8,4 L0,8 Z" className="board-link-arrow" />
              </marker>
            </defs>
            {localLinks.map((link) => {
              const from = beats.find((b) => b.id === link.fromBeatId);
              const to = beats.find((b) => b.id === link.toBeatId);
              if (!from || !to) return null;
              const a = beatCenter(from);
              const b = beatCenter(to);
              const active = selectedId === link.fromBeatId || selectedId === link.toBeatId;
              return (
                <line
                  key={link.id}
                  className={`board-link-line${active ? " active" : ""}`}
                  markerEnd={`url(#${idPrefix}-payoff-arrow)`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                />
              );
            })}
          </svg>

          {!beats.length ? (
            <div className="board-surface-empty">
              <strong>{WEAVE.emptyCanvas}</strong>
              <p className="small muted" style={{ margin: 0 }}>
                {WEAVE.emptyCanvasHint}
              </p>
            </div>
          ) : null}

          {beats.length > 0 && visibleBeats.length === 0 ? (
            <div className="board-surface-empty">
              <strong>{WEAVE.filterEmpty}</strong>
            </div>
          ) : null}

          {beats.map((beat) => {
            const hidden = !visibleIds.has(beat.id);
            return (
              <div
                key={beat.id}
                id={`${idPrefix}-beat-${beat.id}`}
                data-beat-id={beat.id}
                role="option"
                aria-selected={selectedId === beat.id}
                tabIndex={-1}
                className={`board-card${selectedId === beat.id ? " selected" : ""}${hidden ? " dimmed" : ""}${decisionClass(beat.decision)}`}
                style={{
                  left: beat.x,
                  top: beat.y,
                  width: beat.width,
                  minHeight: beat.height,
                  zIndex: beat.zIndex + (selectedId === beat.id ? 1000 : 0),
                  visibility: hidden ? "hidden" : undefined,
                  pointerEvents: hidden ? "none" : undefined,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  selectBeat(beat);
                }}
                onPointerDown={(e) => onPointerDown(e, beat)}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
              >
                <p className="board-card-kind">{beat.decisionLabel || WEAVE.decisionUnset}</p>
                <p className="board-card-title">{beat.title}</p>
                <WeaveBeatBadges signals={beatSignals(beat, grid.setupPayoffs, continuityMap)} />
                {beat.manuscriptTitle ? (
                  <p className="board-card-meta">
                    {beat.manuscriptTitle}
                    {beat.manuscriptUnavailable ? " (Trash)" : ""}
                  </p>
                ) : null}
              </div>
            );
          })}
          </div>
          </div>
        </div>
        ) : null}

        {!isPlotGrid ? (
          <section className="panel" aria-labelledby={`${idPrefix}-setup`}>
            <h2 id={`${idPrefix}-setup`}>{WEAVE.setupPayoff}</h2>
            <p className="small muted">{WEAVE.setupPayoffNote}</p>
            {grid.setupPayoffs.length === 0 ? (
              <p className="muted">{WEAVE.noSetupPayoff}</p>
            ) : (
              <ul className="stack">
                {grid.setupPayoffs.map((link) => (
                  <li key={link.id} className="row" style={{ justifyContent: "space-between", gap: "0.5rem" }}>
                    <span className="small">
                      {link.fromTitle}
                      {link.fromProjectId !== projectId ? ` (${link.fromProjectTitle})` : ""} → {link.toTitle}
                      {link.toProjectId !== projectId ? ` (${link.toProjectTitle})` : ""}
                      {link.note ? ` — ${link.note}` : ""}
                    </span>
                    <Button
                      type="button"
                     
                      disabled={pending}
                      onClick={() =>
                        startTransition(async () => {
                          const result = await removeWeaveSetupPayoffAction(projectId, link.id);
                          if (!result.ok) setIssues(result.issues);
                          else router.refresh();
                        })
                      }
                     variant="secondary" size="sm">
                      {WEAVE.removeSetupPayoff}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <form
              className="row"
              style={{ flexWrap: "wrap", gap: "0.5rem", marginTop: "0.75rem" }}
              onSubmit={(e) => {
                e.preventDefault();
                if (!setupFrom || !setupTo) return;
                startTransition(async () => {
                  const result = await addWeaveSetupPayoffAction(projectId, {
                    fromBeatId: setupFrom,
                    toBeatId: setupTo,
                  });
                  if (!result.ok) setIssues(result.issues);
                  else {
                    setSetupFrom("");
                    setSetupTo("");
                    router.refresh();
                  }
                });
              }}
            >
              <label>
                {WEAVE.setupBeat}
                <select value={setupFrom} onChange={(e) => setSetupFrom(e.target.value)} required>
                  <option value="">{WEAVE.chooseBeat}</option>
                  {seriesBeats.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} — {b.bookName || b.projectTitle} / {b.gridTitle}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {WEAVE.payoffBeat}
                <select value={setupTo} onChange={(e) => setSetupTo(e.target.value)} required>
                  <option value="">{WEAVE.chooseBeat}</option>
                  {seriesBeats.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} — {b.bookName || b.projectTitle} / {b.gridTitle}
                    </option>
                  ))}
                </select>
              </label>
              <Button type="submit" disabled={pending || !setupFrom || !setupTo} size="sm">
                {WEAVE.addSetupPayoff}
              </Button>
            </form>
          </section>
        ) : null}
      </div>

      <ContextRail id={railId} labelledBy={titleId} rail={rail} focusOnOverlayOpen>
        <div className="context-head">
          <h2 id={titleId}>{selected && isPlotGrid ? selected.title : WEAVE.beatRail}</h2>
          {!rail.wide ? (
            <IconButton tip="none" aria-label={WRITE.hideContext} onClick={rail.close}>
              <CloseIcon />
            </IconButton>
          ) : null}
        </div>
        <div className="context-body">
        {!selected ? (
          <p className="rail-empty">{WEAVE.noBeatSelected}</p>
        ) : (
          <div className="stack">
            <div className="rail-section">
              {isPlotGrid ? (
                <>
                  <label>
                    {WEAVE.storyThread}
                    <select
                      value={selected.threadId ?? ""}
                      onChange={(e) => {
                        const threadId = e.target.value || null;
                        startTransition(async () => {
                          const result = await updateWeaveBeatAction(projectId, grid.id, selected.id, { threadId });
                          if (!result.ok) setIssues(result.issues);
                          else {
                            setBeats((list) => list.map((b) => (b.id === selected.id && result.ok ? result.beat : b)));
                            router.refresh();
                          }
                        });
                      }}
                    >
                      <option value="">{WEAVE.noThread}</option>
                      {threads.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {WEAVE.linkManuscript}
                    <select
                      value={selected.manuscriptRecordId ?? ""}
                      onChange={(e) => {
                        const manuscriptRecordId = e.target.value || null;
                        startTransition(async () => {
                          const result = await updateWeaveBeatAction(projectId, grid.id, selected.id, {
                            manuscriptRecordId,
                          });
                          if (!result.ok) setIssues(result.issues);
                          else {
                            setBeats((list) => list.map((b) => (b.id === selected.id && result.ok ? result.beat : b)));
                            router.refresh();
                          }
                        });
                      }}
                    >
                      <option value="">{WEAVE.chooseManuscript}</option>
                      {manuscriptChoices.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} ({c.typeLabel})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {WEAVE.beatNote}
                    <textarea
                      rows={4}
                      value={selected.body}
                      onChange={(e) => {
                        markDirty(selected.id);
                        setBeats((list) => list.map((b) => (b.id === selected.id ? { ...b, body: e.target.value } : b)));
                      }}
                      onBlur={() =>
                        startTransition(async () => {
                          const result = await updateWeaveBeatAction(projectId, grid.id, selected.id, {
                            body: selected.body,
                          });
                          if (!result.ok) setIssues(result.issues);
                          else {
                            clearDirty(selected.id);
                            router.refresh();
                          }
                        })
                      }
                    />
                  </label>
                  <label>
                    {WEAVE.beatTitle}
                    <input
                      value={selected.title}
                      onChange={(e) => {
                        markDirty(selected.id);
                        setBeats((list) => list.map((b) => (b.id === selected.id ? { ...b, title: e.target.value } : b)));
                      }}
                      onBlur={() =>
                        startTransition(async () => {
                          const result = await updateWeaveBeatAction(projectId, grid.id, selected.id, {
                            title: selected.title,
                          });
                          if (!result.ok) setIssues(result.issues);
                          else {
                            clearDirty(selected.id);
                            router.refresh();
                          }
                        })
                      }
                    />
                  </label>
                  <label>
                    {WEAVE.decision}
                    <select
                      value={selected.decision}
                      onChange={(e) => {
                        const decision = e.target.value;
                        startTransition(async () => {
                          const result = await updateWeaveBeatAction(projectId, grid.id, selected.id, { decision });
                          if (!result.ok) setIssues(result.issues);
                          else {
                            setBeats((list) => list.map((b) => (b.id === selected.id && result.ok ? result.beat : b)));
                            router.refresh();
                          }
                        });
                      }}
                    >
                      <option value="">{WEAVE.decisionUnset}</option>
                      {WEAVE_DECISIONS.map((d) => (
                        <option key={d} value={d}>
                          {WEAVE_DECISION_LABELS[d]}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              ) : (
                <>
                  <label>
                    {WEAVE.beatTitle}
                    <input
                      value={selected.title}
                      onChange={(e) => {
                        markDirty(selected.id);
                        setBeats((list) => list.map((b) => (b.id === selected.id ? { ...b, title: e.target.value } : b)));
                      }}
                      onBlur={() =>
                        startTransition(async () => {
                          const result = await updateWeaveBeatAction(projectId, grid.id, selected.id, {
                            title: selected.title,
                          });
                          if (!result.ok) setIssues(result.issues);
                          else {
                            clearDirty(selected.id);
                            router.refresh();
                          }
                        })
                      }
                    />
                  </label>
                  <label>
                    {WEAVE.beatBody}
                    <textarea
                      rows={4}
                      value={selected.body}
                      onChange={(e) => {
                        markDirty(selected.id);
                        setBeats((list) => list.map((b) => (b.id === selected.id ? { ...b, body: e.target.value } : b)));
                      }}
                      onBlur={() =>
                        startTransition(async () => {
                          const result = await updateWeaveBeatAction(projectId, grid.id, selected.id, {
                            body: selected.body,
                          });
                          if (!result.ok) setIssues(result.issues);
                          else {
                            clearDirty(selected.id);
                            router.refresh();
                          }
                        })
                      }
                    />
                  </label>
                  <label>
                    {WEAVE.decision}
                    <select
                      value={selected.decision}
                      onChange={(e) => {
                        const decision = e.target.value;
                        startTransition(async () => {
                          const result = await updateWeaveBeatAction(projectId, grid.id, selected.id, { decision });
                          if (!result.ok) setIssues(result.issues);
                          else {
                            setBeats((list) => list.map((b) => (b.id === selected.id && result.ok ? result.beat : b)));
                            router.refresh();
                          }
                        });
                      }}
                    >
                      <option value="">{WEAVE.decisionUnset}</option>
                      {WEAVE_DECISIONS.map((d) => (
                        <option key={d} value={d}>
                          {WEAVE_DECISION_LABELS[d]}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
            </div>

            {!isPlotGrid ? (
            <div className="rail-section">
              <h3>{WEAVE.sceneSection}</h3>
              <label>
                {WEAVE.linkManuscript}
                <select
                  value={selected.manuscriptRecordId ?? ""}
                  onChange={(e) => {
                    const manuscriptRecordId = e.target.value || null;
                    startTransition(async () => {
                      const result = await updateWeaveBeatAction(projectId, grid.id, selected.id, {
                        manuscriptRecordId,
                      });
                      if (!result.ok) setIssues(result.issues);
                      else {
                        setBeats((list) => list.map((b) => (b.id === selected.id && result.ok ? result.beat : b)));
                        router.refresh();
                      }
                    });
                  }}
                >
                  <option value="">{WEAVE.chooseManuscript}</option>
                  {manuscriptChoices.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.typeLabel})
                    </option>
                  ))}
                </select>
              </label>
              {selected.manuscriptRecordId && !selected.manuscriptUnavailable ? (
                <ButtonLink
                 
                  href={`/projects/${encodeURIComponent(projectId)}/records/${encodeURIComponent(selected.manuscriptRecordId)}`}
                >
                  {WEAVE.openSceneInWrite}
                </ButtonLink>
              ) : (
                <p className="rail-empty">{WEAVE.noSceneLinked}</p>
              )}
              <CreateSceneFromBeat
                projectId={projectId}
                beat={selected}
                chapters={sceneChapters}
                onIssues={setIssues}
                onCreated={(beat) => {
                  setBeats((list) => list.map((row) => (row.id === beat.id ? beat : row)));
                  router.refresh();
                }}
              />
            </div>
            ) : null}

            <div className="rail-section">
              <h3>{WEAVE.worldRefs}</h3>
              <ul className="context-links">
                {selected.worldRefs.map((ref) => (
                  <li key={ref.id} className="row" style={{ justifyContent: "space-between", gap: "0.35rem" }}>
                    <span>
                      {ref.unavailable ? (
                        `${ref.title} (${WEAVE.worldUnavailable})`
                      ) : (
                        <Link href={`/projects/${encodeURIComponent(projectId)}/records/${encodeURIComponent(ref.recordId)}`}>
                          {ref.title}
                        </Link>
                      )}{" "}
                      <span className="muted">({ref.typeLabel})</span>
                    </span>
                    <Button
                      type="button"
                     
                      disabled={pending}
                      onClick={() =>
                        startTransition(async () => {
                          const result = await removeWeaveBeatWorldRefAction(
                            projectId,
                            grid.id,
                            selected.id,
                            ref.id,
                          );
                          if (!result.ok) setIssues(result.issues);
                          else {
                            setBeats((list) =>
                              list.map((b) => (b.id === selected.id && result.ok ? result.beat : b)),
                            );
                            router.refresh();
                          }
                        })
                      }
                     variant="secondary" size="sm">
                      {WEAVE.removeWorldRef}
                    </Button>
                  </li>
                ))}
              </ul>
              {!selected.worldRefs.length ? <p className="rail-empty">{WEAVE.noWorldRefs}</p> : null}
              <WeaveWorldRefPicker
                projectId={projectId}
                linkedIds={selected.worldRefs.map((ref) => ref.recordId)}
                disabled={pending}
                onChoose={(recordId) => {
                  startTransition(async () => {
                    const result = await addWeaveBeatWorldRefAction(projectId, grid.id, selected.id, recordId);
                    if (!result.ok) setIssues(result.issues);
                    else {
                      setBeats((list) => list.map((b) => (b.id === selected.id && result.ok ? result.beat : b)));
                      router.refresh();
                    }
                  });
                }}
              />
            </div>

            <div className="rail-section">
              <h3>{isPlotGrid ? WEAVE.linksSection : WEAVE.relatedConnections}</h3>
              {relatedLinks.length === 0 ? (
                <p className="rail-empty">{WEAVE.noRelatedConnections}</p>
              ) : (
                <ul className={`context-links${isPlotGrid ? " plot-rail-links" : ""}`}>
                  {relatedLinks.map((link) => {
                    const isSetup = link.fromBeatId === selected.id;
                    return (
                      <li key={link.id} className="small">
                        {isPlotGrid ? (
                          <>
                            <span className="plot-rail-link-kind">{isSetup ? WEAVE.setupLink : WEAVE.payoffLink}</span>
                            <span>
                              {isSetup
                                ? link.toTitle
                                : link.fromTitle}
                              {link.note ? ` — ${link.note}` : ""}
                            </span>
                          </>
                        ) : (
                          <>
                            {link.fromTitle} → {link.toTitle}
                            {link.note ? ` — ${link.note}` : ""}
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {isPlotGrid ? (
              <div className="rail-section plot-rail-actions">
                {selected.manuscriptRecordId && !selected.manuscriptUnavailable ? (
                  <ButtonLink
                   
                    href={`/projects/${encodeURIComponent(projectId)}/records/${encodeURIComponent(selected.manuscriptRecordId)}`}
                  >
                    {WEAVE.openSceneInWrite}
                  </ButtonLink>
                ) : (
                  <p className="rail-empty">{WEAVE.noSceneLinked}</p>
                )}
                {rewriteSources.length > 0 ? (
                  <div className="plot-rail-compare">
                    <p className="small" style={{ margin: 0 }}>
                      <span className="muted">{WEAVE.compareZeroDraftSource}</span>
                    </p>
                    {rewriteSources.length > 1 ? (
                      <label className="small">
                        <span className="sr-only">{WEAVE.chooseZeroDraftSource}</span>
                        <select
                          value={compareSourceId}
                          aria-label={WEAVE.chooseZeroDraftSource}
                          onChange={(e) => {
                            setCompareSourceId(e.target.value);
                            setComparePreview(null);
                          }}
                        >
                          {rewriteSources.map((s) => (
                            <option key={s.toRecordId} value={s.toRecordId}>
                              {s.title} ({DRAFT.sourceRevision(s.toRevisionNumber)})
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <p className="small muted" style={{ margin: 0 }}>
                        {rewriteSources[0]!.title} · {DRAFT.sourceRevision(rewriteSources[0]!.toRevisionNumber)}
                      </p>
                    )}
                    <Button
                      type="button"
                     
                      disabled={pending || !compareSourceId}
                      onClick={() => {
                        const source = rewriteSources.find((s) => s.toRecordId === compareSourceId);
                        if (!source) return;
                        startTransition(async () => {
                          const result = await previewRewriteSourceAction(
                            projectId,
                            source.toRecordId,
                            source.toRevisionNumber,
                          );
                          if (!result.ok) {
                            setIssues(result.issues);
                            return;
                          }
                          setComparePreview({
                            title: result.title,
                            body: result.body,
                            revisionNumber: result.revisionNumber,
                          });
                        });
                      }}
                     variant="secondary" size="sm">
                      {WEAVE.compareZeroDraft}
                    </Button>
                    {comparePreview ? (
                      <div className="plot-rail-compare-preview" aria-label={comparePreview.title}>
                        <div className="row" style={{ justifyContent: "space-between", gap: "0.35rem" }}>
                          <strong className="small">
                            {comparePreview.title}{" "}
                            <span className="muted">{DRAFT.sourceRevision(comparePreview.revisionNumber)}</span>
                          </strong>
                          <Button
                            type="button"
                           
                            onClick={() => setComparePreview(null)}
                           variant="secondary" size="sm">
                            {WEAVE.closeZeroDraftCompare}
                          </Button>
                        </div>
                        <pre className="plot-rail-compare-body small">{comparePreview.body || "—"}</pre>
                      </div>
                    ) : null}
                  </div>
                ) : selected.manuscriptRecordId && !selected.manuscriptUnavailable ? (
                  <p className="small muted">{WEAVE.noZeroDraftSources}</p>
                ) : null}
                <div className="plot-rail-footer">
                  <span className="small muted" aria-live="polite">
                    {pending ? WEAVE.savingStatus : WEAVE.savedStatus}
                  </span>
                  <Button
                    type="button"
                   
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const result = await removeWeaveBeatAction(projectId, grid.id, selected.id);
                        if (!result.ok) {
                          setIssues(result.issues);
                          return;
                        }
                        dirtyIdsRef.current.delete(selected.id);
                        persistDirty(beats.filter((b) => b.id !== selected.id));
                        setBeats((list) => list.filter((b) => b.id !== selected.id));
                        setSelectedId(null);
                        router.refresh();
                      })
                    }
                   variant="secondary" size="sm">
                    {WEAVE.removeBeat}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rail-section">
                <p className="small muted">{WEAVE.removeBeatNote}</p>
                <Button
                  type="button"
                 
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      const result = await removeWeaveBeatAction(projectId, grid.id, selected.id);
                      if (!result.ok) {
                        setIssues(result.issues);
                        return;
                      }
                      dirtyIdsRef.current.delete(selected.id);
                      setBeats((list) => list.filter((b) => b.id !== selected.id));
                      setSelectedId(null);
                      router.refresh();
                    })
                  }
                 variant="secondary" size="sm">
                  {WEAVE.removeBeat}
                </Button>
              </div>
            )}
          </div>
        )}
        </div>
      </ContextRail>
    </div>
  );
}
