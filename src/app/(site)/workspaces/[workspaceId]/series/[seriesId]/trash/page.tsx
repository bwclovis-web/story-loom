import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeriesTrashPreview } from "@/components/series/SeriesTrashPreview";
import { Banner } from "@/components/ui/Banner";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { seriesOrderPath } from "@/domain/seriesOrder";
import { getDb } from "@/server/db";
import { NotFoundError } from "@/server/services/errors";
import { previewTrashSeries } from "@/server/services/seriesTrashService";
import { readSeriesWorkspace } from "@/server/services/seriesWorkspaceService";
import { HOME, NAV, SERIES_ORDER, SERIES_TRASH } from "@/ui/labels";
import { applySeriesTrashFormAction } from "@/app/(site)/trash/series-actions";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${SERIES_TRASH.trashHeading} · ${NAV.brand}` };
}

export default async function TrashSeriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceId: string; seriesId: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const { workspaceId, seriesId } = await params;
  const { result } = await searchParams;
  if (!workspaceId || !seriesId) notFound();

  try {
    const workspace = await readSeriesWorkspace(getDb(), workspaceId, seriesId);
    if (workspace.status === "schema") {
      return (
        <>
          <Breadcrumbs
            label={SERIES_TRASH.breadcrumb}
            items={[{ href: "/", label: HOME.heading }, { label: SERIES_TRASH.trashHeading, current: true }]}
          />
          <h1>{SERIES_TRASH.trashHeading}</h1>
          <Banner tone="warn">{workspace.message || SERIES_ORDER.schema}</Banner>
        </>
      );
    }

    const preview = await previewTrashSeries(getDb(), { workspaceId, seriesId });

    return (
      <>
        <Breadcrumbs
          label={SERIES_TRASH.breadcrumb}
          items={[
            { href: "/", label: HOME.heading },
            { label: workspace.view.workspaceName },
            { href: seriesOrderPath(workspaceId, seriesId), label: workspace.view.seriesName },
            { label: SERIES_TRASH.trashHeading, current: true },
          ]}
        />
        <h1>{SERIES_TRASH.trashHeading}</h1>
        <p>{SERIES_TRASH.trashLead}</p>
        {preview.status === "schema" ? <Banner tone="warn">{preview.message || SERIES_TRASH.schema}</Banner> : null}
        {preview.status === "rejected" ? (
          <Banner tone="warn">{preview.issues[0]?.message ?? SERIES_TRASH.resultRejected}</Banner>
        ) : null}
        {preview.status === "ready" ? (
          <SeriesTrashPreview preview={preview.preview} action={applySeriesTrashFormAction} result={result ?? null} />
        ) : null}
      </>
    );
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
