/**
 * Isolated-only: bump Confession scene tip so pinned rev 2 becomes historical,
 * soft-trash Nested scene B for unavailable-link checks, and link revealing scenes.
 */
import path from "node:path";
import { getDb } from "../src/server/db";
import { databaseFilePath } from "../src/server/dbLocation";
import { updateRecord } from "../src/server/services/recordService";
import { linkStoryEventScene } from "../src/server/services/storyEventService";

const PROJECT = "prj_story_time_ui";
const SCENE = "rec_st_sc_resolved";
const SCENE_B = "rec_st_sc_nest_b";
const EVENT_C_TITLE = "Event C — present confession";

function assertIsolated() {
  const file = path.resolve(databaseFilePath()).replace(/\\/g, "/").toLowerCase();
  if (file.includes("/wordlyeditor/prisma/dev.db") || /\/prisma\/dev\.db$/.test(file)) {
    throw new Error(`Refusing working database: ${file}`);
  }
  console.log(`Using isolated database: ${file}`);
}

async function main() {
  assertIsolated();
  const db = getDb();

  const live = await db.record.findFirstOrThrow({ where: { id: SCENE, projectId: PROJECT } });
  await updateRecord(db, PROJECT, {
    recordId: SCENE,
    expectedRevision: live.currentRevision,
    body: `${live.body}\n\n(Later tip for historical pin check.)`,
    unlockProtected: true,
  });
  const after = await db.record.findFirstOrThrow({ where: { id: SCENE } });
  console.log(`Scene tip now revision ${after.currentRevision}`);

  await db.record.update({
    where: { id: SCENE_B },
    data: { trashedAt: new Date() },
  });
  console.log(`Soft-trashed ${SCENE_B}`);

  const event = await db.storyEvent.findFirst({
    where: { projectId: PROJECT, title: EVENT_C_TITLE },
  });
  if (!event) throw new Error("Event C missing");

  for (const manuscriptRecordId of [SCENE, SCENE_B]) {
    const linked = await db.storyEventScene.findFirst({
      where: { eventId: event.id, manuscriptRecordId },
    });
    if (linked) {
      console.log(`Already linked ${manuscriptRecordId}`);
      continue;
    }
    const fresh = await db.storyEvent.findFirstOrThrow({ where: { id: event.id } });
    await linkStoryEventScene(db, PROJECT, event.id, manuscriptRecordId, fresh.revision);
    console.log(`Linked ${manuscriptRecordId} as revealing scene`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
