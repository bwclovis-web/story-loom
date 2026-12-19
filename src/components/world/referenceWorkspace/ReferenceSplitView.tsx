"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { REFERENCE_FORM } from "@/ui/labels";
import {
  DEFAULT_SPLIT_RATIO,
  SPLIT_RATIO_STEP,
  clampSplitRatio,
  readStoredSplitRatio,
  splitRatioFromPointer,
  splitPanesAreUsable,
  splitShouldFallback,
  writeStoredSplitRatio,
} from "./splitRatio";
import "./referenceWorkspace.css";

export function ReferenceSplitView({
  documentPane,
  profilePane,
  forceNarrow = false,
  profileKind = "world",
}: {
  documentPane: ReactNode;
  profilePane: ReactNode;
  forceNarrow?: boolean;
  profileKind?: "world" | "character";
}) {
  const handleId = useId();
  const splitRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(DEFAULT_SPLIT_RATIO);
  const [narrow, setNarrow] = useState(forceNarrow);
  const [fallbackTab, setFallbackTab] = useState<"document" | "profile">("document");
  const paneFallbackWidth = useRef(0);

  useEffect(() => {
    setRatio(readStoredSplitRatio(window.localStorage));
  }, []);

  useEffect(() => {
    if (forceNarrow) {
      setNarrow(true);
      return;
    }
    const node = shellRef.current;
    const sync = () => {
      const width = node?.getBoundingClientRect().width || node?.parentElement?.getBoundingClientRect().width || window.innerWidth;
      const fallback = splitShouldFallback(width, window.innerWidth);
      if (fallback) {
        paneFallbackWidth.current = 0;
        setNarrow(true);
        return;
      }
      if (paneFallbackWidth.current && width < paneFallbackWidth.current + 16) {
        setNarrow(true);
        return;
      }
      const panes = node?.querySelectorAll(".rw-split-pane");
      if (panes && panes.length === 2) {
        const documentWidth = panes[0]?.getBoundingClientRect().width ?? 0;
        const profileWidth = panes[1]?.getBoundingClientRect().width ?? 0;
        if (!splitPanesAreUsable(documentWidth, profileWidth)) {
          paneFallbackWidth.current = width;
          setNarrow(true);
          return;
        }
      }
      paneFallbackWidth.current = 0;
      setNarrow(false);
    };
    sync();
    window.addEventListener("resize", sync);
    const observer = new ResizeObserver(sync);
    if (node) observer.observe(node);
    if (node?.parentElement) observer.observe(node.parentElement);
    return () => {
      window.removeEventListener("resize", sync);
      observer.disconnect();
    };
  }, [forceNarrow]);

  useEffect(() => {
    if (narrow) return;
    const node = splitRef.current;
    if (!node) return;

    const updateHeight = () => {
      const top = node.getBoundingClientRect().top;
      const available = Math.max(352, Math.floor(window.innerHeight - top - 16));
      node.style.setProperty("--rw-split-height", `${available}px`);
    };

    updateHeight();
    window.addEventListener("resize", updateHeight);
    window.addEventListener("scroll", updateHeight, { passive: true });
    const observer = new ResizeObserver(updateHeight);
    observer.observe(document.documentElement);
    if (node.parentElement) observer.observe(node.parentElement);
    return () => {
      window.removeEventListener("resize", updateHeight);
      window.removeEventListener("scroll", updateHeight);
      observer.disconnect();
    };
  }, [narrow]);

  const updateRatio = (next: number) => {
    const clamped = clampSplitRatio(next);
    setRatio(clamped);
    writeStoredSplitRatio(window.localStorage, clamped);
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId) || !splitRef.current) return;
    const box = splitRef.current.getBoundingClientRect();
    updateRatio(splitRatioFromPointer(event.clientX, box.left, box.width));
  };

  const onHandleKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      updateRatio(ratio - SPLIT_RATIO_STEP);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      updateRatio(ratio + SPLIT_RATIO_STEP);
    } else if (event.key === "Home") {
      event.preventDefault();
      updateRatio(0.3);
    } else if (event.key === "End") {
      event.preventDefault();
      updateRatio(0.7);
    }
  };

  return (
    <div
      ref={shellRef}
      className={`rw-root ${narrow ? "rw-split-fallback-shell is-narrow" : "rw-split-shell"}`}
    >
      <p className="rw-muted">{REFERENCE_FORM.splitReadOnly}</p>
      {narrow ? (
        <>
          <div className="rw-tabs" role="tablist" aria-label={REFERENCE_FORM.splitView}>
            <button
              type="button"
              role="tab"
              className={`rw-tab${fallbackTab === "document" ? " is-active" : ""}`}
              aria-selected={fallbackTab === "document"}
              onClick={() => setFallbackTab("document")}
            >
              {REFERENCE_FORM.tabDocument}
            </button>
            <button
              type="button"
              role="tab"
              className={`rw-tab${fallbackTab === "profile" ? " is-active" : ""}`}
              aria-selected={fallbackTab === "profile"}
              onClick={() => setFallbackTab("profile")}
            >
              {profileKind === "character" ? REFERENCE_FORM.tabCharacterProfile : REFERENCE_FORM.tabProfile}
            </button>
          </div>
          <div className="rw-split-fallback" role="tabpanel">
            {fallbackTab === "document" ? documentPane : profilePane}
          </div>
        </>
      ) : (
        <div
          ref={splitRef}
          className="rw-split"
          style={{ ["--rw-split-primary" as string]: `${Math.round(ratio * 1000) / 10}%` }}
        >
          <section className="rw-split-pane rw-split-desktop" aria-label={REFERENCE_FORM.documentPane}>
            {documentPane}
          </section>
          <button
            type="button"
            id={handleId}
            className="rw-split-handle"
            aria-label={REFERENCE_FORM.splitResize}
            aria-valuemin={30}
            aria-valuemax={70}
            aria-valuenow={Math.round(ratio * 100)}
            aria-orientation="vertical"
            role="slider"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onKeyDown={onHandleKey}
          />
          <section
            className="rw-split-pane rw-split-desktop"
            aria-label={profileKind === "character" ? REFERENCE_FORM.characterProfilePane : REFERENCE_FORM.profilePane}
          >
            {profilePane}
          </section>
        </div>
      )}
    </div>
  );
}
