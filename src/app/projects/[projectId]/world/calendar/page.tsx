import { WorldToolHeader } from "@/components/world/WorldToolHeader";
import { getDb } from "@/server/db";
import { listStoryEventsForCalendarBrowse } from "@/server/services/storyEventService";
import { calendarDefs, loadWorldCalendar } from "@/server/services/worldCalendarService";
import { WORLD } from "@/ui/labels";
import { worldSurfaceCrumbs } from "@/ui/worldDestinations";
import { parseCalendarBrowseQuery } from "@/world/calendarView";
import { WorldCalendarBrowse } from "./WorldCalendarBrowse";
import { WorldCalendarForm } from "./WorldCalendarForm";

export const dynamic = "force-dynamic";

export default async function WorldCalendarPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ view?: string; era?: string; year?: string; slot?: string }>;
}) {
  const { projectId } = await params;
  const query = await searchParams;
  const db = getDb();
  const calendar = await loadWorldCalendar(db, projectId);
  const defs = calendarDefs(calendar);
  const selection = parseCalendarBrowseQuery(query, defs);
  const events = await listStoryEventsForCalendarBrowse(db, projectId);
  return (
    <>
      <WorldToolHeader
        projectId={projectId}
        items={worldSurfaceCrumbs(projectId, "calendar")}
        title={WORLD.worldCalendar}
        lead={WORLD.worldCalendarLead}
      />
      <WorldCalendarBrowse
        projectId={projectId}
        calendar={calendar}
        defs={defs}
        selection={selection}
        events={events}
      />
      <WorldCalendarForm
        key={`${calendar?.id ?? "new"}:${calendar?.revision ?? 0}`}
        projectId={projectId}
        calendar={calendar}
      />
    </>
  );
}
