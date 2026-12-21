import { WorldToolHeader } from "@/components/world/WorldToolHeader";
import { getDb } from "@/server/db";
import { listSeriesStoryChronology } from "@/server/services/seriesChronologyService";
import { WORLD } from "@/ui/labels";
import { worldSurfaceCrumbs } from "@/ui/worldDestinations";
import { SeriesChronologyList } from "./SeriesChronologyList";

export const dynamic = "force-dynamic";

export default async function SeriesChronologyPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const listing = await listSeriesStoryChronology(getDb(), projectId);
  return (
    <>
      <WorldToolHeader
        projectId={projectId}
        items={worldSurfaceCrumbs(projectId, "events", WORLD.seriesChronology)}
        title={WORLD.seriesChronology}
        lead={WORLD.seriesChronologyLead}
      />
      <SeriesChronologyList listing={listing} />
    </>
  );
}
