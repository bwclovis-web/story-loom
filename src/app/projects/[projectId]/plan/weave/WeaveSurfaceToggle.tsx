"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/Atoms/Button";
import {
  WEAVE_OUTLINE_SURFACE,
  WEAVE_PRESENTATION_SURFACES,
  type WeavePresentationSurface,
} from "@/domain/weave";
import { WEAVE } from "@/ui/labels";
import { setWeavePreferredSurfaceAction } from "./actions";

const LABELS: Record<WeavePresentationSurface, string> = {
  beat_sheet: WEAVE.surfaceBeatSheet,
  story_grid: WEAVE.surfaceStoryGrid,
  chapter_grid: WEAVE.surfaceChapterGrid,
  freeform: WEAVE.surfaceFreeform,
  outline: WEAVE.layoutOutline,
};

export function WeaveSurfaceToggle({
  projectId,
  gridId,
  surface,
}: {
  projectId: string;
  gridId: string;
  surface: WeavePresentationSurface;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const path = `/projects/${encodeURIComponent(projectId)}/plan/weave/${encodeURIComponent(gridId)}`;

  return (
    <div className="weave-surface-toggle" role="group" aria-label={WEAVE.surfaceToggle}>
      {WEAVE_PRESENTATION_SURFACES.map((value) => (
        <Button
          key={value}
          type="button"
          size="sm"
          variant={value === surface ? "primary" : "secondary"}
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              if (value === WEAVE_OUTLINE_SURFACE) {
                router.push(`${path}?surface=outline`);
                return;
              }
              await setWeavePreferredSurfaceAction(projectId, gridId, value);
              router.push(path);
              router.refresh();
            })
          }
        >
          {LABELS[value]}
        </Button>
      ))}
    </div>
  );
}
