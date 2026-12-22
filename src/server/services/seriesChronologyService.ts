import { classifySeriesPosition, type SeriesPositionKind } from "@/domain/seriesOrder";
import { chronologicalIds, type OrderEdge } from "@/world/storyOrder";
import {
  formatStructuredDate,
  structuredDateFromRow,
  structuredDateIsComplete,
} from "@/world/calendarDate";
import type { DbOrTx } from "../db";
import { listSeriesBookProjects } from "./projectService";
import { membershipReaderEnabled } from "./seriesReaderMode";
import { seriesSchemaStatus } from "./seriesMappingApplyService";
import { calendarDefs, loadWorldCalendar } from "./worldCalendarService";

/**
 * Read-only series chronology.
 *
 * Sibling books come only from listSeriesBookProjects. This listing does not
 * create series-owned events, merge event stores, or infer cross-book order
 * from series position or manuscript order. Each book's events stay in that
 * book's recorded story order. Series position is a label on the owning book.
 */

export interface SeriesChronologyEvent {
  id: string;
  projectId: string;
  title: string;
  planned: boolean;
  /** Empty story-time text. Distinct from a missing structured date. */
  timeUnknown: boolean;
  /** No complete structured date on this book's calendar. */
  undated: boolean;
  timeLabel: string;
  structuredTime: string | null;
}

export interface SeriesChronologyBook {
  projectId: string;
  title: string;
  bookName: string | null;
  /** Stored series position. Null when membership has no position. */
  seriesOrder: number | null;
  seriesOrderKind: SeriesPositionKind;
  events: SeriesChronologyEvent[];
}

/** How the sibling list was resolved. A legacy series name is never confirmed membership. */
export type SeriesChronologyMembershipBasis = "confirmed" | "legacy-label" | "none";

export interface SeriesChronologyListing {
  /** True only when the membership reader is on, the Series schema is ready, and member books were returned. */
  confirmedMembership: boolean;
  membershipBasis: SeriesChronologyMembershipBasis;
  /** Resolver order. Not series position and not story chronology. */
  books: SeriesChronologyBook[];
}

export async function listSeriesStoryChronology(
  db: DbOrTx,
  projectId: string,
): Promise<SeriesChronologyListing> {
  const siblings = await listSeriesBookProjects(db, projectId);
  const readerOn = membershipReaderEnabled();
  const schema = readerOn ? await seriesSchemaStatus(db) : null;
  const usesConfirmedMembership = readerOn && schema?.status === "ready";
  if (siblings.length === 0) return { confirmedMembership: false, membershipBasis: "none", books: [] };

  const positions = usesConfirmedMembership
    ? await db.seriesMembership.findMany({
        where: { projectId: { in: siblings.map((book) => book.id) } },
        select: { projectId: true, seriesPosition: true },
      })
    : [];
  const positionByProject = new Map(positions.map((row) => [row.projectId, row.seriesPosition]));

  const books: SeriesChronologyBook[] = [];
  for (const sibling of siblings) {
    const [events, orders, calendar] = await Promise.all([
      db.storyEvent.findMany({
        where: { projectId: sibling.id },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      }),
      db.storyEventOrder.findMany({
        where: { projectId: sibling.id },
        select: { earlierEventId: true, laterEventId: true },
      }),
      loadWorldCalendar(db, sibling.id),
    ]);
    const defs = calendarDefs(calendar);
    const edges: OrderEdge[] = orders.map((order) => ({
      earlierId: order.earlierEventId,
      laterId: order.laterEventId,
    }));
    const orderedIds = chronologicalIds(
      events.map((event) => ({ id: event.id, createdAt: event.createdAt.getTime() })),
      edges,
    );
    const byId = new Map(events.map((event) => [event.id, event]));
    const seriesOrder = positionByProject.has(sibling.id) ? (positionByProject.get(sibling.id) ?? null) : null;
    books.push({
      projectId: sibling.id,
      title: sibling.title,
      bookName: sibling.bookName,
      seriesOrder,
      seriesOrderKind: classifySeriesPosition(seriesOrder),
      events: orderedIds.flatMap((id) => {
        const event = byId.get(id);
        if (!event) return [];
        const parts = structuredDateFromRow(event);
        const dated = structuredDateIsComplete(parts, defs);
        return [
          {
            id: event.id,
            projectId: sibling.id,
            title: event.title,
            planned: event.planned,
            timeUnknown: event.timeLabel.trim() === "",
            undated: !dated,
            timeLabel: event.timeLabel,
            structuredTime: dated ? formatStructuredDate(parts, defs) : null,
          },
        ];
      }),
    });
  }
  return {
    confirmedMembership: usesConfirmedMembership,
    membershipBasis: usesConfirmedMembership ? "confirmed" : "legacy-label",
    books,
  };
}
