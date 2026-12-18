import { describe, expect, it } from "vitest";
import { createProject, createWorkspace, listSeriesBookProjects } from "@/server/services/projectService";
import { NotFoundError } from "@/server/services/errors";
import { readLegacySeriesMappingPreview } from "@/server/services/seriesMappingPreviewService";
import type { Db } from "@/server/db";
import { createTestDb, createTestDbThrough, type TestDb } from "../helpers";

const LEGACY_CUTOFF = "20261125180000_manuscript_story_anchors";

async function tableCounts(db: Db): Promise<Record<string, number>> {
  const tables = await db.$queryRawUnsafe<Array<{ name: string }>>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  );
  const counts: Record<string, number> = {};
  for (const table of tables) {
    if (!/^[A-Za-z0-9_]+$/.test(table.name)) continue;
    const rows = await db.$queryRawUnsafe<Array<{ n: number | bigint }>>(`SELECT COUNT(*) AS n FROM "${table.name}"`);
    counts[table.name] = Number(rows[0]?.n ?? 0);
  }
  return counts;
}

async function tableNames(db: Db): Promise<string[]> {
  const tables = await db.$queryRawUnsafe<Array<{ name: string }>>(
    "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
  );
  return tables.map((table) => table.name);
}

async function projectRows(db: Db) {
  return db.project.findMany({
    select: {
      id: true,
      workspaceId: true,
      title: true,
      seriesName: true,
      bookName: true,
      assignmentRevision: true,
      trashedAt: true,
    },
    orderBy: { id: "asc" },
  });
}

describe("legacy series mapping preview reads", () => {
  it("previews a database that has no Series tables and does not write", async () => {
    const t = await createTestDbThrough(LEGACY_CUTOFF);
    try {
      expect(await tableNames(t.db)).not.toContain("Series");
      expect(await tableNames(t.db)).not.toContain("SeriesMembership");
      const seeded = await seedHarbor(t);
      const beforeCounts = await tableCounts(t.db);
      const beforeRows = await projectRows(t.db);

      const north = await readLegacySeriesMappingPreview(t.db, seeded.northId);
      const again = await readLegacySeriesMappingPreview(t.db, seeded.northId);
      const south = await readLegacySeriesMappingPreview(t.db, seeded.southId);

      expect(again).toEqual(north);
      expect(north.applied).toBe(false);
      expect(north.workspaceName).toBe("North Press");
      expect(north.proposedGroups.map((group) => group.seriesName)).toEqual(["Harbor", "Harbor ", "harbor"]);
      expect(north.proposedGroups[0].proposedMembers.map((member) => member.projectId)).toEqual([
        seeded.bookA,
        seeded.bookB,
      ]);
      expect(north.proposedGroups[0].inactiveMembers.map((member) => member.projectId)).toEqual([seeded.trashed]);
      expect(north.proposedGroups[0].proposedMembers.every((member) => member.seriesPosition === null)).toBe(true);
      expect(north.standalone.map((member) => member.projectId)).toEqual([seeded.unset, seeded.blank]);
      expect(north.ambiguities[0]).toMatchObject({ kind: "case-and-whitespace" });
      expect(north.preservedProjects.map((row) => row.projectId).sort()).toEqual(
        [seeded.bookA, seeded.bookB, seeded.caseName, seeded.spaced, seeded.trashed, seeded.blank, seeded.unset].sort(),
      );
      expect(north.preservedProjects.find((row) => row.projectId === seeded.bookA)).toMatchObject({
        seriesName: "Harbor",
        bookName: "Book A",
        assignmentRevision: 3,
      });
      expect(south.proposedGroups.map((group) => group.proposedMembers.map((member) => member.projectId))).toEqual([
        [seeded.southBook],
      ]);
      expect(south.preservedProjects.map((row) => row.projectId)).not.toContain(seeded.bookA);

      expect(await projectRows(t.db)).toEqual(beforeRows);
      expect(await tableCounts(t.db)).toEqual(beforeCounts);
      expect(await tableNames(t.db)).not.toContain("Series");
      expect(await listSeriesBookProjects(t.db, seeded.bookA)).toEqual([
        { id: seeded.bookA, title: "North Gate", bookName: "Book A" },
        { id: seeded.bookB, title: "North Lantern", bookName: "Book B" },
      ]);
      await expect(readLegacySeriesMappingPreview(t.db, "wsp_missing")).rejects.toBeInstanceOf(NotFoundError);
    } finally {
      await t.cleanup();
    }
  });

  it("leaves Series and SeriesMembership empty on a migrated disposable database", async () => {
    const t = await createTestDb();
    try {
      expect(await tableNames(t.db)).toEqual(expect.arrayContaining(["Series", "SeriesMembership"]));
      const seeded = await seedHarbor(t);
      const before = await tableCounts(t.db);
      expect(before.Series).toBe(0);
      expect(before.SeriesMembership).toBe(0);

      const preview = await readLegacySeriesMappingPreview(t.db, seeded.northId);
      expect(preview.proposedGroups[0].seriesName).toBe("Harbor");
      expect(preview.applied).toBe(false);

      const after = await tableCounts(t.db);
      expect(after).toEqual(before);
      expect(after.Series).toBe(0);
      expect(after.SeriesMembership).toBe(0);
    } finally {
      await t.cleanup();
    }
  });
});

async function seedHarbor(t: TestDb) {
  const north = await createWorkspace(t.db, { name: "North Press" });
  const south = await createWorkspace(t.db, { name: "South Press" });
  const bookA = await createProject(t.db, { workspaceId: north.id, title: "North Gate", id: "prj_wp2_book_a" });
  const bookB = await createProject(t.db, { workspaceId: north.id, title: "North Lantern", id: "prj_wp2_book_b" });
  const caseName = await createProject(t.db, { workspaceId: north.id, title: "Lower Harbor", id: "prj_wp2_case" });
  const spaced = await createProject(t.db, { workspaceId: north.id, title: "Spaced Harbor", id: "prj_wp2_space" });
  const trashed = await createProject(t.db, { workspaceId: north.id, title: "Shelved Gate", id: "prj_wp2_trashed" });
  const blank = await createProject(t.db, { workspaceId: north.id, title: "Blank Label", id: "prj_wp2_blank" });
  const unset = await createProject(t.db, { workspaceId: north.id, title: "Unset Label", id: "prj_wp2_unset" });
  const southBook = await createProject(t.db, { workspaceId: south.id, title: "South Gate", id: "prj_wp2_south" });

  await t.db.project.update({
    where: { id: bookA.id },
    data: { seriesName: "Harbor", bookName: "Book A", assignmentRevision: 3 },
  });
  await t.db.project.update({
    where: { id: bookB.id },
    data: { seriesName: "Harbor", bookName: "Book B", assignmentRevision: 4 },
  });
  await t.db.project.update({ where: { id: caseName.id }, data: { seriesName: "harbor", bookName: "Book 9" } });
  await t.db.project.update({ where: { id: spaced.id }, data: { seriesName: "Harbor ", bookName: "Book 1" } });
  await t.db.project.update({
    where: { id: trashed.id },
    data: { seriesName: "Harbor", bookName: "Book Z", trashedAt: new Date("2026-01-02T00:00:00.000Z"), assignmentRevision: 8 },
  });
  await t.db.project.update({ where: { id: blank.id }, data: { seriesName: "   ", bookName: "  Gate  " } });
  await t.db.project.update({
    where: { id: southBook.id },
    data: { seriesName: "Harbor", bookName: "Book A", assignmentRevision: 1 },
  });

  return {
    northId: north.id,
    southId: south.id,
    bookA: bookA.id,
    bookB: bookB.id,
    caseName: caseName.id,
    spaced: spaced.id,
    trashed: trashed.id,
    blank: blank.id,
    unset: unset.id,
    southBook: southBook.id,
  };
}
