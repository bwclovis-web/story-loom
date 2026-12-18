import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeriesLifecycleNameForm, SeriesLifecyclePreview } from "@/components/series/SeriesLifecyclePreview";
import { Banner } from "@/components/ui/Banner";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { getDb } from "@/server/db";
import { NotFoundError } from "@/server/services/errors";
import { previewConvertSeries } from "@/server/services/seriesLifecycleService";
import { HOME, NAV, SERIES_LIFECYCLE } from "@/ui/labels";
import { applySeriesLifecycleFormAction } from "../lifecycle-actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: `${SERIES_LIFECYCLE.convertHeading} · ${NAV.brand}` };

export default async function ConvertSeriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceId: string }>;
  searchParams: Promise<{ projectId?: string; name?: string; result?: string }>;
}) {
  const { workspaceId } = await params;
  const { projectId, name, result } = await searchParams;
  if (!workspaceId || !projectId) notFound();

  try {
    const preview = name
      ? await previewConvertSeries(getDb(), { workspaceId, projectId, name })
      : null;

    return (
      <>
        <Breadcrumbs
          label={SERIES_LIFECYCLE.breadcrumb}
          items={[
            { href: "/", label: HOME.heading },
            { label: SERIES_LIFECYCLE.convertHeading, current: true },
          ]}
        />
        <h1>{SERIES_LIFECYCLE.convertHeading}</h1>
        <p>{SERIES_LIFECYCLE.convertLead}</p>
        {preview?.status === "schema" ? <Banner tone="warn">{preview.message || SERIES_LIFECYCLE.schema}</Banner> : null}
        {preview?.status === "rejected" ? <Banner tone="warn">{preview.issues[0]?.message ?? SERIES_LIFECYCLE.resultRejected}</Banner> : null}
        {!name || preview?.status !== "ready" ? (
          <SeriesLifecycleNameForm
            actionPath={`/workspaces/${encodeURIComponent(workspaceId)}/series/convert`}
            defaultName={name ?? ""}
            extraFields={{ projectId }}
          />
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
