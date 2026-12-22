import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AssistantProvider } from "@/assistant/provider";
import {
  CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE,
  CHARACTER_DEVELOPMENT_UNSUPPORTED_MESSAGE,
  CHARACTER_DEVELOPMENT_VERSION,
  emptyCharacterDevelopment,
  readCharacterDevelopment,
  withCharacterDevelopment,
  type KnowledgeItem,
} from "@/domain/characterDevelopment";
import {
  applyCharacterAnalysisDecisions,
  getCharacterAnalysis,
  prepareCharacterAnalysis,
  runCharacterAnalysis,
  saveCharacterAnalysisDecision,
} from "@/server/services/characterAnalysisService";
import { saveCharacterDevelopment } from "@/server/services/characterDevelopmentService";
import { applyChangePackage } from "@/server/services/changePackageService";
import {
  applyCharacterDossierUpgrade,
  previewCharacterDossierUpgrade,
} from "@/server/services/characterDossierUpgradeService";
import { exportContextBundle } from "@/server/services/contextExportService";
import { buildReferencesPdf } from "@/server/services/pdfExportService";
import {
  buildReferencesDocx,
  buildReferencesEpub,
  buildReferencesMarkdownBundle,
  buildReferencesWikiZip,
} from "@/server/services/worldBibleExport";
import { buildWorldPortalZip } from "@/server/services/worldPortalExport";
import { MutationRejectedError } from "@/server/services/errors";
import type { JsonObject } from "@/domain/json";
import { createRecord, getRecord, updateRecord } from "@/server/services/recordService";
import { createTestDb, IDS, makePackage, seedProject, type TestDb } from "../helpers";
import { readFileSync } from "node:fs";
import path from "node:path";

const UPGRADE_FIXTURE = readFileSync(path.join(__dirname, "..", "fixtures", "character-dossier-upgrade.md"), "utf8");

const runtime = {
  configured: true,
  model: "test-model",
  limits: {
    maxInputChars: 600_000,
    maxOutputTokens: 2_000,
    analysisOutputTokens: 2_000,
    maxRequestsPerHour: 30,
    monthlyTokenCap: 3_000_000,
    requestTimeoutSeconds: 30,
    maxToolCalls: 0,
    maxToolRounds: 0,
    maxToolResultChars: 1_000,
  },
};

function knowledge(partial: Partial<KnowledgeItem> & Pick<KnowledgeItem, "id" | "statement">): KnowledgeItem {
  return {
    kind: "knowledge",
    approval: "approved",
    planned: false,
    bookProjectId: IDS.project,
    fromStoryEventId: null,
    untilStoryEventId: null,
    sceneRecordId: null,
    holder: "character",
    aiVisibility: "include",
    establishedFactId: null,
    provenance: { origin: "author", note: "" },
    ...partial,
  };
}

function findingPayload(chapterId: string, excerpt: string) {
  return {
    findings: [
      {
        action: "motivations",
        observation: "Mara checks the ledger daily.",
        supportingEvidence: [excerpt],
        sourceRefs: [{ recordId: chapterId, excerpt, occurrence: 1, kind: "manuscript" }],
        characterRecordId: IDS.dossier,
        characterName: "Mara Venn",
        storyLocation: {
          bookProjectId: IDS.project,
          bookLabel: "Test novel",
          chapterRecordId: chapterId,
          chapterTitle: "Chapter 1",
          sceneRecordId: "",
          sceneTitle: "",
          storyEventId: "",
          storyPositionLabel: "Chapter 1",
        },
        reasoning: "Habitual checking supports a duty-driven motivation.",
        uncertain: false,
        uncertaintyNote: "",
        suggestedAction: {
          kind: "profile_field",
          targetPath: "psychology.coreMotivation",
          value: "Keep the ledger accurate",
          reviewCheck: "",
        },
        planComparison: "completed_milestone",
        deliberateChoiceAssessment: "unclear",
      },
    ],
  };
}

function provider(payload: object): AssistantProvider {
  return {
    async *stream() {},
    async structured() {
      return {
        status: "complete" as const,
        text: JSON.stringify(payload),
        usage: { inputTokens: 10, outputTokens: 8, totalTokens: 18 },
      };
    },
  };
}

async function storeOverlay(
  t: TestDb,
  overlay: JsonObject,
  recordId: string = IDS.dossier,
): Promise<{ revision: number; fieldsJson: string }> {
  const current = await getRecord(t.db, IDS.project, recordId);
  const fields = { ...current.fields, characterDevelopment: overlay };
  if (overlay.version !== 1) {
    const sqlite = new Database(t.file);
    try {
      sqlite.prepare("UPDATE Record SET fields = ? WHERE id = ?").run(JSON.stringify(fields), recordId);
    } finally {
      sqlite.close();
    }
  } else {
    await updateRecord(t.db, IDS.project, {
      recordId,
      expectedRevision: current.currentRevision,
      fields,
    });
  }
  const stored = await getRecord(t.db, IDS.project, recordId);
  return { revision: stored.currentRevision, fieldsJson: JSON.stringify(stored.fields.characterDevelopment) };
}

const UNMATCHED_OVERLAY = {
  version: 1,
  knowledge: [
    {
      id: "short",
      kind: "knowledge",
      statement: "Knows the quay office",
      persistMode: "later_books",
    },
  ],
};

const POINT_POLICY = { mode: "point" as const, approvedOnly: false };

describe("character development preserve-or-refuse writers", () => {
  let t: TestDb;

  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  });

  afterEach(async () => {
    await t.cleanup();
  });

  it("keeps unknown nested knowledge keys when saving an unrelated profile field", async () => {
    expect(CHARACTER_DEVELOPMENT_VERSION).toBe(1);
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [knowledge({ id: "know_keep_01", statement: "Knows the quay office" })];
    const seeded = withCharacterDevelopment({}, profile);
    const blob = seeded.characterDevelopment as Record<string, unknown>;
    blob.knowledge = [
      {
        ...((blob.knowledge as Record<string, unknown>[])[0] ?? {}),
        persistMode: "later_books",
        persistBookProjectIds: ["prj_named_book"],
      },
    ];
    const before = await storeOverlay(t, blob as JsonObject);
    profile.psychology.coreDesire = "to keep the record";
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: before.revision,
      profile,
    });
    const after = await getRecord(t.db, IDS.project, IDS.dossier);
    const saved = after.fields.characterDevelopment as Record<string, unknown>;
    const item = (saved.knowledge as Record<string, unknown>[])[0];
    expect(saved.version).toBe(1);
    expect(item?.persistMode).toBe("later_books");
    expect(item?.persistBookProjectIds).toEqual(["prj_named_book"]);
    expect(readCharacterDevelopment(after.fields).profile.psychology.coreDesire).toBe("to keep the record");
    expect(saved).not.toHaveProperty("acquisitionHistory");
  });

  it("lets a later save change stored persistMode and persistBookProjectIds", async () => {
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [
      knowledge({
        id: "know_keep_01",
        statement: "Knows the quay office",
        persistMode: "later_books",
        persistBookProjectIds: ["prj_named_book"],
      }),
    ];
    const before = await storeOverlay(t, withCharacterDevelopment({}, profile).characterDevelopment as JsonObject);
    profile.knowledge[0] = {
      ...profile.knowledge[0]!,
      persistMode: "named_books",
      persistBookProjectIds: ["prj_named_book", "prj_other_book"],
    };
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: before.revision,
      profile,
    });
    const after = await getRecord(t.db, IDS.project, IDS.dossier);
    const item = ((after.fields.characterDevelopment as Record<string, unknown>).knowledge as Record<string, unknown>[])[0];
    expect(item?.persistMode).toBe("named_books");
    expect(item?.persistBookProjectIds).toEqual(["prj_named_book", "prj_other_book"]);
  });

  it("refuses save when nested knowledge keys cannot be matched, and leaves the overlay unchanged", async () => {
    const overlay = {
      version: 1,
      knowledge: [
        {
          id: "short",
          kind: "knowledge",
          statement: "Knows the quay office",
          persistMode: "later_books",
        },
      ],
    };
    const before = await storeOverlay(t, overlay);
    const profile = readCharacterDevelopment({ characterDevelopment: overlay }).profile;
    profile.psychology.coreDesire = "to keep the record";
    await expect(
      saveCharacterDevelopment(t.db, IDS.project, {
        recordId: IDS.dossier,
        expectedRevision: before.revision,
        profile,
      }),
    ).rejects.toBeInstanceOf(MutationRejectedError);
    const after = await getRecord(t.db, IDS.project, IDS.dossier);
    expect(JSON.stringify(after.fields.characterDevelopment)).toBe(before.fieldsJson);
    expect(after.currentRevision).toBe(before.revision);
    await expect(
      saveCharacterDevelopment(t.db, IDS.project, {
        recordId: IDS.dossier,
        expectedRevision: before.revision,
        profile,
      }),
    ).rejects.toThrow(CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE);
  });

  it("refuses analysis apply on an unsupported stored version and leaves the overlay unchanged", async () => {
    const overlay = {
      version: 9,
      knowledge: [{ id: "know_keep_01", kind: "knowledge", statement: "Knows the quay office", persistMode: "later_books" }],
      psychology: { coreMotivation: "Keep the archive sealed" },
    };
    const before = await storeOverlay(t, overlay);
    const excerpt = "she had checked it every morning";
    const prep = await prepareCharacterAnalysis(t.db, runtime, {
      projectId: IDS.project,
      characterRecordIds: [IDS.dossier],
      scopeKind: "chapter",
      scopeSpec: { chapterRecordId: IDS.chapter },
      actions: ["motivations"],
    });
    const run = await runCharacterAnalysis(
      t.db,
      provider(findingPayload(IDS.chapter, excerpt)),
      prep,
      new AbortController().signal,
    );
    await saveCharacterAnalysisDecision(t.db, IDS.project, run.id, run.findings[0]!.id, { action: "accept" });
    const applied = await applyCharacterAnalysisDecisions(t.db, IDS.project, run.id, run.contentHash);
    expect(applied.outcome.status).toBe("rejected");
    if (applied.outcome.status === "rejected") {
      expect(applied.outcome.issues[0]?.message).toBe(CHARACTER_DEVELOPMENT_UNSUPPORTED_MESSAGE);
    }
    expect(applied.run.status).toBe("proposed");
    expect(applied.run.errorCode).toBe("apply_rejected");
    expect(applied.run.errorMessage).toBe(CHARACTER_DEVELOPMENT_UNSUPPORTED_MESSAGE);
    const after = await getRecord(t.db, IDS.project, IDS.dossier);
    expect(JSON.stringify(after.fields.characterDevelopment)).toBe(before.fieldsJson);
    expect(after.currentRevision).toBe(before.revision);
    expect((after.fields.characterDevelopment as Record<string, unknown>).version).toBe(9);
  });

  it("preserves nested knowledge keys when analysis apply rewrites a version 1 overlay", async () => {
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [knowledge({ id: "know_keep_01", statement: "Knows the quay office" })];
    const seeded = withCharacterDevelopment({}, profile);
    const blob = seeded.characterDevelopment as Record<string, unknown>;
    blob.knowledge = [
      {
        ...((blob.knowledge as Record<string, unknown>[])[0] ?? {}),
        persistMode: "later_books",
      },
    ];
    await storeOverlay(t, blob as JsonObject);
    const excerpt = "she had checked it every morning";
    const prep = await prepareCharacterAnalysis(t.db, runtime, {
      projectId: IDS.project,
      characterRecordIds: [IDS.dossier],
      scopeKind: "chapter",
      scopeSpec: { chapterRecordId: IDS.chapter },
      actions: ["motivations"],
    });
    const run = await runCharacterAnalysis(
      t.db,
      provider(findingPayload(IDS.chapter, excerpt)),
      prep,
      new AbortController().signal,
    );
    await saveCharacterAnalysisDecision(t.db, IDS.project, run.id, run.findings[0]!.id, { action: "accept" });
    const applied = await applyCharacterAnalysisDecisions(t.db, IDS.project, run.id, run.contentHash);
    expect(applied.outcome.status === "applied" || applied.outcome.status === "already_applied").toBe(true);
    const after = await getRecord(t.db, IDS.project, IDS.dossier);
    const saved = after.fields.characterDevelopment as Record<string, unknown>;
    const item = (saved.knowledge as Record<string, unknown>[])[0];
    expect(saved.version).toBe(1);
    expect(item?.persistMode).toBe("later_books");
    expect(readCharacterDevelopment(after.fields).profile.psychology.coreMotivation).toContain("ledger");
  });

  it("refuses analysis apply when nested-key preservation cannot be established", async () => {
    const overlay = {
      version: 1,
      knowledge: [
        {
          id: "short",
          kind: "knowledge",
          statement: "Knows the quay office",
          persistMode: "later_books",
        },
      ],
    };
    const before = await storeOverlay(t, overlay);
    const excerpt = "she had checked it every morning";
    const prep = await prepareCharacterAnalysis(t.db, runtime, {
      projectId: IDS.project,
      characterRecordIds: [IDS.dossier],
      scopeKind: "chapter",
      scopeSpec: { chapterRecordId: IDS.chapter },
      actions: ["motivations"],
    });
    const run = await runCharacterAnalysis(
      t.db,
      provider(findingPayload(IDS.chapter, excerpt)),
      prep,
      new AbortController().signal,
    );
    await saveCharacterAnalysisDecision(t.db, IDS.project, run.id, run.findings[0]!.id, { action: "accept" });
    const applied = await applyCharacterAnalysisDecisions(t.db, IDS.project, run.id, run.contentHash);
    expect(applied.outcome.status).toBe("rejected");
    if (applied.outcome.status === "rejected") {
      expect(applied.outcome.issues[0]?.message).toBe(CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE);
    }
    expect(applied.run.status).toBe("proposed");
    expect(applied.run.errorCode).toBe("apply_rejected");
    expect(applied.run.errorMessage).toBe(CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE);
    const after = await getRecord(t.db, IDS.project, IDS.dossier);
    expect(JSON.stringify(after.fields.characterDevelopment)).toBe(before.fieldsJson);
    expect(after.currentRevision).toBe(before.revision);
  });

  it("refuses a change-package rewrite that would drop nested keys, and leaves the overlay unchanged", async () => {
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [knowledge({ id: "know_keep_01", statement: "Knows the quay office" })];
    const seeded = withCharacterDevelopment({}, profile);
    const blob = seeded.characterDevelopment as Record<string, unknown>;
    blob.knowledge = [
      {
        ...((blob.knowledge as Record<string, unknown>[])[0] ?? {}),
        persistMode: "later_books",
      },
    ];
    const before = await storeOverlay(t, blob as JsonObject);
    const stripped = withCharacterDevelopment({}, profile).characterDevelopment as JsonObject;
    const refused = await applyChangePackage(
      t.db,
      makePackage({
        packageId: "pkg_strip_nested_keys",
        operations: [
          {
            op: "update_record",
            recordId: IDS.dossier,
            expectedRevision: before.revision,
            changes: { fields: { set: { characterDevelopment: stripped } } },
          },
        ],
      }),
      { projectId: IDS.project },
    );
    expect(refused.status).toBe("rejected");
    if (refused.status === "rejected") {
      expect(refused.issues[0]?.message).toBe(CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE);
    }
    const unchanged = await getRecord(t.db, IDS.project, IDS.dossier);
    expect(JSON.stringify(unchanged.fields.characterDevelopment)).toBe(before.fieldsJson);
    expect(unchanged.currentRevision).toBe(before.revision);

    const preserved = await applyChangePackage(
      t.db,
      makePackage({
        packageId: "pkg_keep_nested_keys",
        operations: [
          {
            op: "update_record",
            recordId: IDS.dossier,
            expectedRevision: before.revision,
            changes: {
              fields: {
                set: {
                  characterDevelopment: {
                    ...(blob as JsonObject),
                    psychology: { coreDesire: "to keep the record" },
                  },
                },
              },
            },
          },
        ],
      }),
      { projectId: IDS.project },
    );
    expect(preserved.status).toBe("applied");
    const after = await getRecord(t.db, IDS.project, IDS.dossier);
    const item = ((after.fields.characterDevelopment as Record<string, unknown>).knowledge as Record<string, unknown>[])[0];
    expect(item?.persistMode).toBe("later_books");
  });

  it("refuses a change-package rewrite of an unsupported stored version and leaves it unchanged", async () => {
    const overlay = {
      version: 9,
      knowledge: [{ id: "know_keep_01", kind: "knowledge", statement: "Knows the quay office", persistMode: "later_books" }],
    };
    const before = await storeOverlay(t, overlay);
    const refused = await applyChangePackage(
      t.db,
      makePackage({
        packageId: "pkg_unsupported_overlay",
        operations: [
          {
            op: "update_record",
            recordId: IDS.dossier,
            expectedRevision: before.revision,
            changes: { fields: { set: { characterDevelopment: { version: 1, knowledge: [] } } } },
          },
        ],
      }),
      { projectId: IDS.project },
    );
    expect(refused.status).toBe("rejected");
    if (refused.status === "rejected") {
      expect(refused.issues[0]?.message).toBe(CHARACTER_DEVELOPMENT_UNSUPPORTED_MESSAGE);
    }
    const after = await getRecord(t.db, IDS.project, IDS.dossier);
    expect(JSON.stringify(after.fields.characterDevelopment)).toBe(before.fieldsJson);
    expect((after.fields.characterDevelopment as Record<string, unknown>).version).toBe(9);
  });

  it("preserves nested keys on upgrade rewrite and refuses when they cannot be matched", async () => {
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: 1,
      body: UPGRADE_FIXTURE,
    });
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [knowledge({ id: "know_keep_01", statement: "Knows the quay office" })];
    const seeded = withCharacterDevelopment({}, profile);
    const blob = seeded.characterDevelopment as Record<string, unknown>;
    blob.knowledge = [
      {
        ...((blob.knowledge as Record<string, unknown>[])[0] ?? {}),
        persistMode: "later_books",
      },
    ];
    await storeOverlay(t, blob as JsonObject);
    const preview = await previewCharacterDossierUpgrade(t.db, IDS.project, IDS.dossier);
    const appearance = preview.analysis.items.find((item) => item.fieldPath === "foundation.appearance")!;
    const applied = await applyCharacterDossierUpgrade(t.db, IDS.project, {
      recordId: IDS.dossier,
      previewToken: preview.previewToken,
      decisions: preview.analysis.items.map((item) => ({
        itemId: item.id,
        decision: item.id === appearance.id ? ("accept" as const) : ("defer" as const),
      })),
    });
    expect(applied.status).toBe("applied");
    const after = await getRecord(t.db, IDS.project, IDS.dossier);
    const item = ((after.fields.characterDevelopment as Record<string, unknown>).knowledge as Record<string, unknown>[])[0];
    expect(item?.persistMode).toBe("later_books");
    expect(readCharacterDevelopment(after.fields).profile.foundation.appearance).toContain("Salt-grey cloak");
  });

  it("refuses an upgrade rewrite when nested-key preservation cannot be established", async () => {
    await updateRecord(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: 1,
      body: UPGRADE_FIXTURE,
    });
    const unmatched = {
      version: 1,
      knowledge: [
        {
          id: "short",
          kind: "knowledge",
          statement: "Knows the quay office",
          persistMode: "later_books",
        },
      ],
    };
    const beforeRefuse = await storeOverlay(t, unmatched);
    const refusePreview = await previewCharacterDossierUpgrade(t.db, IDS.project, IDS.dossier);
    const refuseAppearance = refusePreview.analysis.items.find((entry) => entry.fieldPath === "foundation.appearance")!;
    await expect(
      applyCharacterDossierUpgrade(t.db, IDS.project, {
        recordId: IDS.dossier,
        previewToken: refusePreview.previewToken,
        decisions: refusePreview.analysis.items.map((entry) => ({
          itemId: entry.id,
          decision: entry.id === refuseAppearance.id ? ("accept" as const) : ("defer" as const),
        })),
      }),
    ).rejects.toThrow(CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE);
    const refused = await getRecord(t.db, IDS.project, IDS.dossier);
    expect(JSON.stringify(refused.fields.characterDevelopment)).toBe(beforeRefuse.fieldsJson);
    expect(refused.currentRevision).toBe(beforeRefuse.revision);
  });

  it("refuses a redacted context export when nested-key preservation cannot be established", async () => {
    const overlay = {
      version: 1,
      knowledge: [
        {
          id: "short",
          kind: "knowledge",
          statement: "Knows the quay office",
          persistMode: "later_books",
        },
      ],
    };
    const before = await storeOverlay(t, overlay);
    await expect(
      exportContextBundle(t.db, IDS.project, {
        recordIds: [IDS.dossier],
        redactCharacterSpoilers: true,
        characterMode: "drafting",
      }),
    ).rejects.toThrow(CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE);
    const after = await getRecord(t.db, IDS.project, IDS.dossier);
    expect(JSON.stringify(after.fields.characterDevelopment)).toBe(before.fieldsJson);
  });

  it("refuses point-scoped world-bible and portal exports when nested-key preservation cannot be established", async () => {
    const before = await storeOverlay(t, UNMATCHED_OVERLAY);
    const selection = { recordIds: [IDS.dossier] };
    await expect(buildReferencesMarkdownBundle(t.db, IDS.project, selection, POINT_POLICY)).rejects.toThrow(
      CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE,
    );
    await expect(buildReferencesWikiZip(t.db, IDS.project, selection, POINT_POLICY)).rejects.toThrow(
      CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE,
    );
    await expect(buildReferencesDocx(t.db, IDS.project, selection, POINT_POLICY)).rejects.toThrow(
      CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE,
    );
    await expect(buildReferencesEpub(t.db, IDS.project, selection, POINT_POLICY)).rejects.toThrow(
      CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE,
    );
    await expect(buildReferencesPdf(t.db, IDS.project, selection, POINT_POLICY)).rejects.toThrow(
      CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE,
    );
    await expect(
      buildWorldPortalZip(t.db, IDS.project, { mode: "publicSafe", selection }),
    ).rejects.toThrow(CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE);
    const after = await getRecord(t.db, IDS.project, IDS.dossier);
    expect(JSON.stringify(after.fields.characterDevelopment)).toBe(before.fieldsJson);
    expect(after.currentRevision).toBe(before.revision);
  });

  it("preflights a later unmatched character and refuses before writing the first character", async () => {
    const secondId = "rec_test_second_char";
    await createRecord(t.db, IDS.project, {
      recordId: secondId,
      type: "character_dossier",
      title: "Corin Vale",
      body: "Harbour watch.",
      authorityStatus: "approved",
    });
    const firstBefore = await getRecord(t.db, IDS.project, IDS.dossier);
    const secondBefore = await storeOverlay(t, UNMATCHED_OVERLAY, secondId);
    const excerpt = "she had checked it every morning";
    const prep = await prepareCharacterAnalysis(t.db, runtime, {
      projectId: IDS.project,
      characterRecordIds: [IDS.dossier, secondId],
      scopeKind: "chapter",
      scopeSpec: { chapterRecordId: IDS.chapter },
      actions: ["motivations"],
    });
    const twoFindings = {
      findings: [
        ...findingPayload(IDS.chapter, excerpt).findings,
        {
          ...findingPayload(IDS.chapter, excerpt).findings[0]!,
          characterRecordId: secondId,
          characterName: "Corin Vale",
          suggestedAction: {
            kind: "profile_field",
            targetPath: "psychology.coreMotivation",
            value: "Guard the sea gate",
            reviewCheck: "",
          },
        },
      ],
    };
    const run = await runCharacterAnalysis(t.db, provider(twoFindings), prep, new AbortController().signal);
    for (const finding of run.findings) {
      await saveCharacterAnalysisDecision(t.db, IDS.project, run.id, finding.id, { action: "accept" });
    }
    const latest = await getCharacterAnalysis(t.db, IDS.project, run.id);
    const applied = await applyCharacterAnalysisDecisions(t.db, IDS.project, run.id, latest.contentHash);
    expect(applied.outcome.status).toBe("rejected");
    if (applied.outcome.status === "rejected") {
      expect(applied.outcome.issues[0]?.message).toBe(CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE);
    }
    expect(applied.run.status).toBe("proposed");
    expect(applied.run.errorCode).toBe("apply_rejected");
    expect(applied.run.appliedPackageIds).toHaveLength(0);
    const firstAfter = await getRecord(t.db, IDS.project, IDS.dossier);
    const secondAfter = await getRecord(t.db, IDS.project, secondId);
    expect(firstAfter.currentRevision).toBe(firstBefore.currentRevision);
    expect(readCharacterDevelopment(firstAfter.fields).profile.psychology.coreMotivation).toBe("");
    expect(JSON.stringify(secondAfter.fields.characterDevelopment)).toBe(secondBefore.fieldsJson);
  });

  it("restores proposed apply_rejected when a later protected character fails after an earlier package applied", async () => {
    const secondId = "rec_test_second_char";
    await createRecord(t.db, IDS.project, {
      recordId: secondId,
      type: "character_dossier",
      title: "Corin Vale",
      body: "Harbour watch.",
      authorityStatus: "approved",
    });
    await t.db.record.update({ where: { id: secondId }, data: { protected: true } });
    const excerpt = "she had checked it every morning";
    const prep = await prepareCharacterAnalysis(t.db, runtime, {
      projectId: IDS.project,
      characterRecordIds: [IDS.dossier, secondId],
      scopeKind: "chapter",
      scopeSpec: { chapterRecordId: IDS.chapter },
      actions: ["motivations"],
    });
    const twoFindings = {
      findings: [
        ...findingPayload(IDS.chapter, excerpt).findings,
        {
          ...findingPayload(IDS.chapter, excerpt).findings[0]!,
          characterRecordId: secondId,
          characterName: "Corin Vale",
          suggestedAction: {
            kind: "profile_field",
            targetPath: "psychology.coreMotivation",
            value: "Guard the sea gate",
            reviewCheck: "",
          },
        },
      ],
    };
    const run = await runCharacterAnalysis(t.db, provider(twoFindings), prep, new AbortController().signal);
    for (const finding of run.findings) {
      await saveCharacterAnalysisDecision(t.db, IDS.project, run.id, finding.id, { action: "accept" });
    }
    const latest = await getCharacterAnalysis(t.db, IDS.project, run.id);
    const applied = await applyCharacterAnalysisDecisions(t.db, IDS.project, run.id, latest.contentHash, {
      confirmProtected: false,
    });
    expect(applied.outcome.status).toBe("rejected");
    if (applied.outcome.status === "rejected") {
      expect(applied.outcome.issues[0]?.message).toContain("Earlier characters in this analysis were already saved as draft notes.");
    }
    expect(applied.run.status).toBe("proposed");
    expect(applied.run.errorCode).toBe("apply_rejected");
    expect(applied.run.errorMessage).toContain("Earlier characters in this analysis were already saved as draft notes.");
    expect(applied.run.appliedPackageIds).toHaveLength(1);
    const firstAfter = await getRecord(t.db, IDS.project, IDS.dossier);
    expect(readCharacterDevelopment(firstAfter.fields).profile.psychology.coreMotivation).toBe("Keep the ledger accurate");
    const secondAfter = await getRecord(t.db, IDS.project, secondId);
    expect(readCharacterDevelopment(secondAfter.fields).profile.psychology.coreMotivation).toBe("");
  });
});
