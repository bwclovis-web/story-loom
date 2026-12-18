import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeriesLifecycleNameForm, SeriesLifecyclePreview } from "@/components/series/SeriesLifecyclePreview";
import { Banner } from "@/components/ui/Banner";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { seriesCreatePath } from "@/domain/seriesLifecycle";
import { getDb } from "@/server/db";
import { NotFoundError } from "@/server/services/errors";
import { previewCreateSeries } from "@/server/services/seriesLifecycleService";
import { HOME, NAV, SERIES_LIFECYCLE } from "@/ui/labels";
import { applySeriesLifecycleFormAction } from "../lifecycle-actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: `${SERIES_LIFECYCLE.createHeading} · ${NAV.brand}` };

export default async function CreateSeriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceId: string }>;
  searchParams: Promise<{ name?: string; result?: string }>;
}) {
  const { workspaceId } = await params;
  const { name, result } = await searchParams;
  if (!workspaceId) notFound();

  try {
    const preview = name ? await previewCreateSeries(getDb(), { workspaceId, name }) : null;
    return (
      <>
        <Breadcrumbs
          label={SERIES_LIFECYCLE.breadcrumb}
          items={[
            { href: "/", label: HOME.heading },
            { label: SERIES_LIFECYCLE.createHeading, current: true },
          ]}
        />
        <h1>{SERIES_LIFECYCLE.createHeading}</h1>
        <p>{SERIES_LIFECYCLE.createLead}</p>
        {preview?.status === "schema" ? <Banner tone="warn">{preview.message || SERIES_LIFECYCLE.schema}</Banner> : null}
        {preview?.status === "rejected" ? <Banner tone="warn">{preview.issues[0]?.message ?? SERIES_LIFECYCLE.resultRejected}</Banner> : null}
        {!name || preview?.status !== "ready" ? (
          <SeriesLifecycleNameForm actionPath={seriesCreatePath(workspaceId)} defaultName={name ?? ""} />
        ) : (
          <SeriesLifecyclePreview preview={preview.preview} action={applySeriesLifecycleFormAction} result={result ?? null} />
        )}
      </>
    );
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
