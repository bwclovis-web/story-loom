"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Atoms/Button";
import { Banner } from "@/components/ui/Banner";
import type { SeriesOrderOperation, SeriesPositionKind } from "@/domain/seriesOrder";
import { SERIES_ORDER } from "@/ui/labels";
import { applySeriesOrderAction } from "@/app/(site)/workspaces/[workspaceId]/series/[seriesId]/actions";

export function SeriesOrderControls({
  workspaceId,
  seriesId,
  projectId,
  title,
  seriesPosition,
  kind,
  canMoveEarlier,
  canMoveLater,
}: {
  workspaceId: string;
  seriesId: string;
  projectId: string;
  title: string;
  seriesPosition: number | null;
  kind: SeriesPositionKind;
  canMoveEarlier: boolean;
  canMoveLater: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [announced, setAnnounced] = useState<{ text: string; position: number } | null>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef<string | null>(null);
  const status = announced && announced.position === seriesPosition ? announced.text : null;

  useEffect(() => {
    if (!restoreFocus.current) return;
    const key = restoreFocus.current;
    const preferred = document.querySelector<HTMLElement>(`[data-series-order-control="${key}"]`);
    const fallback = document.querySelector<HTMLElement>(
      `[data-series-order-row="${projectId}"] [data-series-order-control]:not([disabled])`,
    );
    const row = document.querySelector<HTMLElement>(`[data-series-order-row="${projectId}"]`);
    (preferred && !preferred.hasAttribute("disabled") ? preferred : fallback ?? row)?.focus();
    restoreFocus.current = null;
  });

  useEffect(() => {
    if (error) bannerRef.current?.focus();
  }, [error]);

  const run = (operation: SeriesOrderOperation, focusKey: string, success: (position: number) => string) => {
    setError(null);
    setAnnounced(null);
    startTransition(async () => {
      const result = await applySeriesOrderAction({
        workspaceId,
        seriesId,
        projectId,
        operation,
        expectedSeriesPosition: seriesPosition,
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      restoreFocus.current = focusKey;
      setAnnounced({ text: success(result.seriesPosition), position: result.seriesPosition });
      router.refresh();
    });
  };

  return (
    <div className="flex flex-wrap gap-2">
      {kind === "unpositioned" ? (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={pending}
          data-series-order-control={`${projectId}:place_at_end`}
          aria-label={SERIES_ORDER.placeAtEndLabel(title)}
          onClick={() => run("place_at_end", `${projectId}:place_at_end`, (position) => SERIES_ORDER.placed(title, position))}
        >
          {SERIES_ORDER.placeAtEnd}
        </Button>
      ) : null}
      {kind === "valid" ? (
        <>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={pending || !canMoveEarlier}
            data-series-order-control={`${projectId}:move_earlier`}
            aria-label={SERIES_ORDER.moveEarlierLabel(title)}
            onClick={() => run("move_earlier", `${projectId}:move_earlier`, (position) => SERIES_ORDER.moved(title, position))}
          >
            {SERIES_ORDER.moveEarlier}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={pending || !canMoveLater}
            data-series-order-control={`${projectId}:move_later`}
            aria-label={SERIES_ORDER.moveLaterLabel(title)}
            onClick={() => run("move_later", `${projectId}:move_later`, (position) => SERIES_ORDER.moved(title, position))}
          >
            {SERIES_ORDER.moveLater}
          </Button>
        </>
      ) : null}
      {kind === "invalid" ? (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={pending}
          data-series-order-control={`${projectId}:correct_legacy`}
          aria-label={SERIES_ORDER.correctLabel(title)}
          onClick={() => run("correct_legacy", `${projectId}:correct_legacy`, (position) => SERIES_ORDER.corrected(title, position))}
        >
          {SERIES_ORDER.correct}
        </Button>
      ) : null}
      {pending ? (
        <p className="small muted" role="status" aria-live="polite">
          {SERIES_ORDER.working}
        </p>
      ) : null}
      {status ? (
        <p className="small" role="status" aria-live="polite">
          {status}
        </p>
      ) : null}
      {error ? (
        <div ref={bannerRef} tabIndex={-1}>
          <Banner tone="error" role="alert">
            {error}
          </Banner>
        </div>
      ) : null}
    </div>
  );
}
