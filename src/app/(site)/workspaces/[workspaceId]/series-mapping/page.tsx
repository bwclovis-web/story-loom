import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeriesMappingPreview } from "@/components/library/SeriesMappingPreview";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { getDb } from "@/server/db";
import { NotFoundError } from "@/server/services/errors";
import { readLegacySeriesMappingPreview } from "@/server/services/seriesMappingPreviewService";
import { HOME, NAV, SERIES_MAPPING } from "@/ui/labels";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: `${SERIES_MAPPING.heading} · ${NAV.brand}` };

export default async function SeriesMappingPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  if (!workspaceId) notFound();

  try {
    const preview = await readLegacySeriesMappingPreview(getDb(), workspaceId);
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
          preview={preview}
          workspaceName={preview.workspaceName}
          workspaceTrashed={preview.workspaceTrashedAt != null}
        />
      </>
    );
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
