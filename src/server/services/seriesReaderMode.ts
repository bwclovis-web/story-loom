/**
 * Retired Series membership reader switch.
 *
 * `WORDLY_SERIES_MEMBERSHIP_READER` no longer selects a sibling reader.
 * `listSeriesBookProjects` uses confirmed live Series membership when the
 * Series schema is ready. A stored `seriesName` is a historical label only.
 *
 * Missing Series tables do not invent membership from that label. A partial
 * Series schema still fails with SERIES_SCHEMA_REQUIRED and does not migrate.
 *
 * The environment name remains exported so older process configs and tests
 * that set it keep compiling. The value is ignored.
 */
export const SERIES_MEMBERSHIP_READER_ENV = "WORDLY_SERIES_MEMBERSHIP_READER";

export function membershipReaderEnabled(_env: Record<string, string | undefined> = process.env): boolean {
  return true;
}
