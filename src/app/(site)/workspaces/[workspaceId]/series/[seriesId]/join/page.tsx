import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeriesLifecyclePreview } from "@/components/series/SeriesLifecyclePreview";
import { Banner } from "@/components/ui/Banner";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { EmptyState } from "@/components/ui/EmptyState";
import { seriesJoinPath } from "@/domain/seriesLifecycle";
import { seriesOrderPath } from "@/domain/seriesOrder";
import { getDb } from "@/server/db";
import { NotFoundError } from "@/server/services/errors";
import { listStandaloneBooks, previewJoinSeries } from "@/server/services/seriesLifecycleService";
import { readSeriesWorkspace } from "@/server/services/seriesWorkspaceService";
import { HOME, NAV, SERIES_LIFECYCLE, SERIES_ORDER } from "@/ui/labels";
import { applySeriesLifecycleFormAction } from "../../lifecycle-actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: `${SERIES_LIFECYCLE.joinHeading} · ${NAV.brand}` };

export default async function JoinSeriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceId: string; seriesId: string }>;
  searchParams: Promise<{ projectId?: string; result?: string }>;
}) {
  const { workspaceId, seriesId } = await params;
  const { projectId, result } = await searchParams;
  if (!workspaceId || !seriesId) notFound();

  try {
    const workspace = await readSeriesWorkspace(getDb(), workspaceId, seriesId);
    if (workspace.status === "schema") {
      return (
        <>
          <Breadcrumbs
            label={SERIES_LIFECYCLE.breadcrumb}
            items={[{ href: "/", label: HOME.heading }, { label: SERIES_LIFECYCLE.joinHeading, current: true }]}
          />
          <h1>{SERIES_LIFECYCLE.joinHeading}</h1>
          <Banner tone="warn">{workspace.message || SERIES_ORDER.schema}</Banner>
        </>
      );
    }

    const standalone = await listStandaloneBooks(getDb(), workspaceId);
    const preview = projectId
      ? await previewJoinSeries(getDb(), { workspaceId, seriesId, projectId })
      : null;

    return (
      <>
        <Breadcrumbs
          label={SERIES_LIFECYCLE.breadcrumb}
          items={[
            { href: "/", label: HOME.heading },
            { label: workspace.view.workspaceName },
            { href: seriesOrderPath(workspaceId, seriesId), label: workspace.view.seriesName },
            { label: SERIES_LIFECYCLE.joinHeading, current: true },
          ]}
        />
        <h1>{SERIES_LIFECYCLE.joinHeading}</h1>
        <p>{SERIES_LIFECYCLE.joinLead}</p>
        {preview?.status === "schema" ? <Banner tone="warn">{preview.message || SERIES_LIFECYCLE.schema}</Banner> : null}
        {preview?.status === "rejected" ? <Banner tone="warn">{preview.issues[0]?.message ?? SERIES_LIFECYCLE.resultRejected}</Banner> : null}
        {preview?.status === "ready" ? (
          <SeriesLifecyclePreview preview={preview.preview} action={applySeriesLifecycleFormAction} result={result ?? null} />
        ) : standalone.length === 0 ? (
          <EmptyState>{SERIES_LIFECYCLE.joinEmpty}</EmptyState>
        ) : (
          <ul>
            {standalone.map((book) => (
              <li key={book.id}>
                <ButtonLink href={`${seriesJoinPath(workspaceId, seriesId)}?projectId=${encodeURIComponent(book.id)}`} variant="secondary">
                  {book.title}
                </ButtonLink>
              </li>
            ))}
          </ul>
        )}
      </>
    );
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
