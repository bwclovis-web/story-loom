import { getDb } from "../src/server/db";
import { loadWritingPointContext } from "../src/server/services/writingPointContextService";

async function main() {
  const db = getDb();
  const before = await loadWritingPointContext(db, "prj_story_time_ui", { focusRecordId: "rec_st_sc_resolved" });
  const after = await loadWritingPointContext(db, "prj_story_time_ui", {
    focusRecordId: "rec_st_sc_resolved",
    explicitCharacterIds: ["rec_st_char_09"],
  });
  console.log(
    JSON.stringify(
      {
        beforeIncluded: before?.retrieval.included.map((r) => r.title),
        beforeExcluded: before?.retrieval.excludedByCap.map((r) => r.title),
        afterIncluded: after?.retrieval.included.map((r) => ({ t: r.title, reason: r.reason })),
        afterExcluded: after?.retrieval.excludedByCap.map((r) => r.title),
      },
      null,
      2,
    ),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
