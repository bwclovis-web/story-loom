import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeriesMappingPreview } from "@/components/library/SeriesMappingPreview";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { getDb } from "@/server/db";
import { NotFoundError } from "@/server/services/errors";
import { presentSeriesMappingPreview } from "@/domain/seriesMappingPreview";
import { readConfirmedSeries, seriesSchemaStatus } from "@/server/services/seriesMappingApplyService";
import { readLegacySeriesMappingPreview } from "@/server/services/seriesMappingPreviewService";
import { HOME, NAV, SERIES_MAPPING } from "@/ui/labels";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: `${SERIES_MAPPING.heading} · ${NAV.brand}` };

export default async function SeriesMappingPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceId: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const { workspaceId } = await params;
  const { result } = await searchParams;
  if (!workspaceId) notFound();

  try {
    const db = getDb();
    const preview = await readLegacySeriesMappingPreview(db, workspaceId);
    const schema = await seriesSchemaStatus(db);
    const confirmed = schema.status === "ready" ? await readConfirmedSeries(db, workspaceId) : [];
    const presented = schema.status === "ready" ? presentSeriesMappingPreview(preview, confirmed) : preview;
    return (
      <>
        <Breadcrumbs
          label={SERIES_MAPPING.breadcrumb}
          items={[
            { href: "/", label: HOME.heading },
            { label: preview.workspaceName },
            { label: SERIES_MAPPING.heading, current: true },
          ]}
        />
        <h1>{SERIES_MAPPING.heading}</h1>
        <SeriesMappingPreview
          preview={presented}
          workspaceName={preview.workspaceName}
          workspaceTrashed={preview.workspaceTrashedAt != null}
          schemaReady={schema.status === "ready"}
          confirmed={confirmed}
          result={result ?? null}
        />
      </>
    );
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
