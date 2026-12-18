import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeriesTrashPreview } from "@/components/series/SeriesTrashPreview";
import { Banner } from "@/components/ui/Banner";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { getDb } from "@/server/db";
import { NotFoundError } from "@/server/services/errors";
import { previewRestoreSeries } from "@/server/services/seriesTrashService";
import { HOME, NAV, SERIES_TRASH, TRASH } from "@/ui/labels";
import { applySeriesTrashFormAction } from "../../series-actions";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${SERIES_TRASH.restoreHeading} · ${NAV.brand}` };
}

export default async function RestoreSeriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ seriesId: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const { seriesId } = await params;
  const { result } = await searchParams;
  if (!seriesId) notFound();

  try {
    const preview = await previewRestoreSeries(getDb(), { seriesId });
    return (
      <>
        <Breadcrumbs
          label={SERIES_TRASH.breadcrumb}
          items={[
            { href: "/", label: HOME.heading },
            { href: "/trash", label: TRASH.heading },
            { label: SERIES_TRASH.restoreHeading, current: true },
          ]}
        />
        <h1>{SERIES_TRASH.restoreHeading}</h1>
        <p>{SERIES_TRASH.restoreLead}</p>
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
