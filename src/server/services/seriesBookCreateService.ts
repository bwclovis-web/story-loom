import { errorIssue, type Issue } from "@/domain/issues";
import {
  landingPathForSeriesBook,
  optionalSeriesBookDesignation,
  requiredSeriesBookTitle,
  resolveSeriesBookTemplate,
  SERIES_BOOK_CREATE_AUDIT,
  SERIES_BOOK_CREATE_PREVIEW_KIND,
  seriesBookCreateToken,
  upgradePathForSeriesBook,
  type SeriesBookCreatePreview,
} from "@/domain/seriesBookCreate";
import { resolveProjectStart, type ProjectStartId } from "@/domain/projectStarts";
import type { Db, DbOrTx } from "../db";
import {
  applyAssignments,
  getAssignmentSnapshot,
  previewAssignments,
} from "./assignmentService";
import { MutationRejectedError, NotFoundError } from "./errors";
import { createProjectInTx } from "./projectService";
import { applySeriesBookTemplateInTx } from "./projectTemplateService";
import { membershipReaderEnabled } from "./seriesReaderMode";
import { seriesSchemaStatus } from "./seriesMappingApplyService";
import {
  newlyAvailableForProposedSeriesBook,
  portableMembershipWouldBreak,
  refuseIfWorkspaceBackupUnrestorable,
  writeConfirmedSeriesBookMembershipInTx,
} from "./seriesLifecycleService";

export type SeriesBookCreatePreviewResult =
  | { status: "ready"; preview: SeriesBookCreatePreview }
  | { status: "schema"; message: string }
  | { status: "rejected"; issues: Issue[] };

export type SeriesBookCreateSuccess = {
  status: "applied" | "already_applied";
  projectId: string;
  seriesId: string;
  start: ProjectStartId;
  landingPath: string;
  designationApplied: boolean;
};

export type SeriesBookCreateDesignationPending = {
  status: "created_designation_pending";
  projectId: string;
  seriesId: string;
  start: ProjectStartId;
  landingPath: string;
  upgradePath: string;
  designationApplied: false;
  requestedDesignation: string;
};

export type SeriesBookCreateApplyResult =
  | SeriesBookCreateSuccess
  | SeriesBookCreateDesignationPending
  | { status: "rejected"; issues: Issue[] };

export interface SeriesBookCreateInput {
  workspaceId: string;
  seriesId: string;
  title: string;
  bookName?: string | null;
  start?: string | null;
  template?: string | null;
  requestId: string;
}

export interface SeriesBookCreateApplyInput extends SeriesBookCreateInput {
  previewToken: string;
  confirmed: boolean;
  actor?: string;
}

export async function previewSeriesBookCreate(
  db: Db,
  input: SeriesBookCreateInput,
): Promise<SeriesBookCreatePreviewResult> {
  const gate = await readerAndSchemaGate(db);
  if (gate) return gate;
  try {
    return await buildPreview(db, input);
  } catch (error) {
    if (error instanceof MutationRejectedError) return { status: "rejected", issues: error.issues };
    throw error;
  }
}

export async function applySeriesBookCreate(
  db: Db,
  input: SeriesBookCreateApplyInput,
): Promise<SeriesBookCreateApplyResult> {
  if (!input.confirmed) {
    return rejected([errorIssue("APPROVAL_MISSING", "Confirm this series book before it is created.")]);
  }
  if (!input.previewToken) {
    return rejected([errorIssue("INVALID_CHANGE", "A confirmed preview is required.")]);
  }
  if (!input.requestId.trim()) {
    return rejected([errorIssue("INVALID_CHANGE", "A create request id is required.")]);
  }

  const gate = await readerAndSchemaGate(db);
  if (gate?.status === "schema") {
    return rejected([errorIssue("SERIES_SCHEMA_REQUIRED", gate.message)]);
  }
  if (gate?.status === "rejected") return gate;

  const replay = await replayExistingRequest(db, input);
  if (replay) return replay;

  try {
    const created = await db.$transaction(async (tx) => {
      const existing = await findRequestReplay(tx, input.requestId);
      if (existing) return existing;

      const previewed = await buildPreview(tx, input);
      if (previewed.status !== "ready") {
        throw new MutationRejectedError(
          previewed.status === "rejected"
            ? previewed.issues
            : [errorIssue("SERIES_SCHEMA_REQUIRED", previewed.message)],
        );
      }
      if (previewed.preview.previewToken !== input.previewToken) {
        throw new MutationRejectedError([
          errorIssue(
            "STALE_PREVIEW",
            "The series, books, or stored scopes changed after this preview. Nothing was written.",
          ),
        ]);
      }

      const preview = previewed.preview;
      const project = await createProjectInTx(tx, {
        workspaceId: preview.workspaceId,
        title: preview.title,
        actor: input.actor ?? "author",
      });

      if (preview.start === "manuscript") {
        await applySeriesBookTemplateInTx(tx, project.id, preview.templateId);
      }

      if (await portableMembershipWouldBreak(tx, preview.workspaceId, project.id, preview.seriesId)) {
        throw new MutationRejectedError([
          errorIssue(
            "INVALID_REFERENCE",
            "This change would leave a portable backup unrestorable. Nothing was written.",
          ),
        ]);
      }

      await writeConfirmedSeriesBookMembershipInTx(tx, {
        workspaceId: preview.workspaceId,
        seriesId: preview.seriesId,
        projectId: project.id,
        requestId: preview.requestId,
        previewToken: preview.previewToken,
        start: preview.start,
        actor: input.actor ?? "author",
      });

      await refuseIfWorkspaceBackupUnrestorable(tx, preview.workspaceId);

      return {
        status: "applied" as const,
        projectId: project.id,
        seriesId: preview.seriesId,
        start: preview.start,
        landingPath: landingPathForSeriesBook(project.id, preview.start),
        designationApplied: false,
      };
    });

    try {
      if (created.status === "already_applied") {
        return await applyOptionalDesignation(db, created, input.bookName);
      }
      return await applyOptionalDesignation(db, created, optionalDesignationOrNull(input.bookName));
    } catch {
      const designation = optionalDesignationOrNull(input.bookName);
      if (designation) return designationPending(created, designation);
      throw new Error("Series book create finished without a requested designation.");
    }
  } catch (error) {
    if (error instanceof MutationRejectedError) return rejected(error.issues);
    throw error;
  }
}

async function applyOptionalDesignation(
  db: Db,
  created: SeriesBookCreateSuccess,
  bookName: string | null | undefined,
): Promise<SeriesBookCreateApplyResult> {
  const designation = optionalDesignationOrNull(bookName);
  if (!designation) return created;
  try {
    const current = await db.project.findFirst({
      where: { id: created.projectId, trashedAt: null },
      select: { bookName: true },
    });
    if (current?.bookName === designation) {
      return { ...created, designationApplied: true };
    }
    const snapshot = await getAssignmentSnapshot(db, created.projectId);
    const preview = await previewAssignments(db, created.projectId, {
      seriesName: snapshot.plan.seriesName,
      bookName: designation,
      draftKind: snapshot.plan.draftKind,
      groups: snapshot.plan.groups.map((group) => ({
        id: group.id,
        label: group.label,
        position: group.position,
        draftKind: group.draftKind,
        chapterIds: group.chapterIds,
      })),
      worldScopes: snapshot.plan.worldScopes,
    });
    if (!preview.previewToken) return designationPending(created, designation);
    const applied = await applyAssignments(db, created.projectId, {
      plan: preview.plan,
      previewToken: preview.previewToken,
    });
    if (applied.status === "applied" || applied.status === "already_applied") {
      return { ...created, designationApplied: true };
    }
    return designationPending(created, designation);
  } catch {
    return designationPending(created, designation);
  }
}

function designationPending(
  created: SeriesBookCreateSuccess,
  requestedDesignation: string,
): SeriesBookCreateDesignationPending {
  return {
    status: "created_designation_pending",
    projectId: created.projectId,
    seriesId: created.seriesId,
    start: created.start,
    landingPath: created.landingPath,
    upgradePath: upgradePathForSeriesBook(created.projectId),
    designationApplied: false,
    requestedDesignation,
  };
}

async function readerAndSchemaGate(
  db: DbOrTx,
): Promise<{ status: "schema"; message: string } | { status: "rejected"; issues: Issue[] } | null> {
  if (!membershipReaderEnabled()) {
    return rejected([
      errorIssue(
        "SERIES_SCHEMA_REQUIRED",
        "Series membership reading is off. A book cannot be created inside a series until the membership reader is on. Nothing was written.",
      ),
    ]);
  }
  const schema = await seriesSchemaStatus(db);
  if (schema.status !== "ready") return { status: "schema", message: schema.message };
  return null;
}

async function buildPreview(db: DbOrTx, input: SeriesBookCreateInput): Promise<SeriesBookCreatePreviewResult> {
  const requestId = input.requestId.trim();
  if (!requestId) {
    return rejected([errorIssue("INVALID_CHANGE", "A create request id is required.")]);
  }
  const title = requiredSeriesBookTitle(input.title);
  if (!title) {
    return rejected([errorIssue("INVALID_CHANGE", "A project title is required.")]);
  }
  const designation = optionalSeriesBookDesignation(input.bookName);
  if (designation === "too_long") {
    return rejected([errorIssue("INVALID_CHANGE", "That book designation is too long.")]);
  }

  const start = resolveProjectStart(input.start);
  const template = resolveSeriesBookTemplate(start, input.template);
  if (template.refusedSeriesTemplate) {
    return rejected([
      errorIssue(
        "INVALID_CHANGE",
        "The Series template is not available when creating a book inside an existing series. Nothing was written.",
      ),
    ]);
  }

  const workspace = await db.workspace.findUnique({ where: { id: input.workspaceId } });
  if (!workspace) throw new NotFoundError(`Workspace ${input.workspaceId} not found`);
  if (workspace.trashedAt) {
    return rejected([errorIssue("IN_TRASH", "This workspace is in the Trash. Nothing was written.")]);
  }

  const series = await db.series.findUnique({ where: { id: input.seriesId } });
  if (!series || series.workspaceId !== workspace.id) {
    throw new NotFoundError(`Series ${input.seriesId} not found`);
  }
  if (series.trashedAt) {
    return rejected([errorIssue("IN_TRASH", "This series is in the Trash. Nothing was written.")]);
  }

  const memberships = await db.seriesMembership.findMany({
    where: { seriesId: series.id },
    select: { projectId: true, seriesPosition: true },
    orderBy: { projectId: "asc" },
  });

  if (await portableMembershipWouldBreak(db, workspace.id, "proposed-series-book", series.id)) {
    return rejected([
      errorIssue(
        "INVALID_REFERENCE",
        "This change would leave a portable backup unrestorable. Nothing was written.",
      ),
    ]);
  }

  const newlyAvailable = await newlyAvailableForProposedSeriesBook(db, {
    workspaceId: workspace.id,
    seriesId: series.id,
    proposedTitle: title,
  });

  const unsigned: Omit<SeriesBookCreatePreview, "previewToken"> = {
    kind: SERIES_BOOK_CREATE_PREVIEW_KIND,
    workspaceId: workspace.id,
    workspaceName: workspace.name,
    seriesId: series.id,
    seriesName: series.name,
    title,
    bookName: designation,
    start,
    templateId: template.templateId,
    requestId,
    seriesPosition: null,
    members: memberships.map((row) => ({ projectId: row.projectId, seriesPosition: row.seriesPosition })),
    storedWorldScopesUnchanged: true,
    newlyAvailable,
  };

  return {
    status: "ready",
    preview: { ...unsigned, previewToken: seriesBookCreateToken(unsigned) },
  };
}

async function replayExistingRequest(
  db: Db,
  input: SeriesBookCreateApplyInput,
): Promise<SeriesBookCreateApplyResult | null> {
  const existing = await findRequestReplay(db, input.requestId);
  if (!existing) return null;
  if (existing.seriesId !== input.seriesId) {
    return rejected([
      errorIssue("DUPLICATE_TARGET", "That create request already belongs to another series. Nothing was written."),
    ]);
  }
  try {
    return await applyOptionalDesignation(db, existing, input.bookName);
  } catch {
    const designation = optionalDesignationOrNull(input.bookName);
    if (designation) return designationPending(existing, designation);
    throw new Error("Series book create replay finished without a requested designation.");
  }
}

async function findRequestReplay(
  db: DbOrTx,
  requestId: string,
): Promise<(SeriesBookCreateSuccess & { status: "already_applied" }) | null> {
  const audits = await db.auditEntry.findMany({
    where: { action: SERIES_BOOK_CREATE_AUDIT, detailsJson: { contains: `"requestId":${JSON.stringify(requestId)}` } },
    select: { projectId: true, detailsJson: true },
    orderBy: { createdAt: "asc" },
  });
  for (const audit of audits) {
    const details = parseAuditDetails(audit.detailsJson);
    if (details?.requestId !== requestId || !audit.projectId) continue;
    const membership = await db.seriesMembership.findUnique({
      where: { projectId: audit.projectId },
      select: { seriesId: true },
    });
    const project = await db.project.findFirst({
      where: { id: audit.projectId, trashedAt: null },
      select: { id: true },
    });
    if (!membership || !project) continue;
    const start = resolveProjectStart(details.start);
    return {
      status: "already_applied",
      projectId: project.id,
      seriesId: membership.seriesId,
      start,
      landingPath: landingPathForSeriesBook(project.id, start),
      designationApplied: false,
    };
  }
  return null;
}

function parseAuditDetails(raw: string): { requestId?: string; start?: string } | null {
  try {
    const parsed = JSON.parse(raw) as { requestId?: string; start?: string };
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function optionalDesignationOrNull(value: string | null | undefined): string | null {
  const designation = optionalSeriesBookDesignation(value);
  return designation === "too_long" ? null : designation;
}

function rejected(issues: Issue[]): { status: "rejected"; issues: Issue[] } {
  return { status: "rejected", issues };
}
