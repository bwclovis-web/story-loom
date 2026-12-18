/**
 * Series position classification and display order.
 *
 * A valid position is an integer of 1 or greater. Null is unpositioned.
 * Zero and negative integers are invalid legacy values. They stay stored
 * until the author corrects that book. Positions are never inferred.
 */

export type SeriesPositionKind = "valid" | "unpositioned" | "invalid";

export type SeriesOrderOperation = "place_at_end" | "move_earlier" | "move_later" | "correct_legacy";

export interface SeriesOrderSortKey {
  bookName: string | null;
  title: string;
  projectId: string;
}

export function classifySeriesPosition(value: number | null): SeriesPositionKind {
  if (value === null) return "unpositioned";
  if (Number.isInteger(value) && value >= 1) return "valid";
  return "invalid";
}

export function isValidSeriesPosition(value: number | null): value is number {
  return classifySeriesPosition(value) === "valid";
}

/** Next valid end position. Invalid legacy values are ignored. */
export function nextEndPosition(positions: ReadonlyArray<number | null>): number {
  let highest = 0;
  for (const position of positions) {
    if (isValidSeriesPosition(position) && position > highest) highest = position;
  }
  return highest + 1;
}

export function compareSeriesOrderFallback(a: SeriesOrderSortKey, b: SeriesOrderSortKey): number {
  const book = (a.bookName ?? "").localeCompare(b.bookName ?? "");
  if (book !== 0) return book;
  const title = a.title.localeCompare(b.title);
  if (title !== 0) return title;
  return a.projectId.localeCompare(b.projectId);
}

export function seriesOrderPath(workspaceId: string, seriesId: string): string {
  return `/workspaces/${encodeURIComponent(workspaceId)}/series/${encodeURIComponent(seriesId)}`;
}

export function parseExpectedSeriesPosition(value: string): number | null | undefined {
  if (value === "null") return null;
  if (!/^-?\d+$/.test(value)) return undefined;
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : undefined;
}
