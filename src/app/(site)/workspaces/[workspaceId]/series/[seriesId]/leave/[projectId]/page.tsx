import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeriesDetachPreview } from "@/components/series/SeriesDetachPreview";
import { Banner } from "@/components/ui/Banner";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { seriesOrderPath } from "@/domain/seriesOrder";
import { getDb } from "@/server/db";
import { NotFoundError } from "@/server/services/errors";
import { previewDetachFromSeries } from "@/server/services/seriesDetachPreviewService";
import { readSeriesWorkspace } from "@/server/services/seriesWorkspaceService";
import { HOME, NAV, SERIES_DETACH, SERIES_ORDER } from "@/ui/labels";
import { previewDedicatedUnshare } from "@/server/services/assignmentService";
import type { SeriesDetachPreview as SeriesDetachPreviewModel } from "@/domain/seriesDetachPreview";
import {
  applySeriesDetachFormAction,
  applySeriesDetachResolveFormAction,
  applySeriesUnshareFormAction,
} from "../detach-actions";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${SERIES_DETACH.heading} · ${NAV.brand}` };
}

export default async function LeaveSeriesPreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceId: string; seriesId: string; projectId: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const { workspaceId, seriesId, projectId } = await params;
  const { result } = await searchParams;
  if (!workspaceId || !seriesId || !projectId) notFound();

  try {
    const workspace = await readSeriesWorkspace(getDb(), workspaceId, seriesId);
    if (workspace.status === "schema") {
      return (
        <>
          <Breadcrumbs
            label={SERIES_DETACH.breadcrumb}
            items={[{ href: "/", label: HOME.heading }, { label: SERIES_DETACH.heading, current: true }]}
          />
          <h1>{SERIES_DETACH.heading}</h1>
          <Banner tone="warn">{workspace.message || SERIES_ORDER.schema}</Banner>
        </>
      );
    }

    const preview = await previewDetachFromSeries(getDb(), { workspaceId, seriesId, projectId });

    return (
      <>
        <Breadcrumbs
          label={SERIES_DETACH.breadcrumb}
          items={[
            { href: "/", label: HOME.heading },
            { label: workspace.view.workspaceName },
            { href: seriesOrderPath(workspaceId, seriesId), label: workspace.view.seriesName },
            { label: SERIES_DETACH.heading, current: true },
          ]}
        />
        <h1>{SERIES_DETACH.heading}</h1>
        {preview.status === "schema" ? <Banner tone="warn">{preview.message || SERIES_DETACH.schema}</Banner> : null}
        {preview.status === "rejected" ? (
          <Banner tone="warn">{preview.issues[0]?.message ?? SERIES_DETACH.rejected}</Banner>
        ) : null}
        {preview.status === "ready" ? (
          <LeavePreviewReady
            preview={preview.preview}
            result={result ?? null}
          />
        ) : null}
      </>
    );
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}

async function LeavePreviewReady({
  preview,
  result,
}: {
  preview: SeriesDetachPreviewModel;
  result: string | null;
}) {
  const unshare = await previewDedicatedUnshare(getDb(), {
    workspaceId: preview.workspaceId,
    seriesId: preview.seriesId,
    projectId: preview.leavingProjectId,
    recordIds: [],
  });
  return (
    <SeriesDetachPreview
      preview={preview}
      action={applySeriesDetachFormAction}
      resolveAction={applySeriesDetachResolveFormAction}
      unshareAction={applySeriesUnshareFormAction}
      unsharePreview={unshare.status === "ready" ? unshare.preview : null}
      result={result}
    />
  );
}
