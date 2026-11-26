import { getDb } from "../src/server/db";
import { databaseFilePath } from "../src/server/dbLocation";
import { loadWritingPointContext } from "../src/server/services/writingPointContextService";
import { resolveApplicableStoryTime } from "../src/server/services/storyTimeAnchorService";

async function main() {
  console.log("DB", databaseFilePath());
  const db = getDb();
  const P = "prj_story_time_ui";
  const cases = [
    ["resolved", "rec_st_sc_resolved", "manuscript_scene", "rec_st_ch_multi"],
    ["unanchored", "rec_st_sc_unanchored", "manuscript_scene", "rec_st_ch_nest"],
    ["inherit", "rec_st_sc_inherit", "manuscript_scene", "rec_st_ch_multi"],
    ["override", "rec_st_sc_override", "manuscript_scene", "rec_st_ch_multi"],
    ["multiple", "rec_st_ch_multi", "manuscript_chapter", null],
    ["unavailable", "rec_st_sc_nest_b", "manuscript_scene", "rec_st_ch_nest"],
  ] as const;

  for (const [label, id, type, parent] of cases) {
    const a = await resolveApplicableStoryTime(db, P, {
      recordId: id,
      type,
      parentRecordId: parent,
    });
    const ctx = await loadWritingPointContext(db, P, { focusRecordId: id });
    console.log(
      JSON.stringify({
        label,
        status: a.status,
        boundary: a.boundary,
        event: a.eventTitle,
        inherited: a.inherited,
        reveals: ctx?.revelations.map((r) => r.eventTitle),
        excludedCap: ctx?.retrieval.excludedByCap.map((r) => r.title),
        includedCount: ctx?.retrieval.included.length,
        boundaryNote: ctx?.staleOrExcluded.find((s) => s.includes("Boundary note")) ?? null,
        reason: a.reason.slice(0, 140),
      }),
    );
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
