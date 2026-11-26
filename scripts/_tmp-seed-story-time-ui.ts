/**
 * Invented story-time UI fixture for isolated browser verification.
 * Never points at prisma/dev.db — require DATABASE_URL / WORDLY_LIBRARY_DIR.
 */
import path from "node:path";
import { getDb } from "../src/server/db";
import { databaseFilePath, databaseUrl } from "../src/server/dbLocation";
import {
  emptyCharacterDevelopment,
  withCharacterDevelopment,
} from "../src/domain/characterDevelopment";
import { newId } from "../src/domain/ids";
import { createProject, createWorkspace } from "../src/server/services/projectService";
import { createRecord, updateRecord } from "../src/server/services/recordService";
import {
  createStoryEvent,
  linkStoryEventScene,
  orderStoryEvents,
} from "../src/server/services/storyEventService";
import { setAnchor } from "../src/server/services/storyTimeAnchorService";

const WS = "wsp_story_time_ui";
const PROJECT = "prj_story_time_ui";
const CHAPTER_MULTI = "rec_st_ch_multi";
const CHAPTER_NEST = "rec_st_ch_nest";
const SCENE_RESOLVED = "rec_st_sc_resolved";
const SCENE_UNANCHORED = "rec_st_sc_unanchored";
const SCENE_INHERIT = "rec_st_sc_inherit";
const SCENE_OVERRIDE = "rec_st_sc_override";
const SCENE_NEST_A = "rec_st_sc_nest_a";
const SCENE_NEST_B = "rec_st_sc_nest_b";

function assertIsolatedDb() {
  const file = databaseFilePath();
  const normalized = path.resolve(file).replace(/\\/g, "/").toLowerCase();
  if (normalized.includes("/wordlyeditor/prisma/dev.db") || /\/prisma\/dev\.db$/.test(normalized)) {
    throw new Error(`Refusing to seed working database: ${file}`);
  }
  console.log(`Seeding isolated database: ${file}`);
  console.log(`Resolved URL: ${databaseUrl()}`);
}

async function ensureRecord(
  db: ReturnType<typeof getDb>,
  input: Parameters<typeof createRecord>[2] & { recordId: string },
) {
  if (await db.record.findFirst({ where: { id: input.recordId } })) return;
  await createRecord(db, PROJECT, input);
}

async function main() {
  assertIsolatedDb();
  const db = getDb();

  if (!(await db.workspace.findFirst({ where: { id: WS } }))) {
    await createWorkspace(db, { id: WS, name: "Story-time UI workspace" });
  }
  if (!(await db.project.findFirst({ where: { id: PROJECT } }))) {
    await createProject(db, { id: PROJECT, workspaceId: WS, title: "Quay lantern (story-time)" });
  }

  await ensureRecord(db, {
    recordId: CHAPTER_MULTI,
    type: "manuscript_chapter",
    title: "Chapter: Confession quay",
    body: "Chapter frame before the break.\n\n---\n\nChapter frame after.",
    authorityStatus: "draft",
    protected: false,
  });
  await ensureRecord(db, {
    recordId: CHAPTER_NEST,
    type: "manuscript_chapter",
    title: "Chapter: Nested locks",
    body: "Nest chapter proper before.\n\n---\n\nNest chapter proper after.",
    authorityStatus: "draft",
    protected: false,
  });

  for (const scene of [
    {
      id: SCENE_RESOLVED,
      parent: CHAPTER_MULTI,
      title: "Scene: Confession (at C)",
      body: "She named the quarrel and the theft while standing in the present. Mira Quay watched from the rail. Ivy Marsh and Caleb Stone are named in the crowd.",
    },
    {
      id: SCENE_INHERIT,
      parent: CHAPTER_MULTI,
      title: "Scene: Present (inherits)",
      body: "Now, under the chapter’s night watch.",
    },
    {
      id: SCENE_OVERRIDE,
      parent: CHAPTER_MULTI,
      title: "Scene: Flashback (override)",
      body: "Then, before harbour dawn.",
    },
    {
      id: SCENE_UNANCHORED,
      parent: CHAPTER_NEST,
      title: "Scene: Unanchored watch",
      body: "No story-time set yet. Mira waits.",
    },
    {
      id: SCENE_NEST_A,
      parent: CHAPTER_NEST,
      title: "Nested scene A",
      body: "Locked nest body A — edit on scene page.",
    },
    {
      id: SCENE_NEST_B,
      parent: CHAPTER_NEST,
      title: "Nested scene B (unavailable anchor)",
      body: "Locked nest body B — edit on scene page.",
    },
  ] as const) {
    await ensureRecord(db, {
      recordId: scene.id,
      type: "manuscript_scene",
      title: scene.title,
      body: scene.body,
      authorityStatus: "draft",
      parentRecordId: scene.parent,
      protected: false,
    });
  }

  // Create events by title if missing; keep map of title → id
  async function eventIdFor(title: string): Promise<string> {
    const existing = await db.storyEvent.findFirst({ where: { projectId: PROJECT, title } });
    if (existing) return existing.id;
    const created = await createStoryEvent(db, PROJECT, { title });
    return created.id;
  }

  const eventA = await eventIdFor("Event A — past quarrel");
  const eventB = await eventIdFor("Event B — earlier theft");
  const eventC = await eventIdFor("Event C — present confession");
  const eventEarly = await eventIdFor("Harbour dawn");
  const eventLate = await eventIdFor("Night watch");
  let eventGone = await eventIdFor("Vanished signal (will be unavailable)");

  async function ensureBefore(earlierId: string, laterId: string) {
    const edge = await db.storyEventOrder.findFirst({
      where: { projectId: PROJECT, earlierEventId: earlierId, laterEventId: laterId },
    });
    if (edge) return;
    const earlier = await db.storyEvent.findFirstOrThrow({ where: { id: earlierId } });
    await orderStoryEvents(db, PROJECT, {
      eventId: earlierId,
      otherEventId: laterId,
      direction: "before",
      expectedRevision: earlier.revision,
    });
  }
  await ensureBefore(eventA, eventB);
  await ensureBefore(eventB, eventC);
  await ensureBefore(eventEarly, eventLate);

  for (const eventId of [eventA, eventB]) {
    const link = await db.storyEventScene.findFirst({
      where: { projectId: PROJECT, eventId, manuscriptRecordId: SCENE_RESOLVED },
    });
    if (!link) {
      const event = await db.storyEvent.findFirstOrThrow({ where: { id: eventId } });
      await linkStoryEventScene(db, PROJECT, eventId, SCENE_RESOLVED, event.revision);
    }
  }

  async function ensureAnchor(recordId: string, relation: "at" | "before" | "after", storyEventId: string) {
    const existing = await db.manuscriptStoryAnchor.findFirst({ where: { manuscriptRecordId: recordId } });
    if (existing) return;
    const record = await db.record.findFirstOrThrow({ where: { id: recordId } });
    await setAnchor(db, PROJECT, recordId, {
      relation,
      storyEventId,
      expectedAnchorRevision: null,
      expectedRecordRevision: record.currentRevision,
    });
  }

  await ensureAnchor(SCENE_RESOLVED, "at", eventC);
  await ensureAnchor(CHAPTER_MULTI, "at", eventLate);
  await ensureAnchor(SCENE_OVERRIDE, "before", eventEarly);
  await ensureAnchor(SCENE_NEST_B, "at", eventGone);

  // Delete gone event so the nest-B anchor becomes unavailable
  if (await db.storyEvent.findFirst({ where: { id: eventGone } })) {
    await db.storyEventScene.deleteMany({ where: { eventId: eventGone } });
    await db.storyEventOrder.deleteMany({
      where: { OR: [{ earlierEventId: eventGone }, { laterEventId: eventGone }] },
    });
    // Keep the anchor row; clear FK if schema requires — storyEventId is optional String?
    await db.manuscriptStoryAnchor.updateMany({
      where: { storyEventId: eventGone },
      data: { storyEventId: null, eventTitleSnapshot: "Vanished signal (will be unavailable)" },
    });
    await db.storyEvent.delete({ where: { id: eventGone } });
    eventGone = "";
  }

  const names = [
    "Mira Quay",
    "Jonas Reed",
    "Lena Holt",
    "Oskar Venn",
    "Priya Shaw",
    "Tomás Ibarra",
    "Nell Bright",
    "Hugh Sable",
    "Ivy Marsh",
    "Caleb Stone",
  ];
  for (let i = 0; i < names.length; i++) {
    const id = `rec_st_char_${String(i + 1).padStart(2, "0")}`;
    const title = names[i]!;
    if (!(await db.record.findFirst({ where: { id } }))) {
      const profile = emptyCharacterDevelopment();
      profile.foundation.summary = `${title} keeps a lantern watch.`;
      const fields = withCharacterDevelopment({}, profile);
      await createRecord(db, PROJECT, {
        recordId: id,
        type: "character_dossier",
        title,
        body: `# ${title}\n\nInvented dossier for retrieval-cap checks.`,
        fields,
        authorityStatus: "approved",
        protected: false,
      });
    }
    const link = await db.recordLink.findFirst({
      where: { projectId: PROJECT, fromRecordId: SCENE_RESOLVED, toRecordId: id },
    });
    if (!link) {
      await db.recordLink.create({
        data: {
          id: newId("lnk"),
          projectId: PROJECT,
          fromRecordId: SCENE_RESOLVED,
          toRecordId: id,
        },
      });
    }
  }

  const resolved = await db.record.findFirstOrThrow({ where: { id: SCENE_RESOLVED } });
  if (!resolved.body.includes("Ivy Marsh")) {
    await updateRecord(db, PROJECT, {
      recordId: SCENE_RESOLVED,
      expectedRevision: resolved.currentRevision,
      body: `${resolved.body} Ivy Marsh and Caleb Stone are named in the crowd.`,
      unlockProtected: true,
    });
  }

  console.log(
    JSON.stringify(
      {
        projectId: PROJECT,
        chapterMulti: CHAPTER_MULTI,
        chapterNest: CHAPTER_NEST,
        sceneResolved: SCENE_RESOLVED,
        sceneUnanchored: SCENE_UNANCHORED,
        sceneInherit: SCENE_INHERIT,
        sceneOverride: SCENE_OVERRIDE,
        sceneUnavailable: SCENE_NEST_B,
        events: { eventA, eventB, eventC, eventEarly, eventLate },
        databaseFile: databaseFilePath(),
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
