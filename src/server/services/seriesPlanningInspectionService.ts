import type { Db } from "../db";
import type { SeriesOrderMember } from "./seriesOrderService";
import { listSeriesWeaveBeats, listWeaveGrids, type WeaveGridSummary } from "./weaveService";

/**
 * Read-only inspection of each overview member book's existing Weave grids.
 * Callers pass the same live members already shown on this series overview;
 * this module does not re-filter membership through listSeriesBookProjects.
 * listSeriesWeaveBeats remains the sibling-aware beat resolver for per-row counts.
 * Series order in the member list is presentation only.
 */

export type SeriesMemberPlanInspection = {
  projectId: string;
  title: string;
  bookName: string | null;
  seriesPosition: number | null;
  kind: SeriesOrderMember["kind"];
  grids: WeaveGridSummary[];
  listedBeatCount: number;
};

export async function readSeriesPlanningInspection(
  db: Db,
  members: Pick<SeriesOrderMember, "projectId" | "title" | "bookName" | "seriesPosition" | "kind">[],
): Promise<SeriesMemberPlanInspection[]> {
  if (members.length === 0) return [];

  return Promise.all(
    members.map(async (member) => {
      const grids = await listWeaveGrids(db, member.projectId);
      const seriesBeats = await listSeriesWeaveBeats(db, member.projectId);
      const listedBeatCount = seriesBeats.filter((beat) => beat.projectId === member.projectId).length;
      return {
        ...member,
        grids,
        listedBeatCount,
      };
    }),
  );
}