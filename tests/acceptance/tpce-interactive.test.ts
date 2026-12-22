import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createRecord } from "@/server/services/recordService";
import {
  createStoryEvent,
  linkStoryEventScene,
  listStoryEventsForCalendarBrowse,
  loadStoryTimeline,
} from "@/server/services/storyEventService";
import { setAnchor } from "@/server/services/storyTimeAnchorService";
import { saveWorldCalendar } from "@/server/services/worldCalendarService";
import { calendarDefs, loadWorldCalendar } from "@/server/services/worldCalendarService";
import { eventsOnCalendarDay, parseCalendarBrowseQuery } from "@/world/calendarView";
import { createTestDb, IDS, seedProject, type TestDb } from "../helpers";

const SCENE = "rec_test_interactive_scene";

describe("interactive timeline and calendar enhancements", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  });
  afterEach(async () => {
    await t.cleanup();
  });

  it("keeps manuscript order, story-time anchors, revelation order, and story chronology on separate stores", async () => {
    const event = await createStoryEvent(t.db, IDS.project, { title: "The pact", timeLabel: "" });
    await createRecord(t.db, IDS.project, {
      recordId: SCENE,
      type: "manuscript_scene",
      title: "Signing",
      body: "They signed.",
      authorityStatus: "draft",
      parentRecordId: IDS.chapter,
    });
    const scene = await t.db.record.findFirstOrThrow({ where: { id: SCENE } });
    await setAnchor(t.db, IDS.project, SCENE, {
      relation: "at",
      storyEventId: event.id,
      expectedAnchorRevision: null,
      expectedRecordRevision: scene.currentRevision,
    });
    const beforeReveal = await loadStoryTimeline(t.db, IDS.project, { eventId: event.id });
    expect(beforeReveal.selected!.manuscriptPlacements.map((row) => row.recordId)).toEqual([SCENE]);
    expect(beforeReveal.selected!.manuscriptOrder.map((row) => row.recordId)).toEqual([SCENE]);
    expect(beforeReveal.selected!.scenes).toEqual([]);
    expect(beforeReveal.selected!.timeLabel).toBe("");
    expect(beforeReveal.selected!.structuredDate.formatted).toBeNull();

    await linkStoryEventScene(t.db, IDS.project, event.id, IDS.chapter, beforeReveal.selected!.revision);
    const afterReveal = await loadStoryTimeline(t.db, IDS.project, { eventId: event.id });
    expect(afterReveal.selected!.scenes.map((row) => row.recordId)).toEqual([IDS.chapter]);
    expect(afterReveal.selected!.manuscriptPlacements.map((row) => row.recordId)).toEqual([SCENE]);
    expect(afterReveal.selected!.manuscriptOrder.map((row) => row.recordId)).toEqual([IDS.chapter, SCENE]);
  });

  it("lists complete structured dates on the matching calendar day and leaves incomplete dates off", async () => {
    await saveWorldCalendar(t.db, IDS.project, {
      title: "Vale reckoning",
      expectedRevision: 0,
      months: [{ position: 1, name: "Frost", daysInMonth: 30 }],
      eras: [{ position: 1, name: "After Vale", shortLabel: "AV", yearOffset: 0 }],
    });
    const calendar = await loadWorldCalendar(t.db, IDS.project);
    const eraId = calendar!.eras[0]!.id;
    const dated = await createStoryEvent(t.db, IDS.project, {
      title: "Harbor oath",
      structuredDate: { eraId, year: 2, monthPosition: 1, intercalaryPosition: null, day: 7 },
    });
    await createStoryEvent(t.db, IDS.project, {
      title: "Late spring",
      timeLabel: "late spring",
    });
    await createStoryEvent(t.db, IDS.project, {
      title: "Incomplete frost",
      structuredDate: { eraId, year: 2, monthPosition: 1, intercalaryPosition: null, day: null },
    });
    const events = await listStoryEventsForCalendarBrowse(t.db, IDS.project);
    const defs = calendarDefs(calendar);
    const selection = parseCalendarBrowseQuery({ view: "month", era: eraId, year: "2", slot: "month:1" }, defs)!;
    expect(eventsOnCalendarDay(events, selection, 7, defs).map((event) => event.id)).toEqual([dated.id]);
    expect(eventsOnCalendarDay(events, selection, 8, defs)).toEqual([]);
  });
});
