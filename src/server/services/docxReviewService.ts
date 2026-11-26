import "server-only";
import { textDiff, type DiffPart } from "@/changePackage/diff";
import { newId } from "@/domain/ids";
import { sha256, sha256Bytes, stableStringify } from "@/domain/json";
import { errorIssue, hasErrors, type Issue } from "@/domain/issues";
import type { Db } from "../db";
import { writeAudit } from "./auditService";
import {
  docxBookmarkNameForRecord,
  parseDocx,
  splitDocxIntoChapters,
  type DocxParsedComment,
  type DocxTrackedSpan,
} from "./docxParse";
import { MutationRejectedError } from "./errors";
import { addMarginCommentInTx, listMarginComments } from "./manuscriptAnnotationService";
import { applyMutationsInTx, planMutations, type Mutation, type MutationContext } from "./mutationService";
import { LIVE_PROJECT } from "./trashFilters";

export type DocxReviewMatchReason = "anchor" | "title" | "order" | "ambiguous" | "none";

export interface DocxReviewChapterPreview {
  index: number;
  title: string;
  recordId: string | null;
  recordTitle: string | null;
  protected: boolean;
  currentRevision: number | null;
  beforeBody: string;
  afterBody: string;
  bodyDiff: DiffPart[];
  hasBodyChange: boolean;
  matchReason: DocxReviewMatchReason;
  /** True when the match is not a Story Loom bookmark (title/order/ambiguous). */
  uncertain: boolean;
  comments: DocxParsedComment[];
  tracked: DocxTrackedSpan[];
  /** Only bookmark matches with a body change are preselected. */
  selected: boolean;
}

export interface DocxReviewPreview {
  filename: string;
  /** SHA-256 of the uploaded bytes; apply must send the same hash. */
  contentHash: string;
  chapters: DocxReviewChapterPreview[];
  unmatchedComments: DocxParsedComment[];
  hasTrackedChanges: boolean;
  requiresProtectedConfirmation: boolean;
  requiresUncertainConfirmation: boolean;
  issues: Issue[];
}

export interface DocxReviewApplyRequest {
  projectId: string;
  filename: string;
  bytes: ArrayBuffer | Uint8Array | Buffer;
  /** Must match preview.contentHash. */
  contentHash: string;
  /** Chapter recordId → revision at preview time. */
  recordRevisions: Readonly<Record<string, number>>;
  /** Chapter indexes to apply (body replace). */
  acceptIndexes: readonly number[];
  /** When true, also pin Word comments as margin comments after body apply. */
  importComments?: boolean;
  /** Import Word comments only; no body replacements. */
  commentsOnly?: boolean;
  confirmProtected?: boolean;
  /** Required when any selected chapter matched by title, book order, or ambiguous title. */
  confirmUncertainMatches?: boolean;
  actor?: string;
}

export type DocxReviewOutcome =
  | { status: "applied"; updated: Array<{ recordId: string; title: string; revision: number; commentsAdded: number }> }
  | { status: "rejected"; issues: Issue[] };

function normTitle(s: string): string {
  return s.trim().replace(/\s+/g, " ").toLowerCase();
}

function toUint8(bytes: ArrayBuffer | Uint8Array | Buffer): Uint8Array {
  if (Buffer.isBuffer(bytes) || bytes instanceof Uint8Array) return bytes;
  return new Uint8Array(bytes);
}

const MAX_IMPORTED_COMMENT_NOTE = 4000;

/** Locate a Word comment passage in the resulting chapter body. Rejects missing or ambiguous matches. */
export function anchorDocxComment(
  body: string,
  comment: Pick<DocxParsedComment, "passageExcerpt" | "author" | "body">,
): { start: number; end: number; note: string } | { error: string } {
  const excerpt = comment.passageExcerpt.trim();
  const needle = excerpt.slice(0, Math.min(80, excerpt.length));
  if (!needle) {
    return {
      error: `Word comment by ${comment.author || "an editor"} has no passage text to pin.`,
    };
  }
  const first = body.indexOf(needle);
  if (first < 0) {
    return {
      error: `Word comment by ${comment.author || "an editor"} (“${needle.slice(0, 40)}${needle.length > 40 ? "…" : ""}”) could not be found in the resulting chapter text.`,
    };
  }
  const second = body.indexOf(needle, first + 1);
  if (second >= 0) {
    return {
      error: `Word comment by ${comment.author || "an editor"} matches more than one place in the resulting chapter text. Narrow the marked passage in Word, or import comments after the prose is unique.`,
    };
  }
  const note = `${comment.author}: ${comment.body}`;
  if (note.trim().length > MAX_IMPORTED_COMMENT_NOTE) {
    return {
      error: `Word comment by ${comment.author || "an editor"} is too long to import (max ${MAX_IMPORTED_COMMENT_NOTE} characters). Shorten it in Word and preview again.`,
    };
  }
  return {
    start: first,
    end: first + Math.max(needle.length, 1),
    note,
  };
}

function commentDedupeKey(start: number, end: number, body: string): string {
  return `${start}:${end}:${body.trim().toLocaleLowerCase()}`;
}

async function loadChapters(db: Db, projectId: string) {
  return db.record.findMany({
    where: { projectId, type: "manuscript_chapter", trashedAt: null },
    select: { id: true, title: true, body: true, protected: true, currentRevision: true, position: true, createdAt: true },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
  });
}

function emptyPreview(filename: string, contentHash: string, issues: Issue[]): DocxReviewPreview {
  return {
    filename,
    contentHash,
    chapters: [],
    unmatchedComments: [],
    hasTrackedChanges: false,
    requiresProtectedConfirmation: false,
    requiresUncertainConfirmation: false,
    issues,
  };
}

/**
 * Preview an editor-marked .docx against live manuscript chapters. Read-only.
 * Matches by Story Loom bookmark (`sl-record:…`), then unambiguous title, then book order.
 */
export async function previewDocxReview(
  db: Db,
  projectId: string,
  input: { filename: string; bytes: ArrayBuffer | Uint8Array | Buffer },
): Promise<DocxReviewPreview> {
  const bytes = toUint8(input.bytes);
  const contentHash = sha256Bytes(bytes);
  const project = await db.project.findFirst({ where: { id: projectId, ...LIVE_PROJECT } });
  if (!project) {
    return emptyPreview(input.filename, contentHash, [errorIssue("RECORD_NOT_FOUND", `Project ${projectId} not found`)]);
  }

  const parsed = await parseDocx(bytes);
  const slices = splitDocxIntoChapters(parsed, input.filename.replace(/\.docx$/i, "") || "Manuscript");
  const live = await loadChapters(db, projectId);
  const used = new Set<string>();
  const chapters: DocxReviewChapterPreview[] = [];

  for (let index = 0; index < slices.length; index++) {
    const slice = slices[index]!;
    let match = slice.recordAnchor
      ? live.find((r) => !used.has(r.id) && docxBookmarkNameForRecord(r.id) === slice.recordAnchor)
      : undefined;
    let matchReason: DocxReviewMatchReason = match ? "anchor" : "none";

    if (!match) {
      const titleHits = live.filter((r) => !used.has(r.id) && normTitle(r.title) === normTitle(slice.title));
      if (titleHits.length === 1) {
        match = titleHits[0];
        matchReason = "title";
      } else if (titleHits.length > 1) {
        matchReason = "ambiguous";
      }
    }
    if (!match && matchReason !== "ambiguous" && live[index] && !used.has(live[index]!.id)) {
      match = live[index];
      matchReason = "order";
    }
    if (match) used.add(match.id);

    const beforeBody = match?.body ?? "";
    const afterBody = slice.body.startsWith("#") ? slice.body : `# ${slice.title}\n\n${slice.body}`;
    const bodyDiff = textDiff(beforeBody, afterBody);
    const hasBodyChange = beforeBody !== afterBody;
    const chapterComments = parsed.comments.filter((c) => {
      if (!c.passageExcerpt) return false;
      return afterBody.includes(c.passageExcerpt.slice(0, Math.min(40, c.passageExcerpt.length)));
    });
    const uncertain = matchReason === "title" || matchReason === "order" || matchReason === "ambiguous";

    chapters.push({
      index,
      title: slice.title,
      recordId: match?.id ?? null,
      recordTitle: match?.title ?? null,
      protected: match?.protected ?? false,
      currentRevision: match?.currentRevision ?? null,
      beforeBody,
      afterBody,
      bodyDiff,
      hasBodyChange,
      matchReason,
      uncertain,
      comments: chapterComments,
      tracked: parsed.tracked.filter(
        (t) =>
          afterBody.includes(t.text.slice(0, Math.min(20, t.text.length))) ||
          beforeBody.includes(t.text.slice(0, Math.min(20, t.text.length))),
      ),
      // Only bookmark matches are trusted enough to preselect.
      selected: Boolean(match && hasBodyChange && matchReason === "anchor"),
    });
  }

  const claimed = new Set(chapters.flatMap((c) => c.comments.map((x) => x.id)));
  const unmatchedComments = parsed.comments.filter((c) => !claimed.has(c.id));
  const requiresProtectedConfirmation = chapters.some((c) => c.selected && c.protected && c.hasBodyChange);
  const requiresUncertainConfirmation = chapters.some((c) => c.selected && c.uncertain);

  return {
    filename: input.filename,
    contentHash,
    chapters,
    unmatchedComments,
    hasTrackedChanges: parsed.hasTrackedChanges,
    requiresProtectedConfirmation,
    requiresUncertainConfirmation,
    issues: [],
  };
}

/**
 * Apply accepted chapter body replacements (and optional margin comments) from an editor DOCX.
 * Uses the preview's content hash and pinned revisions; stale targets require a fresh preview.
 */
export async function applyDocxReview(db: Db, req: DocxReviewApplyRequest): Promise<DocxReviewOutcome> {
  const bytes = toUint8(req.bytes);
  const liveHash = sha256Bytes(bytes);
  if (!req.contentHash || req.contentHash !== liveHash) {
    return {
      status: "rejected",
      issues: [
        errorIssue(
          "IMPORT_INVALID",
          "This Word file does not match the preview you reviewed. Choose the file and preview again.",
        ),
      ],
    };
  }

  const preview = await previewDocxReview(db, req.projectId, { filename: req.filename, bytes });
  if (hasErrors(preview.issues)) return { status: "rejected", issues: preview.issues };
  if (preview.contentHash !== req.contentHash) {
    return {
      status: "rejected",
      issues: [errorIssue("IMPORT_INVALID", "Preview hash mismatch. Preview the Word file again.")],
    };
  }

  const accept = new Set(req.acceptIndexes);
  const targets = preview.chapters.filter((c) => accept.has(c.index));
  const issues: Issue[] = [];

  if (targets.length === 0) {
    const message = req.commentsOnly
      ? "Choose at least one chapter with Word comments to import."
      : "Choose at least one chapter change to apply.";
    return { status: "rejected", issues: [errorIssue("IMPORT_INVALID", message)] };
  }

  const importComments = req.commentsOnly || req.importComments;
  const uncertainSelected = targets.filter((c) => c.uncertain && c.recordId);

  for (const c of targets) {
    if (!c.recordId || c.currentRevision === null) {
      issues.push(errorIssue("IMPORT_INVALID", `“${c.title}” does not match a chapter in this project.`, { operationIndex: c.index }));
      continue;
    }
    if (c.matchReason === "ambiguous") {
      issues.push(
        errorIssue(
          "IMPORT_INVALID",
          `“${c.title}” matches more than one chapter by title. Export with bookmarks or match by hand after renaming.`,
          { recordId: c.recordId, operationIndex: c.index },
        ),
      );
      continue;
    }
    const pinned = req.recordRevisions[c.recordId];
    if (pinned === undefined) {
      issues.push(
        errorIssue(
          "IMPORT_INVALID",
          `Missing pinned revision for “${c.recordTitle ?? c.title}”. Preview the Word file again.`,
          { recordId: c.recordId, operationIndex: c.index },
        ),
      );
      continue;
    }
    if (pinned !== c.currentRevision) {
      issues.push(
        errorIssue(
          "STALE_REVISION",
          `“${c.recordTitle ?? c.title}” changed since this preview (revision ${pinned} → ${c.currentRevision}). Preview again.`,
          { recordId: c.recordId, operationIndex: c.index },
        ),
      );
      continue;
    }
    if (req.commentsOnly) {
      if (!c.comments.length) {
        issues.push(
          errorIssue("NO_EFFECTIVE_CHANGE", `“${c.title}” has no Word comments to import.`, {
            recordId: c.recordId,
            operationIndex: c.index,
          }),
        );
      }
    } else if (!c.hasBodyChange && !(importComments && c.comments.length)) {
      issues.push(
        errorIssue("NO_EFFECTIVE_CHANGE", `“${c.title}” has no accepted text change.`, {
          recordId: c.recordId,
          operationIndex: c.index,
        }),
      );
    }
    if (!req.commentsOnly && c.protected && c.hasBodyChange && !req.confirmProtected) {
      issues.push(
        errorIssue("PROTECTED_CONFIRMATION_REQUIRED", `Confirm replacing the protected chapter “${c.recordTitle ?? c.title}”.`, {
          recordId: c.recordId,
          operationIndex: c.index,
        }),
      );
    }
  }

  if (uncertainSelected.length && !req.confirmUncertainMatches) {
    issues.push(
      errorIssue(
        "IMPORT_DECISION_REQUIRED",
        `Confirm ${uncertainSelected.length} chapter match${uncertainSelected.length === 1 ? "" : "es"} that used title or book order (not a bookmark).`,
      ),
    );
  }

  if (hasErrors(issues)) return { status: "rejected", issues };

  // Resolve every selected comment against the exact resulting body before writing.
  type PlannedComment = {
    chapterIndex: number;
    recordId: string;
    start: number;
    end: number;
    note: string;
  };
  const plannedComments: PlannedComment[] = [];
  if (importComments) {
    for (const c of targets) {
      if (!c.recordId || !c.comments.length) continue;
      for (const comment of c.comments) {
        const anchored = anchorDocxComment(c.afterBody, comment);
        if ("error" in anchored) {
          issues.push(
            errorIssue("IMPORT_INVALID", anchored.error, {
              recordId: c.recordId,
              operationIndex: c.index,
            }),
          );
          continue;
        }
        plannedComments.push({
          chapterIndex: c.index,
          recordId: c.recordId,
          start: anchored.start,
          end: anchored.end,
          note: anchored.note,
        });
      }
    }
  }
  if (hasErrors(issues)) return { status: "rejected", issues };

  const actor = req.actor ?? "author";
  const protectedOverrides = new Set(
    req.commentsOnly
      ? []
      : targets.filter((c) => c.protected && c.hasBodyChange && req.confirmProtected).map((c) => c.recordId!),
  );
  const mutations: Mutation[] = req.commentsOnly
    ? []
    : targets
        .filter((c) => c.hasBodyChange && c.recordId)
        .map((c) => ({
          kind: "update_record" as const,
          recordId: c.recordId!,
          expectedRevision: req.recordRevisions[c.recordId!]!,
          changes: { body: c.afterBody },
        }));

  const ctx: MutationContext = {
    projectId: req.projectId,
    actor,
    source: { kind: "docx_import", originalFilename: req.filename, conversationLabel: "editor docx review" },
    scope: "manuscript",
    protectedOverrides,
  };

  try {
    const updated: Array<{ recordId: string; title: string; revision: number; commentsAdded: number }> = [];
    await db.$transaction(async (tx) => {
      // Recheck pinned revisions inside the write transaction.
      for (const c of targets) {
        if (!c.recordId) continue;
        const live = await tx.record.findFirst({
          where: { id: c.recordId, projectId: req.projectId, trashedAt: null },
          select: { currentRevision: true, title: true },
        });
        const pinned = req.recordRevisions[c.recordId];
        if (!live || pinned === undefined || live.currentRevision !== pinned) {
          throw new MutationRejectedError([
            errorIssue(
              "STALE_REVISION",
              `“${c.recordTitle ?? c.title}” changed since this preview. Preview again.`,
              { recordId: c.recordId, operationIndex: c.index },
            ),
          ]);
        }
      }

      let sourceId: string;
      if (mutations.length) {
        const planned = await planMutations(tx, ctx, mutations);
        if (hasErrors(planned.issues)) throw new MutationRejectedError(planned.issues);
        const batch = await applyMutationsInTx(tx, ctx, mutations, {
          action: "docx.review.apply",
          summary: `Applied editor DOCX review from ${req.filename}`,
        });
        sourceId = batch.sourceId;
        for (const outcome of batch.outcomes) {
          const chapter = targets.find((c) => c.recordId === outcome.recordId);
          updated.push({
            recordId: outcome.recordId,
            title: chapter?.recordTitle ?? chapter?.title ?? outcome.recordId,
            revision: outcome.newRevision,
            commentsAdded: 0,
          });
        }
        // Comments-only targets with no body mutation still need outcome rows.
        for (const c of targets) {
          if (!c.recordId || updated.some((u) => u.recordId === c.recordId)) continue;
          updated.push({
            recordId: c.recordId,
            title: c.recordTitle ?? c.title,
            revision: req.recordRevisions[c.recordId]!,
            commentsAdded: 0,
          });
        }
      } else {
        sourceId = newId("src");
        await tx.source.create({
          data: {
            id: sourceId,
            projectId: req.projectId,
            kind: "docx_import",
            actor,
            conversationLabel: "editor docx review",
            originalFilename: req.filename,
          },
        });
        for (const c of targets) {
          if (!c.recordId) continue;
          updated.push({
            recordId: c.recordId,
            title: c.recordTitle ?? c.title,
            revision: req.recordRevisions[c.recordId]!,
            commentsAdded: 0,
          });
        }
      }

      if (importComments && plannedComments.length) {
        for (const c of targets) {
          if (!c.recordId) continue;
          const row = updated.find((u) => u.recordId === c.recordId);
          if (!row) continue;
          const existing = await listMarginComments(tx, req.projectId, c.recordId);
          const existingKeys = new Set(
            existing.map((m) => commentDedupeKey(m.passageStart, m.passageEnd, m.body)),
          );
          let added = 0;
          for (const planned of plannedComments.filter((p) => p.recordId === c.recordId)) {
            const key = commentDedupeKey(planned.start, planned.end, planned.note);
            if (existingKeys.has(key)) continue;
            await addMarginCommentInTx(tx, req.projectId, c.recordId, {
              passageStart: planned.start,
              passageEnd: planned.end,
              expectedRevision: row.revision,
              body: planned.note,
              actor,
            });
            existingKeys.add(key);
            added += 1;
          }
          row.commentsAdded = added;
        }
      }

      const batchId = newId("bat");
      for (const row of updated) {
        const chapter = targets.find((c) => c.recordId === row.recordId);
        const bodyApplied = !req.commentsOnly && !!chapter?.hasBodyChange;
        const provenance = {
          kind: "docx_review",
          docxContentHash: req.contentHash,
          filename: req.filename,
          commentsOnly: req.commentsOnly === true,
          matchReason: chapter?.matchReason ?? null,
          sourceRevision: req.recordRevisions[row.recordId] ?? null,
          resultRevision: row.revision,
          bodyApplied,
          commentsAdded: row.commentsAdded,
          commentAnchors: plannedComments
            .filter((p) => p.recordId === row.recordId)
            .map((p) => ({ start: p.start, end: p.end })),
        };
        const content = stableStringify(provenance);
        await tx.importedFile.create({
          data: {
            id: newId("imp"),
            projectId: req.projectId,
            batchId,
            originalFilename: req.filename,
            contentHash: sha256(content),
            content,
            byteSize: Buffer.byteLength(content, "utf8"),
            recordId: row.recordId,
            action: bodyApplied ? "replaced" : "annotated",
            revisionNumber: row.revision,
            sourceId,
          },
        });
      }

      await writeAudit(tx, {
        projectId: req.projectId,
        action: "docx.review.batch",
        actor,
        sourceId,
        summary: req.commentsOnly
          ? `Editor DOCX comments imported (${updated.length} chapter${updated.length === 1 ? "" : "s"}) from ${req.filename}`
          : `Editor DOCX review applied (${updated.length} chapter${updated.length === 1 ? "" : "s"}) from ${req.filename}`,
        details: {
          filename: req.filename,
          contentHash: req.contentHash,
          recordIds: updated.map((u) => u.recordId),
          commentsOnly: req.commentsOnly ?? false,
          recordRevisions: req.recordRevisions,
          commentsAdded: updated.reduce((n, u) => n + u.commentsAdded, 0),
          batchId,
        },
      });
    });

    return { status: "applied", updated };
  } catch (err) {
    if (err instanceof MutationRejectedError) return { status: "rejected", issues: err.issues };
    throw err;
  }
}
