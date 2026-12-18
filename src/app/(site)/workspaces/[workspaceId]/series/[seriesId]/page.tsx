import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HelpHint } from "@/components/HelpHint";
import { SeriesBookList } from "@/components/series/SeriesBookList";
import { Banner } from "@/components/ui/Banner";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { seriesMappingPath } from "@/domain/seriesMappingPreview";
import { getDb } from "@/server/db";
import { NotFoundError } from "@/server/services/errors";
import { readSeriesWorkspace } from "@/server/services/seriesWorkspaceService";
import { HOME, NAV, SERIES_ORDER } from "@/ui/labels";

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
}: {
  params: Promise<{ workspaceId: string; seriesId: string }>;
}) {
  const { workspaceId, seriesId } = await params;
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
        <p className="muted">{SERIES_ORDER.scopeLine(view.workspaceName, view.members.length)}</p>
        <HelpHint anchor="series-order" topic="series order">
          {SERIES_ORDER.lead}
        </HelpHint>
        {view.omittedMemberships > 0 ? <Banner tone="info">{SERIES_ORDER.omitted}</Banner> : null}
        <section aria-labelledby="series-order-books">
          <h2 id="series-order-books">{SERIES_ORDER.booksHeading}</h2>
          <SeriesBookList workspaceId={view.workspaceId} seriesId={view.seriesId} members={view.members} />
        </section>
        <p>
          <ButtonLink href={seriesMappingPath(view.workspaceId)} variant="secondary">
            {SERIES_ORDER.mapping}
          </ButtonLink>
        </p>
      </>
    );
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
