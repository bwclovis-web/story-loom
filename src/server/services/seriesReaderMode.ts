/**
 * Temporary cutover switch for first-class series membership.
 *
 * `WORDLY_SERIES_MEMBERSHIP_READER` selects the sibling reader used by
 * `listSeriesBookProjects`. The only enabling value is the exact string
 * `on`. Unset, empty, `ON`, `true`, `1`, `yes`, and every other value keep
 * the legacy reader: siblings are live projects in the same workspace with
 * the same exact `Project.seriesName`.
 *
 * The default is off. Set the variable to `on` only when the author has
 * authorized reader activation for that process. Confirmed SeriesMembership
 * rows stay stored and do not change sibling resolution while it is off.
 *
 * When it is on:
 * - no Series tables: the legacy label reader still runs, because that
 *   database cannot store membership;
 * - a partial Series schema: the read fails with SERIES_SCHEMA_REQUIRED
 *   and does not migrate;
 * - both tables ready: siblings are live members of the viewing project's
 *   live series. A stored label with no membership adds no siblings.
 *
 * The label reader on a database without Series tables is not a second
 * membership authority. Membership rows cannot exist there.
 *
 * Retire this switch only after the author accepts the reader transition,
 * the authoritative database has both Series tables, reviewed membership
 * is confirmed for every group that should keep sharing, and portable
 * recovery of that membership has been checked. Removing the switch means
 * the ready-schema path above is the only reader on a ready database.
 * Keep the no-tables path until a later authorization retires unmigrated
 * databases, so a restored pre-migration snapshot still opens. Do not
 * replace this switch with a permanent rule that uses the label whenever
 * membership is missing.
 */
export const SERIES_MEMBERSHIP_READER_ENV = "WORDLY_SERIES_MEMBERSHIP_READER";

export function membershipReaderEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env[SERIES_MEMBERSHIP_READER_ENV] === "on";
}
