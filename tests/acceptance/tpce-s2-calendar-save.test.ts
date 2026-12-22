import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createStoryEvent } from "@/server/services/storyEventService";
import {
  calendarDefs,
  loadWorldCalendar,
  previewWorldCalendarSave,
  saveWorldCalendar,
} from "@/server/services/worldCalendarService";
import { MutationRejectedError } from "@/server/services/errors";
import { formatStructuredDate, structuredDateFromRow } from "@/world/calendarDate";
import { confirmClearInvalidAfterPreview } from "@/app/projects/[projectId]/world/calendar/calendarSaveConfirm";
import { createTestDb, IDS, seedProject, type TestDb } from "../helpers";

const twoMonths = {
  title: "Vale reckoning",
  months: [
    { position: 1, name: "Frost", daysInMonth: 30 },
    { position: 2, name: "Bloom", daysInMonth: 30 },
  ],
  eras: [{ position: 1, name: "After Vale", shortLabel: "AV", yearOffset: 0 }],
};

describe("TPCE-S2 calendar-save preview", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  });
  afterEach(async () => {
    await t.cleanup();
  });

  it("previews without writing and keeps a still-representable structured date", async () => {
    const created = await saveWorldCalendar(t.db, IDS.project, {
      ...twoMonths,
      expectedRevision: 0,
    });
    const event = await createStoryEvent(t.db, IDS.project, {
      title: "Pact sealed",
      structuredDate: {
        eraId: created.eras[0]!.id,
        year: 4,
        monthPosition: 1,
        intercalaryPosition: null,
        day: 12,
      },
    });
    const renamed = {
      title: "Vale reckoning",
      expectedRevision: created.revision,
      months: [
        { id: created.months[0]!.id, position: 1, name: "Deepfrost", daysInMonth: 30 },
        { id: created.months[1]!.id, position: 2, name: "Bloom", daysInMonth: 30 },
      ],
      eras: [{ id: created.eras[0]!.id, position: 1, name: "After Vale", shortLabel: "AV", yearOffset: 0 }],
    };

    const preview = await previewWorldCalendarSave(t.db, IDS.project, renamed);
    expect(preview.keptCount).toBe(1);
    expect(preview.invalidDates).toEqual([]);
    const unchanged = await loadWorldCalendar(t.db, IDS.project);
    expect(unchanged?.revision).toBe(created.revision);
    expect(unchanged?.months[0]!.name).toBe("Frost");
    const beforeSave = await t.db.storyEvent.findFirstOrThrow({ where: { id: event.id } });
    expect(beforeSave.structDay).toBe(12);
    expect(beforeSave.structEraId).toBe(created.eras[0]!.id);

    const saved = await saveWorldCalendar(t.db, IDS.project, {
      ...renamed,
      previewToken: preview.previewToken,
    });
    expect(saved.months[0]!.name).toBe("Deepfrost");
    expect(saved.months[0]!.id).toBe(created.months[0]!.id);
    expect(saved.eras[0]!.id).toBe(created.eras[0]!.id);
    const kept = await t.db.storyEvent.findFirstOrThrow({ where: { id: event.id } });
    expect(kept.structYear).toBe(4);
    expect(kept.structMonthPosition).toBe(1);
    expect(kept.structDay).toBe(12);
    expect(kept.structEraId).toBe(created.eras[0]!.id);
  });

  it("refuses to clear an invalid structured date until the author confirms", async () => {
    const created = await saveWorldCalendar(t.db, IDS.project, {
      ...twoMonths,
      expectedRevision: 0,
    });
    const keptEvent = await createStoryEvent(t.db, IDS.project, {
      title: "Early thaw",
      structuredDate: { eraId: null, year: 2, monthPosition: 1, intercalaryPosition: null, day: 8 },
    });
    const invalidEvent = await createStoryEvent(t.db, IDS.project, {
      title: "Late frost",
      structuredDate: { eraId: null, year: 2, monthPosition: 1, intercalaryPosition: null, day: 28 },
    });
    const shortened = {
      title: "Vale reckoning",
      expectedRevision: created.revision,
      months: [
        { position: 1, name: "Frost", daysInMonth: 20 },
        { position: 2, name: "Bloom", daysInMonth: 30 },
      ],
      eras: [{ id: created.eras[0]!.id, position: 1, name: "After Vale", shortLabel: "AV", yearOffset: 0 }],
    };

    const preview = await previewWorldCalendarSave(t.db, IDS.project, shortened);
    expect(preview.keptCount).toBe(1);
    expect(preview.invalidDates.map((row) => row.eventId)).toEqual([invalidEvent.id]);
    expect((await loadWorldCalendar(t.db, IDS.project))?.months[0]!.daysInMonth).toBe(30);

    await expect(
      saveWorldCalendar(t.db, IDS.project, { ...shortened, previewToken: preview.previewToken }),
    ).rejects.toBeInstanceOf(MutationRejectedError);
    const refused = await t.db.storyEvent.findFirstOrThrow({ where: { id: invalidEvent.id } });
    expect(refused.structDay).toBe(28);
    expect((await loadWorldCalendar(t.db, IDS.project))?.revision).toBe(created.revision);

    const saved = await saveWorldCalendar(t.db, IDS.project, {
      ...shortened,
      previewToken: preview.previewToken,
      confirmClearInvalidDates: true,
    });
    expect(saved.months[0]!.daysInMonth).toBe(20);
    const cleared = await t.db.storyEvent.findFirstOrThrow({ where: { id: invalidEvent.id } });
    expect(cleared.structYear).toBeNull();
    expect(cleared.structMonthPosition).toBeNull();
    expect(cleared.structDay).toBeNull();
    const kept = await t.db.storyEvent.findFirstOrThrow({ where: { id: keptEvent.id } });
    expect(kept.structDay).toBe(8);
    expect(kept.structMonthPosition).toBe(1);
  });

  it("treats a date on a removed month as invalid and remaps a surviving later month", async () => {
    const created = await saveWorldCalendar(t.db, IDS.project, {
      ...twoMonths,
      expectedRevision: 0,
    });
    const frostEvent = await createStoryEvent(t.db, IDS.project, {
      title: "Frost watch",
      structuredDate: { eraId: null, year: 3, monthPosition: 1, intercalaryPosition: null, day: 12 },
    });
    const bloomEvent = await createStoryEvent(t.db, IDS.project, {
      title: "Bloom fair",
      structuredDate: { eraId: null, year: 3, monthPosition: 2, intercalaryPosition: null, day: 12 },
    });
    const removedFrost = {
      title: "Vale reckoning",
      expectedRevision: created.revision,
      months: [{ id: created.months[1]!.id, position: 1, name: "Bloom", daysInMonth: 30 }],
      eras: [{ id: created.eras[0]!.id, position: 1, name: "After Vale", shortLabel: "AV", yearOffset: 0 }],
    };

    const preview = await previewWorldCalendarSave(t.db, IDS.project, removedFrost);
    expect(preview.keptCount).toBe(1);
    expect(preview.invalidDates.map((row) => row.eventId)).toEqual([frostEvent.id]);
    expect((await t.db.storyEvent.findFirstOrThrow({ where: { id: frostEvent.id } })).structMonthPosition).toBe(1);
    expect((await t.db.storyEvent.findFirstOrThrow({ where: { id: bloomEvent.id } })).structMonthPosition).toBe(2);

    await expect(
      saveWorldCalendar(t.db, IDS.project, { ...removedFrost, previewToken: preview.previewToken }),
    ).rejects.toBeInstanceOf(MutationRejectedError);

    const saved = await saveWorldCalendar(t.db, IDS.project, {
      ...removedFrost,
      previewToken: preview.previewToken,
      confirmClearInvalidDates: true,
    });
    expect(saved.months).toHaveLength(1);
    expect(saved.months[0]!.name).toBe("Bloom");
    const cleared = await t.db.storyEvent.findFirstOrThrow({ where: { id: frostEvent.id } });
    expect(cleared.structMonthPosition).toBeNull();
    expect(cleared.structDay).toBeNull();
    const remapped = await t.db.storyEvent.findFirstOrThrow({ where: { id: bloomEvent.id } });
    expect(remapped.structMonthPosition).toBe(1);
    expect(remapped.structDay).toBe(12);
    expect(formatStructuredDate(structuredDateFromRow(remapped), calendarDefs(saved))).toMatch(/12 Bloom 3/);
  });

  it("treats a date on a removed intercalary period as invalid and remaps a surviving later period", async () => {
    const created = await saveWorldCalendar(t.db, IDS.project, {
      title: "Vale reckoning",
      expectedRevision: 0,
      months: [{ position: 1, name: "Frost", daysInMonth: 30 }],
      intercalaries: [
        { position: 1, name: "Midwinter", days: 2, afterMonthPosition: 0, leapMode: "always" },
        { position: 2, name: "Yearsend", days: 2, afterMonthPosition: 1, leapMode: "always" },
      ],
      eras: [],
    });
    const removedEvent = await createStoryEvent(t.db, IDS.project, {
      title: "Midwinter fire",
      structuredDate: { eraId: null, year: 5, monthPosition: null, intercalaryPosition: 1, day: 1 },
    });
    const keptEvent = await createStoryEvent(t.db, IDS.project, {
      title: "Yearsend watch",
      structuredDate: { eraId: null, year: 5, monthPosition: null, intercalaryPosition: 2, day: 1 },
    });
    const removedFirst = {
      title: "Vale reckoning",
      expectedRevision: created.revision,
      months: [{ id: created.months[0]!.id, position: 1, name: "Frost", daysInMonth: 30 }],
      intercalaries: [
        {
          id: created.intercalaries[1]!.id,
          position: 1,
          name: "Yearsend",
          days: 2,
          afterMonthPosition: 1,
          leapMode: "always" as const,
        },
      ],
      eras: [],
    };

    const preview = await previewWorldCalendarSave(t.db, IDS.project, removedFirst);
    expect(preview.keptCount).toBe(1);
    expect(preview.invalidDates.map((row) => row.eventId)).toEqual([removedEvent.id]);

    await expect(
      saveWorldCalendar(t.db, IDS.project, { ...removedFirst, previewToken: preview.previewToken }),
    ).rejects.toBeInstanceOf(MutationRejectedError);

    const saved = await saveWorldCalendar(t.db, IDS.project, {
      ...removedFirst,
      previewToken: preview.previewToken,
      confirmClearInvalidDates: true,
    });
    expect(saved.intercalaries).toHaveLength(1);
    expect(saved.intercalaries[0]!.name).toBe("Yearsend");
    const cleared = await t.db.storyEvent.findFirstOrThrow({ where: { id: removedEvent.id } });
    expect(cleared.structIntercalaryPosition).toBeNull();
    const remapped = await t.db.storyEvent.findFirstOrThrow({ where: { id: keptEvent.id } });
    expect(remapped.structIntercalaryPosition).toBe(1);
    expect(formatStructuredDate(structuredDateFromRow(remapped), calendarDefs(saved))).toMatch(/Yearsend 5/);
  });

  it("does not retarget an ID-less date when a removed month reuses a position", async () => {
    const created = await saveWorldCalendar(t.db, IDS.project, {
      ...twoMonths,
      expectedRevision: 0,
    });
    const frostEvent = await createStoryEvent(t.db, IDS.project, {
      title: "Frost watch",
      structuredDate: { eraId: null, year: 3, monthPosition: 1, intercalaryPosition: null, day: 12 },
    });
    const bloomEvent = await createStoryEvent(t.db, IDS.project, {
      title: "Bloom fair",
      structuredDate: { eraId: null, year: 3, monthPosition: 2, intercalaryPosition: null, day: 12 },
    });
    const removedFrost = {
      title: "Vale reckoning",
      expectedRevision: created.revision,
      months: [{ position: 1, name: "Bloom", daysInMonth: 30 }],
      eras: [{ position: 1, name: "After Vale", shortLabel: "AV", yearOffset: 0 }],
    };

    const preview = await previewWorldCalendarSave(t.db, IDS.project, removedFrost);
    expect(preview.keptCount).toBe(1);
    expect(preview.invalidDates.map((row) => row.eventId)).toEqual([frostEvent.id]);

    const saved = await saveWorldCalendar(t.db, IDS.project, {
      ...removedFrost,
      previewToken: preview.previewToken,
      confirmClearInvalidDates: true,
    });
    expect(saved.months[0]!.id).toBe(created.months[1]!.id);
    expect(saved.months[0]!.name).toBe("Bloom");
    const cleared = await t.db.storyEvent.findFirstOrThrow({ where: { id: frostEvent.id } });
    expect(cleared.structMonthPosition).toBeNull();
    const remapped = await t.db.storyEvent.findFirstOrThrow({ where: { id: bloomEvent.id } });
    expect(remapped.structMonthPosition).toBe(1);
    expect(formatStructuredDate(structuredDateFromRow(remapped), calendarDefs(saved))).toMatch(/12 Bloom 3/);
  });

  it("does not retarget an ID-less date when a removed intercalary period reuses a position", async () => {
    const created = await saveWorldCalendar(t.db, IDS.project, {
      title: "Vale reckoning",
      expectedRevision: 0,
      months: [{ position: 1, name: "Frost", daysInMonth: 30 }],
      intercalaries: [
        { position: 1, name: "Midwinter", days: 2, afterMonthPosition: 0, leapMode: "always" },
        { position: 2, name: "Yearsend", days: 2, afterMonthPosition: 1, leapMode: "always" },
      ],
      eras: [],
    });
    const removedEvent = await createStoryEvent(t.db, IDS.project, {
      title: "Midwinter fire",
      structuredDate: { eraId: null, year: 5, monthPosition: null, intercalaryPosition: 1, day: 1 },
    });
    const keptEvent = await createStoryEvent(t.db, IDS.project, {
      title: "Yearsend watch",
      structuredDate: { eraId: null, year: 5, monthPosition: null, intercalaryPosition: 2, day: 1 },
    });
    const removedFirst = {
      title: "Vale reckoning",
      expectedRevision: created.revision,
      months: [{ position: 1, name: "Frost", daysInMonth: 30 }],
      intercalaries: [{ position: 1, name: "Yearsend", days: 2, afterMonthPosition: 1, leapMode: "always" as const }],
      eras: [],
    };

    const preview = await previewWorldCalendarSave(t.db, IDS.project, removedFirst);
    expect(preview.keptCount).toBe(1);
    expect(preview.invalidDates.map((row) => row.eventId)).toEqual([removedEvent.id]);

    const saved = await saveWorldCalendar(t.db, IDS.project, {
      ...removedFirst,
      previewToken: preview.previewToken,
      confirmClearInvalidDates: true,
    });
    expect(saved.intercalaries[0]!.id).toBe(created.intercalaries[1]!.id);
    expect(saved.intercalaries[0]!.name).toBe("Yearsend");
    const cleared = await t.db.storyEvent.findFirstOrThrow({ where: { id: removedEvent.id } });
    expect(cleared.structIntercalaryPosition).toBeNull();
    const remapped = await t.db.storyEvent.findFirstOrThrow({ where: { id: keptEvent.id } });
    expect(remapped.structIntercalaryPosition).toBe(1);
    expect(formatStructuredDate(structuredDateFromRow(remapped), calendarDefs(saved))).toMatch(/Yearsend 5/);
  });

  it("keeps month identity after save so a later preview still recognizes surviving dates", async () => {
    const created = await saveWorldCalendar(t.db, IDS.project, {
      ...twoMonths,
      expectedRevision: 0,
    });
    const event = await createStoryEvent(t.db, IDS.project, {
      title: "Pact sealed",
      structuredDate: { eraId: null, year: 4, monthPosition: 1, intercalaryPosition: null, day: 12 },
    });
    const renamed = {
      title: "Vale reckoning",
      expectedRevision: created.revision,
      months: [
        { id: created.months[0]!.id, position: 1, name: "Deepfrost", daysInMonth: 30 },
        { id: created.months[1]!.id, position: 2, name: "Bloom", daysInMonth: 30 },
      ],
      eras: [{ id: created.eras[0]!.id, position: 1, name: "After Vale", shortLabel: "AV", yearOffset: 0 }],
    };
    const firstPreview = await previewWorldCalendarSave(t.db, IDS.project, renamed);
    const saved = await saveWorldCalendar(t.db, IDS.project, {
      ...renamed,
      previewToken: firstPreview.previewToken,
    });
    expect(saved.months.map((month) => month.id)).toEqual(created.months.map((month) => month.id));

    const shortened = {
      title: "Vale reckoning",
      expectedRevision: saved.revision,
      months: [
        { id: created.months[0]!.id, position: 1, name: "Deepfrost", daysInMonth: 20 },
        { id: created.months[1]!.id, position: 2, name: "Bloom", daysInMonth: 30 },
      ],
      eras: [{ id: created.eras[0]!.id, position: 1, name: "After Vale", shortLabel: "AV", yearOffset: 0 }],
    };
    const secondPreview = await previewWorldCalendarSave(t.db, IDS.project, shortened);
    expect(secondPreview.keptCount).toBe(1);
    expect(secondPreview.invalidDates).toEqual([]);
    const kept = await t.db.storyEvent.findFirstOrThrow({ where: { id: event.id } });
    expect(kept.structDay).toBe(12);
    expect(kept.structMonthPosition).toBe(1);
  });

  it("requires a fresh confirmation tick when a later preview arrives", () => {
    expect(confirmClearInvalidAfterPreview("token-a", "token-a", true)).toBe(true);
    expect(confirmClearInvalidAfterPreview("token-a", "token-b", true)).toBe(false);
    expect(confirmClearInvalidAfterPreview("token-a", null, true)).toBe(false);
  });
});
