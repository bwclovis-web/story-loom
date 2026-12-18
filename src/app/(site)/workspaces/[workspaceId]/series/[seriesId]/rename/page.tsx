import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeriesLifecycleNameForm, SeriesLifecyclePreview } from "@/components/series/SeriesLifecyclePreview";
import { Banner } from "@/components/ui/Banner";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { seriesRenamePath } from "@/domain/seriesLifecycle";
import { seriesOrderPath } from "@/domain/seriesOrder";
import { getDb } from "@/server/db";
import { NotFoundError } from "@/server/services/errors";
import { previewRenameSeries } from "@/server/services/seriesLifecycleService";
import { readSeriesWorkspace } from "@/server/services/seriesWorkspaceService";
import { HOME, NAV, SERIES_LIFECYCLE, SERIES_ORDER } from "@/ui/labels";
import { applySeriesLifecycleFormAction } from "../../lifecycle-actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ workspaceId: string; seriesId: string }>;
}): Promise<Metadata> {
  return { title: `${SERIES_LIFECYCLE.renameHeading} · ${NAV.brand}` };
}

export default async function RenameSeriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceId: string; seriesId: string }>;
  searchParams: Promise<{ name?: string; result?: string }>;
}) {
  const { workspaceId, seriesId } = await params;
  const { name, result } = await searchParams;
  if (!workspaceId || !seriesId) notFound();

  try {
    const workspace = await readSeriesWorkspace(getDb(), workspaceId, seriesId);
    if (workspace.status === "schema") {
      return (
        <>
          <Breadcrumbs
            label={SERIES_LIFECYCLE.breadcrumb}
            items={[{ href: "/", label: HOME.heading }, { label: SERIES_LIFECYCLE.renameHeading, current: true }]}
          />
          <h1>{SERIES_LIFECYCLE.renameHeading}</h1>
          <Banner tone="warn">{workspace.message || SERIES_ORDER.schema}</Banner>
        </>
      );
    }

    const preview = name
      ? await previewRenameSeries(getDb(), { workspaceId, seriesId, name })
      : null;

    return (
      <>
        <Breadcrumbs
          label={SERIES_LIFECYCLE.breadcrumb}
          items={[
            { href: "/", label: HOME.heading },
            { label: workspace.view.workspaceName },
            { href: seriesOrderPath(workspaceId, seriesId), label: workspace.view.seriesName },
            { label: SERIES_LIFECYCLE.renameHeading, current: true },
          ]}
        />
        <h1>{SERIES_LIFECYCLE.renameHeading}</h1>
        <p>{SERIES_LIFECYCLE.renameLead}</p>
        {preview?.status === "schema" ? <Banner tone="warn">{preview.message || SERIES_LIFECYCLE.schema}</Banner> : null}
        {preview?.status === "rejected" ? <Banner tone="warn">{preview.issues[0]?.message ?? SERIES_LIFECYCLE.resultRejected}</Banner> : null}
        {!name || preview?.status !== "ready" ? (
          <SeriesLifecycleNameForm
            actionPath={seriesRenamePath(workspaceId, seriesId)}
            defaultName={name ?? workspace.view.seriesName}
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
