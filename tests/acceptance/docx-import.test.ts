import JSZip from "jszip";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { applyChapterImport, previewChapterImport } from "@/server/services/chapterImportService";
import { docxBuffersToChapterFiles } from "@/server/services/docxChapterImport";
import { parseDocx, splitDocxIntoChapters } from "@/server/services/docxParse";
import { anchorDocxComment, applyDocxReview, previewDocxReview } from "@/server/services/docxReviewService";
import { setRecordProtection } from "@/server/services/mutationService";
import { getRecord } from "@/server/services/recordService";
import { createTestDb, IDS, seedProject, snapshotState, type TestDb } from "../helpers";

async function buildDocx(paragraphs: string[], commentXml?: string): Promise<Buffer> {
  const body = paragraphs.join("");
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>${body}<w:sectPr/></w:body>
</w:document>`;
  const zip = new JSZip();
  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
  );
  zip.folder("_rels")!.file(
    ".rels",
    `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  );
  zip.folder("word")!.file("document.xml", documentXml);
  if (commentXml) {
    zip.folder("word")!.file("comments.xml", commentXml);
    zip.file(
      "[Content_Types].xml",
      `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/comments.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml"/>
</Types>`,
    );
  }
  return zip.generateAsync({ type: "nodebuffer" });
}

function pWithComment(text: string, style?: string, bookmark?: string, commentId = "0"): string {
  const pPr = style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : "";
  const bm = bookmark
    ? `<w:bookmarkStart w:id="1" w:name="${bookmark}"/><w:bookmarkEnd w:id="1"/>`
    : "";
  return `<w:p>${pPr}${bm}<w:commentRangeStart w:id="${commentId}"/><w:r><w:t>${text}</w:t></w:r><w:commentRangeEnd w:id="${commentId}"/></w:p>`;
}

function p(text: string, style?: string, bookmark?: string): string {
  const pPr = style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : "";
  const bm = bookmark
    ? `<w:bookmarkStart w:id="1" w:name="${bookmark}"/><w:bookmarkEnd w:id="1"/>`
    : "";
  return `<w:p>${pPr}${bm}<w:r><w:t>${text}</w:t></w:r></w:p>`;
}

describe("DOCX chapter import and editor review", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  });
  afterEach(() => t.cleanup());

  it("splits Heading 1 chapters and keeps Heading 2 as scene breaks without writing on preview", async () => {
    const bytes = await buildDocx([
      p("Harbour Dawn", "Heading1"),
      p("The quay was quiet."),
      p("***"),
      p("Later", "Heading2"),
      p("Gulls circled."),
      p("Rope Walk", "Heading1"),
      p("She counted the knots."),
    ]);
    const parsed = await parseDocx(bytes);
    const slices = splitDocxIntoChapters(parsed, "Novel");
    expect(slices.map((s) => s.title)).toEqual(["Harbour Dawn", "Rope Walk"]);
    expect(slices[0]!.body).toContain("***");
    expect(slices[0]!.body).toContain("## Later");

    const before = await snapshotState(t.db);
    const files = await docxBuffersToChapterFiles([{ filename: "Harbour.docx", bytes }]);
    const preview = await previewChapterImport(t.db, IDS.project, files);
    expect(preview).toHaveLength(2);
    expect(preview.every((x) => x.matches.length === 0)).toBe(true);
    expect(await snapshotState(t.db)).toEqual(before);

    const outcome = await applyChapterImport(t.db, {
      projectId: IDS.project,
      items: files.map((f, i) => ({ ...f, title: preview[i]!.suggestedTitle, decision: { action: "create" } })),
      sourceKind: "docx_import",
    });
    expect(outcome.status).toBe("applied");
    if (outcome.status !== "applied") return;
    const first = await getRecord(t.db, IDS.project, outcome.results[0]!.recordId!);
    expect(first.protected).toBe(true);
    expect(first.body).toContain("The quay was quiet.");
    expect(first.body).toContain("## Later");
  });

  it("previews editor DOCX review with protection gate and applies after confirmation", async () => {
    await setRecordProtection(t.db, {
      projectId: IDS.project,
      recordId: IDS.chapter,
      protected: true,
      actor: "author",
    });
    const chapter = await getRecord(t.db, IDS.project, IDS.chapter);
    const bookmark = `sl_record_${IDS.chapter.replace(/[^A-Za-z0-9]/g, "_")}`;
    const bytes = await buildDocx([
      p(chapter.title, "Heading1", bookmark),
      p("Editor revised the opening line."),
      `<w:p><w:r><w:t>Tracked </w:t></w:r><w:ins w:author="Ed"><w:r><w:t>insert</w:t></w:r></w:ins><w:r><w:t> here.</w:t></w:r></w:p>`,
    ]);

    const before = await snapshotState(t.db);
    const preview = await previewDocxReview(t.db, IDS.project, { filename: "edits.docx", bytes });
    expect(preview.chapters[0]?.matchReason).toBe("anchor");
    expect(preview.chapters[0]?.hasBodyChange).toBe(true);
    expect(preview.requiresProtectedConfirmation).toBe(true);
    expect(preview.hasTrackedChanges).toBe(true);
    expect(await snapshotState(t.db)).toEqual(before);

    expect(preview.contentHash).toBeTruthy();
    expect(preview.chapters[0]?.selected).toBe(true);

    const pinned = Object.fromEntries(
      preview.chapters.filter((c) => c.recordId && c.currentRevision !== null).map((c) => [c.recordId!, c.currentRevision!]),
    );

    const blocked = await applyDocxReview(t.db, {
      projectId: IDS.project,
      filename: "edits.docx",
      bytes,
      contentHash: preview.contentHash,
      recordRevisions: pinned,
      acceptIndexes: [0],
      confirmProtected: false,
    });
    expect(blocked.status).toBe("rejected");
    expect(blocked.status === "rejected" && blocked.issues.some((i) => i.code === "PROTECTED_CONFIRMATION_REQUIRED")).toBe(true);

    const applied = await applyDocxReview(t.db, {
      projectId: IDS.project,
      filename: "edits.docx",
      bytes,
      contentHash: preview.contentHash,
      recordRevisions: pinned,
      acceptIndexes: [0],
      confirmProtected: true,
    });
    expect(applied.status).toBe("applied");
    const after = await getRecord(t.db, IDS.project, IDS.chapter);
    expect(after.body).toContain("Editor revised the opening line.");
    expect(after.currentRevision).toBeGreaterThan(chapter.currentRevision);
  });

  it("does not preselect book-order matches and rejects stale pinned revisions", async () => {
    const chapter = await getRecord(t.db, IDS.project, IDS.chapter);
    // Different title so matching falls through to book order (not title / bookmark).
    const bytes = await buildDocx([p("Unrelated Word Heading", "Heading1"), p("Order-matched revision text.")]);
    const preview = await previewDocxReview(t.db, IDS.project, { filename: "order.docx", bytes });
    expect(preview.chapters[0]?.matchReason).toBe("order");
    expect(preview.chapters[0]?.selected).toBe(false);
    expect(preview.chapters[0]?.uncertain).toBe(true);

    const pinned = { [IDS.chapter]: chapter.currentRevision };
    const withoutConfirm = await applyDocxReview(t.db, {
      projectId: IDS.project,
      filename: "order.docx",
      bytes,
      contentHash: preview.contentHash,
      recordRevisions: pinned,
      acceptIndexes: [0],
      confirmUncertainMatches: false,
    });
    expect(withoutConfirm.status).toBe("rejected");
    expect(
      withoutConfirm.status === "rejected" &&
        withoutConfirm.issues.some((i) => i.code === "IMPORT_DECISION_REQUIRED"),
    ).toBe(true);

    await t.db.record.update({
      where: { id: IDS.chapter },
      data: { body: `${chapter.body}\n\nChanged after preview.`, currentRevision: chapter.currentRevision + 1 },
    });
    // Tip revision was bumped outside mutationService for the stale test only.
    const stale = await applyDocxReview(t.db, {
      projectId: IDS.project,
      filename: "order.docx",
      bytes,
      contentHash: preview.contentHash,
      recordRevisions: pinned,
      acceptIndexes: [0],
      confirmUncertainMatches: true,
    });
    expect(stale.status).toBe("rejected");
    expect(stale.status === "rejected" && stale.issues.some((i) => i.code === "STALE_REVISION")).toBe(true);
  });

  it("imports Word comments only without replacing protected chapter prose", async () => {
    await setRecordProtection(t.db, {
      projectId: IDS.project,
      recordId: IDS.chapter,
      protected: true,
      actor: "author",
    });
    const chapter = await getRecord(t.db, IDS.project, IDS.chapter);
    const bookmark = `sl_record_${IDS.chapter.replace(/[^A-Za-z0-9]/g, "_")}`;
    const passage = "ledger had been";
    const commentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:comments xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:comment w:id="0" w:author="Beta" w:date="2020-01-01T00:00:00Z">
    <w:p><w:r><w:t>Clarify this beat.</w:t></w:r></w:p>
  </w:comment>
</w:comments>`;
    const bytes = await buildDocx(
      [p(chapter.title, "Heading1", bookmark), pWithComment(`${passage} dry for three hundred years.`, undefined, undefined, "0")],
      commentXml,
    );

    const preview = await previewDocxReview(t.db, IDS.project, { filename: "notes.docx", bytes });
    expect(preview.chapters[0]?.comments.length).toBeGreaterThan(0);

    const pinned = Object.fromEntries(
      preview.chapters.filter((c) => c.recordId && c.currentRevision !== null).map((c) => [c.recordId!, c.currentRevision!]),
    );
    const beforeFiles = await t.db.importedFile.count();
    const applied = await applyDocxReview(t.db, {
      projectId: IDS.project,
      filename: "notes.docx",
      bytes,
      contentHash: preview.contentHash,
      recordRevisions: pinned,
      acceptIndexes: [0],
      commentsOnly: true,
    });
    expect(applied.status).toBe("applied");
    const after = await getRecord(t.db, IDS.project, IDS.chapter);
    expect(after.body).toBe(chapter.body);
    expect(after.currentRevision).toBe(chapter.currentRevision);

    const provenance = await t.db.importedFile.findMany({ where: { recordId: IDS.chapter } });
    expect(provenance.length).toBeGreaterThan(beforeFiles);
    const latest = provenance.at(-1)!;
    expect(latest.action).toBe("annotated");
    expect(latest.content).toContain("docx_review");
    expect(latest.content).toContain(preview.contentHash);
    // Provenance is text metadata, not the original DOCX bytes.
    expect(latest.content.includes("PK")).toBe(false);

    const again = await applyDocxReview(t.db, {
      projectId: IDS.project,
      filename: "notes.docx",
      bytes,
      contentHash: preview.contentHash,
      recordRevisions: pinned,
      acceptIndexes: [0],
      commentsOnly: true,
    });
    expect(again.status).toBe("applied");
    if (again.status === "applied") {
      expect(again.updated[0]?.commentsAdded).toBe(0);
    }
  });

  it("rejects a selected comment that cannot be anchored unambiguously before writing", async () => {
    expect(
      "error" in
        anchorDocxComment("Totally different chapter body.", {
          author: "Beta",
          body: "Where?",
          passageExcerpt: "missing passage",
        }),
    ).toBe(true);
    expect(
      "error" in
        anchorDocxComment("alpha beta alpha beta", {
          author: "Beta",
          body: "Note",
          passageExcerpt: "alpha",
        }),
    ).toBe(true);
    expect(
      "error" in
        anchorDocxComment("pin me here", {
          author: "Beta",
          body: "x".repeat(5000),
          passageExcerpt: "pin me here",
        }),
    ).toBe(true);

    const chapter = await getRecord(t.db, IDS.project, IDS.chapter);
    const bookmark = `sl_record_${IDS.chapter.replace(/[^A-Za-z0-9]/g, "_")}`;
    // Two identical marked passages → ambiguous for the same comment needle.
    const commentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:comments xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:comment w:id="0" w:author="Beta" w:date="2020-01-01T00:00:00Z">
    <w:p><w:r><w:t>Which one?</w:t></w:r></w:p>
  </w:comment>
</w:comments>`;
    const bytes = await buildDocx(
      [
        p(chapter.title, "Heading1", bookmark),
        pWithComment("Same marker twice.", undefined, undefined, "0"),
        p("Same marker twice."),
      ],
      commentXml,
    );
    const preview = await previewDocxReview(t.db, IDS.project, { filename: "ambig.docx", bytes });
    expect(preview.chapters[0]?.comments.length).toBeGreaterThan(0);
    const pinned = Object.fromEntries(
      preview.chapters.filter((c) => c.recordId && c.currentRevision !== null).map((c) => [c.recordId!, c.currentRevision!]),
    );
    const before = await snapshotState(t.db);
    const rejected = await applyDocxReview(t.db, {
      projectId: IDS.project,
      filename: "ambig.docx",
      bytes,
      contentHash: preview.contentHash,
      recordRevisions: pinned,
      acceptIndexes: [0],
      commentsOnly: true,
    });
    expect(rejected.status).toBe("rejected");
    expect(
      rejected.status === "rejected" &&
        rejected.issues.some((i) => i.message.toLowerCase().includes("more than one place")),
    ).toBe(true);
    expect(await snapshotState(t.db)).toEqual(before);
  });

  it("rolls back body apply when comment insertion fails inside the transaction", async () => {
    const { addMarginCommentInTx } = await import("@/server/services/manuscriptAnnotationService");
    const { applyMutationsInTx } = await import("@/server/services/mutationService");
    const { MutationRejectedError } = await import("@/server/services/errors");

    const chapter = await getRecord(t.db, IDS.project, IDS.chapter);
    const before = await snapshotState(t.db);
    const beforeFiles = await t.db.importedFile.count();

    let rejected = false;
    try {
      await t.db.$transaction(async (tx) => {
        await applyMutationsInTx(
          tx,
          {
            projectId: IDS.project,
            actor: "author",
            source: { kind: "docx_import", originalFilename: "rollback.docx", conversationLabel: "editor docx review" },
            scope: "manuscript",
            protectedOverrides: new Set([IDS.chapter]),
          },
          [
            {
              kind: "update_record",
              recordId: IDS.chapter,
              expectedRevision: chapter.currentRevision,
              changes: { body: "Body that must not stick after comment failure." },
            },
          ],
          { action: "docx.review.apply", summary: "rollback fixture" },
        );
        // Stale expectedRevision after the bump → comment insert fails and aborts the tx.
        await addMarginCommentInTx(tx, IDS.project, IDS.chapter, {
          passageStart: 0,
          passageEnd: 4,
          expectedRevision: chapter.currentRevision,
          body: "Beta: should roll back",
        });
      });
    } catch (err) {
      rejected = err instanceof MutationRejectedError;
    }
    expect(rejected).toBe(true);
    const after = await getRecord(t.db, IDS.project, IDS.chapter);
    expect(after.body).toBe(chapter.body);
    expect(after.currentRevision).toBe(chapter.currentRevision);
    expect(await t.db.importedFile.count()).toBe(beforeFiles);
    expect(await snapshotState(t.db)).toEqual(before);
  });

  it("records provenance on successful apply and does not duplicate comments on retry", async () => {
    const chapter = await getRecord(t.db, IDS.project, IDS.chapter);
    const bookmark = `sl_record_${IDS.chapter.replace(/[^A-Za-z0-9]/g, "_")}`;
    const commentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:comments xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:comment w:id="0" w:author="Beta" w:date="2020-01-01T00:00:00Z">
    <w:p><w:r><w:t>Tighten this.</w:t></w:r></w:p>
  </w:comment>
</w:comments>`;
    const bytes = await buildDocx(
      [
        p(chapter.title, "Heading1", bookmark),
        pWithComment("Editor revised the opening line with a pin.", undefined, undefined, "0"),
      ],
      commentXml,
    );
    const preview = await previewDocxReview(t.db, IDS.project, { filename: "prov.docx", bytes });
    const pinned = Object.fromEntries(
      preview.chapters.filter((c) => c.recordId && c.currentRevision !== null).map((c) => [c.recordId!, c.currentRevision!]),
    );
    const first = await applyDocxReview(t.db, {
      projectId: IDS.project,
      filename: "prov.docx",
      bytes,
      contentHash: preview.contentHash,
      recordRevisions: pinned,
      acceptIndexes: [0],
      importComments: true,
      confirmProtected: true,
    });
    expect(first.status).toBe("applied");
    if (first.status !== "applied") return;

    const files = await t.db.importedFile.findMany({ where: { recordId: IDS.chapter }, orderBy: { createdAt: "asc" } });
    const prov = files.find((f) => f.content.includes("docx_review") && f.content.includes(preview.contentHash));
    expect(prov).toBeTruthy();
    expect(prov!.action).toBe("replaced");
    expect(prov!.revisionNumber).toBe(first.updated[0]!.revision);

    const comments = await t.db.manuscriptAnnotation.count({
      where: { recordId: IDS.chapter, kind: "comment", resolvedAt: null },
    });
    expect(comments).toBeGreaterThan(0);

    const pinnedAfter = { [IDS.chapter]: first.updated[0]!.revision };
    const retry = await applyDocxReview(t.db, {
      projectId: IDS.project,
      filename: "prov.docx",
      bytes,
      contentHash: preview.contentHash,
      recordRevisions: pinnedAfter,
      acceptIndexes: [0],
      commentsOnly: true,
    });
    expect(retry.status).toBe("applied");
    if (retry.status === "applied") {
      expect(retry.updated[0]?.commentsAdded).toBe(0);
    }
    const commentsAfter = await t.db.manuscriptAnnotation.count({
      where: { recordId: IDS.chapter, kind: "comment", resolvedAt: null },
    });
    expect(commentsAfter).toBe(comments);

    const { createWorkspaceBackup, restoreWorkspaceBackup } = await import("@/server/services/backupService");
    const { createTestDb: freshDb } = await import("../helpers");
    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    expect(backup.importedFiles.some((f) => f.action === "replaced" || f.action === "annotated")).toBe(true);
    const target = await freshDb();
    try {
      const restored = await restoreWorkspaceBackup(target.db, JSON.stringify(backup), { idStrategy: "preserve" });
      expect(restored.ok).toBe(true);
      const restoredFiles = await target.db.importedFile.findMany({ where: { recordId: IDS.chapter } });
      expect(restoredFiles.some((f) => f.content.includes("docx_review"))).toBe(true);
    } finally {
      target.cleanup();
    }
  });
});
