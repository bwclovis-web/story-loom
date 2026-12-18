import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { STORED_SEGMENT_PROGRESS_LABEL_MAX } from "@/domain/characterAnalysis";
import { backupChecksum, createWorkspaceBackup, restoreWorkspaceBackup } from "@/server/services/backupService";
import { createTestDb, IDS, seedProject, type TestDb } from "../helpers";

const LEGACY_LABEL = "S".repeat(1378);
const OVER_LIMIT_LABEL = "S".repeat(STORED_SEGMENT_PROGRESS_LABEL_MAX + 1);

function hash(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

describe("portable backup progress labels and proofread runs", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  });
  afterEach(async () => {
    await t.cleanup();
  });

  it("restores a stored progress label longer than 500 characters and a proofread run", async () => {
    const segmentsJson = JSON.stringify([{ index: 0, label: LEGACY_LABEL }]);
    await t.db.characterAnalysisRun.create({
      data: {
        id: "carc_legacy_label",
        workspaceId: IDS.workspace,
        projectId: IDS.project,
        characterRecordIdsJson: JSON.stringify([IDS.dossier]),
        scopeKind: "chapter",
        scopeSpecJson: "{}",
        actionsJson: "[]",
        status: "partial",
        totalSegments: 1,
        completedSegments: 0,
        currentSegmentLabel: LEGACY_LABEL,
        segmentsJson,
        sourceHash: "a".repeat(64),
        contentHash: "b".repeat(64),
      },
    });
    await t.db.proofreadRun.create({
      data: {
        id: "prf_legacy_run",
        workspaceId: IDS.workspace,
        projectId: IDS.project,
        recordId: IDS.chapter,
        revisionNumber: 1,
        mode: "proofread",
        scope: "document",
        rangeStart: 0,
        rangeEnd: 12,
        contentHash: hash("fixture text"),
        status: "complete",
        requestChars: 12,
        dictionaryTermCount: 0,
        suggestionCount: 2,
        rejectedCount: 1,
        errorMessage: "fixture failure",
      },
    });

    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    expect(backup.characterAnalyses?.[0]?.currentSegmentLabel).toBe(LEGACY_LABEL);
    expect(backup.characterAnalyses?.[0]?.segmentsJson).toBe(segmentsJson);
    expect(backup.proofreadRuns).toHaveLength(1);
    expect(backup.counts.proofreadRuns).toBe(1);

    const target = await createTestDb();
    try {
      const restored = await restoreWorkspaceBackup(target.db, backup, { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      const analysis = await target.db.characterAnalysisRun.findUniqueOrThrow({ where: { id: "carc_legacy_label" } });
      expect(analysis.currentSegmentLabel).toBe(LEGACY_LABEL);
      expect(analysis.segmentsJson).toBe(segmentsJson);
      const proofread = await target.db.proofreadRun.findUniqueOrThrow({ where: { id: "prf_legacy_run" } });
      expect(proofread.recordId).toBe(IDS.chapter);
      expect(proofread.contentHash).toBe(hash("fixture text"));
      expect(proofread.suggestionCount).toBe(2);
      expect(proofread.errorMessage).toBe("fixture failure");
    } finally {
      await target.cleanup();
    }
  });

  it("refuses a portable backup whose stored progress label exceeds the compatible maximum", async () => {
    await t.db.characterAnalysisRun.create({
      data: {
        id: "carc_over_limit",
        workspaceId: IDS.workspace,
        projectId: IDS.project,
        scopeKind: "book",
        status: "running",
        currentSegmentLabel: OVER_LIMIT_LABEL,
        sourceHash: "c".repeat(64),
        contentHash: "d".repeat(64),
      },
    });

    await expect(createWorkspaceBackup(t.db, IDS.workspace)).rejects.toThrow(/not restorable/);
    const stored = await t.db.characterAnalysisRun.findUniqueOrThrow({ where: { id: "carc_over_limit" } });
    expect(stored.currentSegmentLabel).toBe(OVER_LIMIT_LABEL);
  });

  it("restores a format v1 backup that omits proofread runs", async () => {
    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    const { proofreadRuns: _omitted, checksum: _checksum, ...body } = backup;
    const counts = { ...body.counts };
    delete counts.proofreadRuns;
    const resigned = { ...body, counts, checksum: backupChecksum({ ...body, counts }) };

    const target = await createTestDb();
    try {
      const restored = await restoreWorkspaceBackup(target.db, resigned, { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      expect(await target.db.proofreadRun.count()).toBe(0);
      expect(await target.db.record.count()).toBeGreaterThan(0);
    } finally {
      await target.cleanup();
    }
  });
});
