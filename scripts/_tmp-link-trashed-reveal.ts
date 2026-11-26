import path from "node:path";
import { getDb } from "../src/server/db";
import { databaseFilePath } from "../src/server/dbLocation";
import { linkStoryEventScene } from "../src/server/services/storyEventService";

const PROJECT = "prj_story_time_ui";
const SCENE_B = "rec_st_sc_nest_b";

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
  await db.record.update({ where: { id: SCENE_B }, data: { trashedAt: null } });
  const event = await db.storyEvent.findFirstOrThrow({
    where: { projectId: PROJECT, title: "Event C — present confession" },
  });
  const linked = await db.storyEventScene.findFirst({
    where: { eventId: event.id, manuscriptRecordId: SCENE_B },
  });
  if (!linked) {
    const fresh = await db.storyEvent.findFirstOrThrow({ where: { id: event.id } });
    await linkStoryEventScene(db, PROJECT, event.id, SCENE_B, fresh.revision);
    console.log("linked nest_b");
  } else {
    console.log("nest_b already linked");
  }
  await db.record.update({ where: { id: SCENE_B }, data: { trashedAt: new Date() } });
  console.log("trashed nest_b after link");
  const tip = await db.record.findFirstOrThrow({ where: { id: "rec_st_sc_resolved" } });
  console.log("tip rev", tip.currentRevision);
  const scenes = await db.storyEventScene.findMany({
    where: { eventId: event.id },
    include: { manuscript: { select: { id: true, title: true, trashedAt: true } } },
  });
  console.log(
    "revealing",
    scenes.map((s) => ({ id: s.manuscript.id, title: s.manuscript.title, trashed: !!s.manuscript.trashedAt })),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
