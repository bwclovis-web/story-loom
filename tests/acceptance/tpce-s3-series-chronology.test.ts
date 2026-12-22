import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import { listSeriesStoryChronology } from "@/server/services/seriesChronologyService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { createStoryEvent, loadStoryTimeline, orderStoryEvents } from "@/server/services/storyEventService";
import { applySeriesTrash, previewTrashSeries } from "@/server/services/seriesTrashService";
import { trashProject } from "@/server/services/trashService";
import { saveWorldCalendar } from "@/server/services/worldCalendarService";
import { WORLD } from "@/ui/labels";
import { createTestDb } from "../helpers";

afterEach(() => {
  vi.unstubAllEnvs();
});

function reader(value: "on" | "") {
  vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, value);
}

describe("TPCE-S3 series chronology listing", () => {
  it("lists confirmed members in resolver order and keeps each book's story order", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Chronology Press" });
      const alpha = await createProject(t.db, { workspaceId: workspace.id, title: "Alpha Manuscript" });
      const zebra = await createProject(t.db, { workspaceId: workspace.id, title: "Zebra Manuscript" });
      const middling = await createProject(t.db, { workspaceId: workspace.id, title: "Middling Manuscript" });
      const yearling = await createProject(t.db, { workspaceId: workspace.id, title: "Yearling Manuscript" });
      const outsider = await createProject(t.db, { workspaceId: workspace.id, title: "Outsider Manuscript" });
      await t.db.project.update({ where: { id: alpha.id }, data: { bookName: "Alpha", seriesName: "Leftover Harbor" } });
      await t.db.project.update({ where: { id: zebra.id }, data: { bookName: "Zebra", seriesName: "Other leftover" } });
      await t.db.project.update({ where: { id: middling.id }, data: { bookName: "Middling", seriesName: "Leftover Harbor" } });
      await t.db.project.update({ where: { id: yearling.id }, data: { bookName: "Yearling", seriesName: "Yearling leftover" } });
      await t.db.project.update({ where: { id: outsider.id }, data: { bookName: "Outsider", seriesName: "Leftover Harbor" } });

      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Confirmed shelf" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: alpha.id, seriesPosition: 2 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: zebra.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: middling.id, seriesPosition: null });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: yearling.id, seriesPosition: 0 });

      const quarrel = await createStoryEvent(t.db, alpha.id, { title: "The quarrel" });
      const fire = await createStoryEvent(t.db, alpha.id, { title: "The fire", planned: true });
      const fireDetail = await loadStoryTimeline(t.db, alpha.id, { eventId: fire.id });
      await orderStoryEvents(t.db, alpha.id, {
        eventId: fire.id,
        otherEventId: quarrel.id,
        direction: "before",
        expectedRevision: fireDetail.selected!.revision,
      });

      await saveWorldCalendar(t.db, zebra.id, {
        title: "Vale reckoning",
        expectedRevision: 0,
        months: [{ position: 1, name: "Frost", daysInMonth: 30 }],
        eras: [],
      });
      const planned = await createStoryEvent(t.db, zebra.id, { title: "Planned siege", planned: true, timeLabel: "" });
      const dawn = await createStoryEvent(t.db, zebra.id, { title: "Dawn watch", timeLabel: "At dawn" });
      const pact = await createStoryEvent(t.db, zebra.id, {
        title: "The pact",
        timeLabel: "Noon",
        structuredDate: { eraId: null, year: 10, monthPosition: 1, intercalaryPosition: null, day: 5 },
      });
      const outsiderEvent = await createStoryEvent(t.db, outsider.id, { title: "Outsider event" });
      const beforeIds = (await t.db.storyEvent.findMany({ select: { id: true } })).map((row) => row.id).sort();

      reader("on");
      const siblings = await listSeriesBookProjects(t.db, alpha.id);
      const listing = await listSeriesStoryChronology(t.db, alpha.id);
      const afterIds = (await t.db.storyEvent.findMany({ select: { id: true } })).map((row) => row.id).sort();

      expect(afterIds).toEqual(beforeIds);
      expect(listing.confirmedMembership).toBe(true);
      expect(listing.membershipBasis).toBe("confirmed");
      expect(listing.books.map((book) => book.projectId)).toEqual(siblings.map((book) => book.id));
      expect(listing.books.map((book) => book.bookName)).toEqual(["Alpha", "Middling", "Yearling", "Zebra"]);
      expect(listing.books.map((book) => book.seriesOrder)).toEqual([2, null, 0, 1]);
      expect(listing.books.map((book) => book.seriesOrderKind)).toEqual(["valid", "unpositioned", "invalid", "valid"]);
      expect(listing.books.map((book) => book.projectId)).not.toContain(outsider.id);

      const alphaBook = listing.books[0]!;
      expect(alphaBook.events.map((event) => event.title)).toEqual(["The fire", "The quarrel"]);
      expect(alphaBook.events.map((event) => event.id)).toEqual([fire.id, quarrel.id]);
      expect(alphaBook.events[0]).toMatchObject({
        projectId: alpha.id,
        planned: true,
        timeUnknown: true,
        undated: true,
      });

      const zebraBook = listing.books[3]!;
      const byTitle = new Map(zebraBook.events.map((event) => [event.title, event]));
      expect(byTitle.get("Planned siege")).toMatchObject({
        id: planned.id,
        projectId: zebra.id,
        planned: true,
        timeUnknown: true,
        undated: true,
        structuredTime: null,
      });
      expect(byTitle.get("Dawn watch")).toMatchObject({
        id: dawn.id,
        planned: false,
        timeUnknown: false,
        undated: true,
        timeLabel: "At dawn",
        structuredTime: null,
      });
      expect(byTitle.get("The pact")).toMatchObject({
        id: pact.id,
        planned: false,
        timeUnknown: false,
        undated: false,
        timeLabel: "Noon",
        structuredTime: "5 Frost 10",
      });
      expect(listing.books.flatMap((book) => book.events.map((event) => event.id))).not.toContain(outsiderEvent.id);
    } finally {
      await t.cleanup();
    }
  });

  it("does not list a standalone book or a leftover series name as series chronology", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Standalone Press" });
      const alone = await createProject(t.db, { workspaceId: workspace.id, title: "Standalone Book" });
      const labeled = await createProject(t.db, { workspaceId: workspace.id, title: "Labeled Neighbor" });
      await t.db.project.update({
        where: { id: alone.id },
        data: { seriesName: "Leftover Harbor", bookName: "Alone" },
      });
      await t.db.project.update({
        where: { id: labeled.id },
        data: { seriesName: "Leftover Harbor", bookName: "Neighbor" },
      });
      await createStoryEvent(t.db, alone.id, { title: "Alone event" });
      await createStoryEvent(t.db, labeled.id, { title: "Neighbor event" });

      reader("on");
      expect(await listSeriesBookProjects(t.db, alone.id)).toEqual([]);
      const listing = await listSeriesStoryChronology(t.db, alone.id);
      expect(listing).toEqual({ confirmedMembership: false, membershipBasis: "none", books: [] });
    } finally {
      await t.cleanup();
    }
  });

  it("omits trashed books and a trashed series", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Trash Press" });
      const home = await createProject(t.db, { workspaceId: workspace.id, title: "Live Home" });
      const sibling = await createProject(t.db, { workspaceId: workspace.id, title: "Live Sibling" });
      const doomed = await createProject(t.db, { workspaceId: workspace.id, title: "Soon Trashed" });
      await t.db.project.update({ where: { id: home.id }, data: { bookName: "Home" } });
      await t.db.project.update({ where: { id: sibling.id }, data: { bookName: "Sibling" } });
      await t.db.project.update({ where: { id: doomed.id }, data: { bookName: "Doomed" } });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Live shelf" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: home.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: sibling.id, seriesPosition: 2 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: doomed.id, seriesPosition: 3 });
      const homeEvent = await createStoryEvent(t.db, home.id, { title: "Home event" });
      const siblingEvent = await createStoryEvent(t.db, sibling.id, { title: "Sibling event" });
      const doomedEvent = await createStoryEvent(t.db, doomed.id, { title: "Doomed event" });

      reader("on");
      await trashProject(t.db, { projectId: doomed.id, actor: "author" });
      const afterBookTrash = await listSeriesStoryChronology(t.db, home.id);
      expect(afterBookTrash.books.map((book) => book.projectId).sort()).toEqual([home.id, sibling.id].sort());
      const visible = afterBookTrash.books.flatMap((book) => book.events.map((event) => event.id));
      expect(visible).toEqual(expect.arrayContaining([homeEvent.id, siblingEvent.id]));
      expect(visible).not.toContain(doomedEvent.id);

      const preview = await previewTrashSeries(t.db, { workspaceId: workspace.id, seriesId: series.id });
      expect(preview.status).toBe("ready");
      if (preview.status !== "ready") throw new Error("preview");
      await applySeriesTrash(t.db, {
        operation: "trash",
        workspaceId: workspace.id,
        seriesId: series.id,
        previewToken: preview.preview.previewToken,
        confirmed: true,
      });
      const afterSeriesTrash = await listSeriesStoryChronology(t.db, home.id);
      expect(afterSeriesTrash).toEqual({ confirmedMembership: false, membershipBasis: "none", books: [] });
    } finally {
      await t.cleanup();
    }
  });

  it("follows the sibling resolver when the membership reader is off", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { name: "Label Press" });
      const home = await createProject(t.db, { workspaceId: workspace.id, title: "Label Home" });
      const match = await createProject(t.db, { workspaceId: workspace.id, title: "Label Match" });
      const other = await createProject(t.db, { workspaceId: workspace.id, title: "Other Label" });
      await t.db.project.update({ where: { id: home.id }, data: { seriesName: "Shared label", bookName: "Home" } });
      await t.db.project.update({ where: { id: match.id }, data: { seriesName: "Shared label", bookName: "Match" } });
      await t.db.project.update({ where: { id: other.id }, data: { seriesName: "Different label", bookName: "Other" } });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Unconfirmed shelf" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: other.id, seriesPosition: 1 });
      await createStoryEvent(t.db, home.id, { title: "Home label event" });
      await createStoryEvent(t.db, match.id, { title: "Match label event" });
      await createStoryEvent(t.db, other.id, { title: "Other label event" });

      reader("");
      const siblings = await listSeriesBookProjects(t.db, home.id);
      const listing = await listSeriesStoryChronology(t.db, home.id);
      expect(listing.confirmedMembership).toBe(false);
      expect(listing.membershipBasis).toBe("legacy-label");
      expect(listing.books.map((book) => book.projectId)).toEqual(siblings.map((book) => book.id));
      expect(listing.books.map((book) => book.projectId)).toEqual([home.id, match.id]);
      expect(listing.books.map((book) => book.seriesOrderKind)).toEqual(["unpositioned", "unpositioned"]);
      expect(listing.books.flatMap((book) => book.events.map((event) => event.title)).sort()).toEqual([
        "Home label event",
        "Match label event",
      ]);
    } finally {
      await t.cleanup();
    }
  });

  it("hosts the listing on the nested chronology page and leaves the timeline filters and series overview alone", () => {
    const root = path.resolve(__dirname, "../..");
    const chronology = readFileSync(
      path.join(root, "src/app/projects/[projectId]/world/events/chronology/page.tsx"),
      "utf8",
    );
    const list = readFileSync(
      path.join(root, "src/app/projects/[projectId]/world/events/chronology/SeriesChronologyList.tsx"),
      "utf8",
    );
    const timelinePage = readFileSync(
      path.join(root, "src/app/projects/[projectId]/world/events/page.tsx"),
      "utf8",
    );
    const timeline = readFileSync(
      path.join(root, "src/app/projects/[projectId]/world/events/EventTimeline.tsx"),
      "utf8",
    );
    const seriesOverview = readFileSync(
      path.join(root, "src/app/(site)/workspaces/[workspaceId]/series/[seriesId]/page.tsx"),
      "utf8",
    );
    expect(chronology).toContain("WorldToolHeader");
    expect(chronology).toContain('worldSurfaceCrumbs(projectId, "events", WORLD.seriesChronology)');
    expect(chronology).not.toContain("<h1");
    expect(list).toContain("WORLD.plannedEvent");
    expect(list).toContain("WORLD.timeUnknown");
    expect(list).toContain("WORLD.undatedEvent");
    expect(list).toContain("seriesChronologySeriesOrder");
    expect(timelinePage).toContain("/world/events/chronology");
    expect(timeline).not.toContain("chronology");
    expect(seriesOverview).not.toContain("seriesChronology");
    expect(WORLD.seriesChronologySeriesOrder(2)).toBe("Series order 2, not story chronology.");
    expect(WORLD.undatedEvent).toBe("Undated");
    expect(WORLD.timeUnknown).toBe("Time unknown");
    expect(WORLD.plannedEvent).toBe("Planned");
  });
});
