import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeriesBookCreateForm } from "@/components/series/SeriesBookCreateForm";
import { SeriesBookCreateReview } from "@/components/series/SeriesBookCreateReview";
import { Banner } from "@/components/ui/Banner";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import {
  landingPathForSeriesBook,
  seriesBookCreatePath,
  upgradePathForSeriesBook,
} from "@/domain/seriesBookCreate";
import { seriesOrderPath } from "@/domain/seriesOrder";
import { getDb } from "@/server/db";
import { NotFoundError } from "@/server/services/errors";
import { previewSeriesBookCreate } from "@/server/services/seriesBookCreateService";
import { readSeriesWorkspace } from "@/server/services/seriesWorkspaceService";
import { HOME, NAV, SERIES_BOOK_CREATE, SERIES_LIFECYCLE, UPGRADE } from "@/ui/labels";
import { applySeriesBookCreateFormAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: `${SERIES_BOOK_CREATE.heading} · ${NAV.brand}` };

export default async function SeriesBookCreatePage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceId: string; seriesId: string }>;
  searchParams: Promise<{
    title?: string;
    bookName?: string;
    start?: string;
    template?: string;
    requestId?: string;
    result?: string;
    createdProjectId?: string;
  }>;
}) {
  const { workspaceId, seriesId } = await params;
  const query = await searchParams;
  if (!workspaceId || !seriesId) notFound();

  try {
    const workspace = await readSeriesWorkspace(getDb(), workspaceId, seriesId);
    if (workspace.status === "schema") {
      return (
        <>
          <Breadcrumbs
            label={SERIES_LIFECYCLE.breadcrumb}
            items={[{ href: "/", label: HOME.heading }, { label: SERIES_BOOK_CREATE.heading, current: true }]}
          />
          <h1>{SERIES_BOOK_CREATE.heading}</h1>
          <Banner tone="warn">{workspace.message || SERIES_BOOK_CREATE.schema}</Banner>
        </>
      );
    }

    const requestId = query.requestId?.trim() || `sbc_${crypto.randomUUID()}`;
    const preview = query.title
      ? await previewSeriesBookCreate(getDb(), {
          workspaceId,
          seriesId,
          title: query.title,
          bookName: query.bookName,
          start: query.start,
          template: query.template,
          requestId,
        })
      : null;

    return (
      <>
        <Breadcrumbs
          label={SERIES_LIFECYCLE.breadcrumb}
          items={[
            { href: "/", label: HOME.heading },
            { label: workspace.view.workspaceName },
            { href: seriesOrderPath(workspaceId, seriesId), label: workspace.view.seriesName },
            { label: SERIES_BOOK_CREATE.heading, current: true },
          ]}
        />
        <h1>{SERIES_BOOK_CREATE.heading}</h1>
        <p>{SERIES_BOOK_CREATE.lead}</p>
        <p className="row">
          <ButtonLink href={seriesOrderPath(workspaceId, seriesId)} variant="secondary">
            {SERIES_BOOK_CREATE.cancel}
          </ButtonLink>
        </p>
        {preview?.status === "schema" ? <Banner tone="warn">{preview.message || SERIES_BOOK_CREATE.schema}</Banner> : null}
        {preview?.status === "rejected" ? (
          <Banner tone="warn">{preview.issues[0]?.message ?? SERIES_BOOK_CREATE.resultRejected}</Banner>
        ) : null}
        {query.result === "DESIGNATION_PENDING" && query.createdProjectId && preview?.status !== "ready" ? (
          <Banner tone="warn">
            <p>{SERIES_BOOK_CREATE.resultDesignationPending}</p>
            <p className="row">
              <ButtonLink href={landingPathForSeriesBook(query.createdProjectId, query.start)}>
                {SERIES_BOOK_CREATE.openCreatedBook}
              </ButtonLink>
              <ButtonLink href={upgradePathForSeriesBook(query.createdProjectId)} variant="secondary">
                {UPGRADE.heading}
              </ButtonLink>
            </p>
          </Banner>
        ) : null}
        {query.result && query.result !== "DESIGNATION_PENDING" && preview?.status !== "ready" ? (
          <Banner tone="warn">{SERIES_BOOK_CREATE.resultRejected}</Banner>
        ) : null}
        {preview?.status === "ready" ? (
          <SeriesBookCreateReview
            preview={preview.preview}
            action={applySeriesBookCreateFormAction}
            result={query.result ?? null}
            createdProjectId={query.createdProjectId ?? null}
          />
        ) : (
          <SeriesBookCreateForm
            actionPath={seriesBookCreatePath(workspaceId, seriesId)}
            seriesName={workspace.view.seriesName}
            requestId={requestId}
            defaults={{
              title: query.title,
              bookName: query.bookName,
              start: query.start,
              template: query.template,
            }}
          />
        )}
      </>
    );
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
