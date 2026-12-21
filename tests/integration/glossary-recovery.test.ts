import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { sha256Bytes } from "@/domain/json";
import { createTestDb, IDS, seedProject, type TestDb } from "../helpers";
import { backupChecksum, createWorkspaceBackup, restoreWorkspaceBackup, type WorkspaceBackup } from "@/server/services/backupService";
import { createGlossaryTerm } from "@/server/services/glossaryService";
import { newId } from "@/domain/ids";
import { makePng } from "../imageFixtures";

function resign<T extends WorkspaceBackup>(backup: T): T {
  const { checksum: _checksum, ...rest } = backup;
  return { ...rest, checksum: backupChecksum(rest) } as T;
}

describe("glossary recovery", () => {
  let t: TestDb;

  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  });

  afterEach(async () => {
    await t.cleanup();
  });

  it("restores glossary terms with preserved identities", async () => {
    const created = await createGlossaryTerm(t.db, IDS.project, {
      title: "Quay bell",
      term: { definition: "The harbor signal.", citations: [IDS.world] },
    });
    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    expect(backup.records.some((record) => record.type === "glossary_term")).toBe(true);
    const target = await createTestDb();
    try {
      const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      const term = await target.db.record.findUnique({ where: { id: created.record.id } });
      expect(term?.type).toBe("glossary_term");
      expect(term?.title).toBe("Quay bell");
    } finally {
      await target.cleanup();
    }
  });

  it("restores glossary terms and remaps citation identities", async () => {
    const created = await createGlossaryTerm(t.db, IDS.project, {
      title: "Quay bell",
      term: { definition: "The harbor signal.", citations: [IDS.world] },
    });
    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    const target = await createTestDb();
    try {
      const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "remap" });
      expect(restored.ok).toBe(true);
      const terms = await target.db.record.findMany({ where: { type: "glossary_term" } });
      expect(terms).toHaveLength(1);
      expect(terms[0]?.id).not.toBe(created.record.id);
      const fields = JSON.parse(terms[0]!.fields) as { glossaryTerm: { citations: string[] } };
      expect(fields.glossaryTerm.citations[0]).not.toBe(IDS.world);
      const cited = await target.db.record.findUnique({ where: { id: fields.glossaryTerm.citations[0] } });
      expect(cited?.title).toBe("The Salt Guild");
    } finally {
      await target.cleanup();
    }
  });

  it("refuses unauthorized glossary relationship rows before writing", async () => {
    const created = await createGlossaryTerm(t.db, IDS.project, {
      title: "Quay bell",
      term: { definition: "The harbor signal." },
    });
    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    const withLink = resign({
      ...backup,
      recordLinks: [
        ...(backup.recordLinks ?? []),
        {
          id: newId("lnk"),
          projectId: IDS.project,
          fromRecordId: IDS.chapter,
          toRecordId: created.record.id,
          createdAt: new Date().toISOString(),
        },
      ],
      counts: {
        ...backup.counts,
        recordLinks: (backup.counts.recordLinks ?? 0) + 1,
      },
    } as WorkspaceBackup);
    const target = await createTestDb();
    try {
      const refused = await restoreWorkspaceBackup(target.db, withLink, { idStrategy: "preserve" });
      expect(refused.ok).toBe(false);
      expect(await target.db.record.count()).toBe(0);
    } finally {
      await target.cleanup();
    }
  });

  it("refuses glossary board cards, established facts, and map hosts before writing", async () => {
    const created = await createGlossaryTerm(t.db, IDS.project, {
      title: "Quay bell",
      term: { definition: "The harbor signal." },
    });
    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    const now = new Date().toISOString();
    const png = makePng(2, 2);
    const poisoned = resign({
      ...backup,
      boards: [
        ...(backup.boards ?? []),
        { id: "brd_glossary1", projectId: IDS.project, title: "Poison board", templateKey: "blank", createdAt: now, updatedAt: now },
      ],
      boardCards: [
        ...(backup.boardCards ?? []),
        {
          id: "bcd_glossary1",
          boardId: "brd_glossary1",
          projectId: IDS.project,
          kind: "record",
          recordId: created.record.id,
          noteTitle: "",
          noteBody: "",
          x: 0,
          y: 0,
          width: 120,
          height: 80,
          zIndex: 1,
          createdAt: now,
        },
      ],
      establishedFacts: [
        ...(backup.establishedFacts ?? []),
        {
          id: "fct_glossary1",
          projectId: IDS.project,
          subjectRecordId: created.record.id,
          statement: "Should not restore.",
          status: "accepted",
          evidenceKind: "planned",
          createdAt: now,
          updatedAt: now,
        },
      ],
      recordImages: [
        ...(backup.recordImages ?? []),
        {
          id: "img_glossary1",
          projectId: IDS.project,
          recordId: created.record.id,
          name: "host.png",
          originalFilename: "host.png",
          mimeType: "image/png",
          byteSize: png.byteLength,
          width: 2,
          height: 2,
          contentHash: sha256Bytes(png),
          dataBase64: Buffer.from(png).toString("base64"),
          caption: "",
          altText: "Host image",
          position: 0,
          createdAt: now,
          updatedAt: now,
        },
      ],
      worldMaps: [
        ...(backup.worldMaps ?? []),
        {
          id: "wmp_glossary1",
          projectId: IDS.project,
          title: "Poison map",
          imageId: "img_glossary1",
          createdAt: now,
          updatedAt: now,
        },
      ],
      counts: {
        ...backup.counts,
        boards: (backup.counts.boards ?? 0) + 1,
        boardCards: (backup.counts.boardCards ?? 0) + 1,
        establishedFacts: (backup.counts.establishedFacts ?? 0) + 1,
        recordImages: (backup.counts.recordImages ?? 0) + 1,
        worldMaps: (backup.counts.worldMaps ?? 0) + 1,
      },
    } as WorkspaceBackup);
    const target = await createTestDb();
    try {
      const refused = await restoreWorkspaceBackup(target.db, poisoned, { idStrategy: "preserve" });
      expect(refused.ok).toBe(false);
      expect(await target.db.record.count()).toBe(0);
    } finally {
      await target.cleanup();
    }
  });

  it("refuses restore when a glossary term is missing fields.glossaryTerm", async () => {
    const created = await createGlossaryTerm(t.db, IDS.project, {
      title: "Quay bell",
      term: { definition: "The harbor signal." },
    });
    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    const broken = resign({
      ...backup,
      records: backup.records.map((record) => {
        if (record.id !== created.record.id) return record;
        const { glossaryTerm: _payload, ...fields } = record.fields;
        return { ...record, fields };
      }),
      revisions: backup.revisions.map((revision) => {
        if (revision.recordId !== created.record.id) return revision;
        const { glossaryTerm: _payload, ...fields } = revision.fields;
        return { ...revision, fields };
      }),
    });
    const target = await createTestDb();
    try {
      const refused = await restoreWorkspaceBackup(target.db, broken, { idStrategy: "preserve" });
      expect(refused.ok).toBe(false);
      expect(await target.db.record.count()).toBe(0);
    } finally {
      await target.cleanup();
    }
  });

  it("refuses restore when a glossary term uses an unsupported payload version", async () => {
    const created = await createGlossaryTerm(t.db, IDS.project, {
      title: "Quay bell",
      term: { definition: "The harbor signal." },
    });
    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    const broken = resign({
      ...backup,
      records: backup.records.map((record) =>
        record.id === created.record.id
          ? {
              ...record,
              fields: {
                ...record.fields,
                glossaryTerm: {
                  ...(record.fields.glossaryTerm as Record<string, unknown>),
                  version: 2,
                },
              },
            }
          : record,
      ),
      revisions: backup.revisions.map((revision) =>
        revision.recordId === created.record.id
          ? {
              ...revision,
              fields: {
                ...revision.fields,
                glossaryTerm: {
                  ...(revision.fields.glossaryTerm as Record<string, unknown>),
                  version: 2,
                },
              },
            }
          : revision,
      ),
    });
    const target = await createTestDb();
    try {
      const refused = await restoreWorkspaceBackup(target.db, broken, { idStrategy: "preserve" });
      expect(refused.ok).toBe(false);
      expect(await target.db.record.count()).toBe(0);
    } finally {
      await target.cleanup();
    }
  });

  it("refuses restore when glossary citations cannot be remapped", async () => {
    const created = await createGlossaryTerm(t.db, IDS.project, {
      title: "Quay bell",
      term: { definition: "The harbor signal." },
    });
    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    const broken = resign({
      ...backup,
      records: backup.records.map((record) =>
        record.id === created.record.id
          ? {
              ...record,
              fields: {
                ...record.fields,
                glossaryTerm: {
                  ...(record.fields.glossaryTerm as Record<string, unknown>),
                  citations: [1],
                },
              },
            }
          : record,
      ),
    });
    const target = await createTestDb();
    try {
      const refused = await restoreWorkspaceBackup(target.db, broken, { idStrategy: "remap" });
      expect(refused.ok).toBe(false);
      expect(await target.db.record.count()).toBe(0);
    } finally {
      await target.cleanup();
    }
  });
});
