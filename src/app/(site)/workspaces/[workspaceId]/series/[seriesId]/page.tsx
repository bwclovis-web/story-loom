import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HelpHint } from "@/components/HelpHint";
import { EditorialSeriesPanel } from "@/components/series/EditorialSeriesPanel";
import { SeriesBookList } from "@/components/series/SeriesBookList";
import { SeriesPlanningInspection } from "@/components/series/SeriesPlanningInspection";
import { Banner } from "@/components/ui/Banner";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { seriesBookCreatePath } from "@/domain/seriesBookCreate";
import { seriesJoinPath, seriesRenamePath } from "@/domain/seriesLifecycle";
import { seriesTrashPath } from "@/domain/seriesTrash";
import { seriesDetachPath } from "@/domain/seriesDetachPreview";
import { seriesMappingPath } from "@/domain/seriesMappingPreview";
import { getDb } from "@/server/db";
import { NotFoundError } from "@/server/services/errors";
import { readSeriesWorkspace } from "@/server/services/seriesWorkspaceService";
import { HOME, NAV, SERIES_BOOK_CREATE, SERIES_DETACH, SERIES_LIFECYCLE, SERIES_ORDER, SERIES_TRASH } from "@/ui/labels";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ workspaceId: string; seriesId: string }>;
}): Promise<Metadata> {
  const { workspaceId, seriesId } = await params;
  try {
    const result = await readSeriesWorkspace(getDb(), workspaceId, seriesId);
    const title = result.status === "ready" ? result.view.seriesName : SERIES_ORDER.heading;
    return { title: `${title} · ${NAV.brand}` };
  } catch (error) {
    if (error instanceof NotFoundError) return { title: `${SERIES_ORDER.heading} · ${NAV.brand}` };
    throw error;
  }
}

export default async function SeriesOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceId: string; seriesId: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const { workspaceId, seriesId } = await params;
  const { result: applied } = await searchParams;
  if (!workspaceId || !seriesId) notFound();

  try {
    const result = await readSeriesWorkspace(getDb(), workspaceId, seriesId);
    if (result.status === "schema") {
      return (
        <>
          <Breadcrumbs
            label={SERIES_ORDER.breadcrumb}
            items={[{ href: "/", label: HOME.heading }, { label: SERIES_ORDER.heading, current: true }]}
          />
          <h1>{SERIES_ORDER.heading}</h1>
          <Banner tone="warn">{result.message || SERIES_ORDER.schema}</Banner>
        </>
      );
    }

    const { view } = result;
    return (
      <>
        <Breadcrumbs
          label={SERIES_ORDER.breadcrumb}
          items={[
            { href: "/", label: HOME.heading },
            { label: view.workspaceName },
            { label: view.seriesName, current: true },
          ]}
        />
        <h1>{view.seriesName}</h1>
        {applied === "applied" ? <Banner tone="ok">{SERIES_LIFECYCLE.resultApplied}</Banner> : null}
        <p className="muted">{SERIES_ORDER.scopeLine(view.workspaceName, view.members.length)}</p>
        <HelpHint anchor="series-order" topic="series order">
          {SERIES_ORDER.lead}
        </HelpHint>
        {view.omittedMemberships > 0 ? <Banner tone="info">{SERIES_ORDER.omitted}</Banner> : null}
        <section aria-labelledby="series-order-books">
          <h2 id="series-order-books">{SERIES_ORDER.booksHeading}</h2>
          <SeriesBookList workspaceId={view.workspaceId} seriesId={view.seriesId} members={view.members} />
        </section>
        <SeriesPlanningInspection db={getDb()} members={view.members} />
        <EditorialSeriesPanel db={getDb()} workspaceId={view.workspaceId} seriesId={view.seriesId} />
        {view.members.length > 0 ? (
          <section aria-labelledby="series-detach-previews">
            <h2 id="series-detach-previews">{SERIES_DETACH.heading}</h2>
            <p className="row">
              {view.members.map((member) => (
                <ButtonLink
                  key={member.projectId}
                  href={seriesDetachPath(view.workspaceId, view.seriesId, member.projectId)}
                  variant="secondary"
                >
                  {SERIES_DETACH.preview(member.title)}
                </ButtonLink>
              ))}
            </p>
          </section>
        ) : null}
        <p className="row">
          <ButtonLink href={seriesRenamePath(view.workspaceId, view.seriesId)} variant="secondary">
            {SERIES_LIFECYCLE.rename}
          </ButtonLink>
          <ButtonLink href={seriesBookCreatePath(view.workspaceId, view.seriesId)}>
            {SERIES_BOOK_CREATE.action}
          </ButtonLink>
          <ButtonLink href={seriesJoinPath(view.workspaceId, view.seriesId)} variant="secondary">
            {SERIES_LIFECYCLE.join}
          </ButtonLink>
          <ButtonLink href={seriesMappingPath(view.workspaceId)} variant="secondary">
            {SERIES_ORDER.mapping}
          </ButtonLink>
          <ButtonLink href={seriesTrashPath(view.workspaceId, view.seriesId)} variant="secondary">
            {SERIES_TRASH.moveToTrash}
          </ButtonLink>
        </p>
      </>
    );
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
