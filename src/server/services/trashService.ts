import { errorIssue, type Issue } from "@/domain/issues";
import { isRecordType, type RecordType } from "@/domain/recordTypes";
import { writeFullBackup } from "../backupFiles";
import type { Db, DbOrTx, Tx } from "../db";
import { parseLiveTransferEvents } from "@/backup/ownershipTransferLineage";
import { writeAudit } from "./auditService";
import { MutationRejectedError, NotFoundError } from "./errors";
import { deleteRecordRowsInTx, deleteTrashedRecordsInTx, planTrashedRecordDeletion } from "./mutationService";
import { seriesSchemaStatus } from "./seriesMappingApplyService";
import {
  deleteProjectOwnedEditorialRowsInTx,
  deleteSeriesOwnedEditorialRowsInTx,
  deleteWorkspaceEditorialStoreInTx,
  previewSeriesEditorialDeletion,
} from "./editorialVocabularyService";
import { LIVE_PROJECT } from "./trashFilters";

/*
 * Workspaces and projects in the Trash, the Trash listing, and permanent
 * deletion. Records move to the Trash through mutationService. Anything in the
 * Trash is hidden from every list, page, search, export and connection, but
 * nothing is removed until it is deleted permanently, which writes a full
 * backup first.
 */

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export async function trashProject(db: Db, input: { projectId: string; actor: string }): Promise<void> {
  await db.$transaction(async (tx) => {
    const project = await tx.project.findFirst({ where: { id: input.projectId, ...LIVE_PROJECT } });
    if (!project) throw new NotFoundError(`Project ${input.projectId} not found`);
    await tx.project.update({ where: { id: project.id }, data: { trashedAt: new Date() } });
    await writeAudit(tx, {
      projectId: project.id,
      action: "trash.move",
      actor: input.actor,
      summary: `Moved project "${project.title}" to the Trash`,
      details: { kind: "project", projectId: project.id },
    });
  });
}

export async function restoreProject(db: Db, input: { projectId: string; actor: string }): Promise<void> {
  await db.$transaction(async (tx) => {
    const project = await tx.project.findFirst({
      where: { id: input.projectId, trashedAt: { not: null } },
      include: { workspace: true },
    });
    if (!project) throw new NotFoundError(`Project ${input.projectId} is not in the Trash`);
    if (project.workspace.trashedAt) {
      throw new MutationRejectedError([
        errorIssue("IN_TRASH", `Workspace "${project.workspace.name}" is also in the Trash. Restore it first.`),
      ]);
    }
    await tx.project.update({ where: { id: project.id }, data: { trashedAt: null } });
    await writeAudit(tx, {
      projectId: project.id,
      action: "trash.restore",
      actor: input.actor,
      summary: `Restored project "${project.title}" from the Trash`,
      details: { kind: "project", projectId: project.id },
    });
  });
}

/** Workspaces have no history of their own, so each of their projects records the change. */
async function auditWorkspace(tx: Tx, workspaceId: string, action: string, summary: string, actor: string) {
  const projects = await tx.project.findMany({ where: { workspaceId }, select: { id: true } });
  for (const p of projects) {
    await writeAudit(tx, { projectId: p.id, action, actor, summary, details: { kind: "workspace", workspaceId } });
  }
}

export async function trashWorkspace(db: Db, input: { workspaceId: string; actor: string }): Promise<void> {
  await db.$transaction(async (tx) => {
    const workspace = await tx.workspace.findFirst({ where: { id: input.workspaceId, trashedAt: null } });
    if (!workspace) throw new NotFoundError(`Workspace ${input.workspaceId} not found`);
    await tx.workspace.update({ where: { id: workspace.id }, data: { trashedAt: new Date() } });
    await auditWorkspace(tx, workspace.id, "trash.move", `Moved workspace "${workspace.name}" to the Trash`, input.actor);
  });
}

export async function restoreWorkspace(db: Db, input: { workspaceId: string; actor: string }): Promise<void> {
  await db.$transaction(async (tx) => {
    const workspace = await tx.workspace.findFirst({ where: { id: input.workspaceId, trashedAt: { not: null } } });
    if (!workspace) throw new NotFoundError(`Workspace ${input.workspaceId} is not in the Trash`);
    await tx.workspace.update({ where: { id: workspace.id }, data: { trashedAt: null } });
    await auditWorkspace(tx, workspace.id, "trash.restore", `Restored workspace "${workspace.name}" from the Trash`, input.actor);
  });
}

export interface TrashedRecordGroup {
  batchId: string;
  projectId: string;
  projectTitle: string;
  workspaceName: string;
  trashedAt: Date;
  /** The record that was moved; the others were inside it. */
  lead: { id: string; title: string; type: RecordType };
  inside: Array<{ id: string; title: string; type: RecordType }>;
  /** Title of the chapter or scene this belongs to when that is in the Trash too. */
  waitsFor: string | null;
}

export interface TrashListing {
  workspaces: Array<{ id: string; name: string; trashedAt: Date; projectCount: number }>;
  projects: Array<{ id: string; title: string; workspaceName: string; trashedAt: Date; recordCount: number }>;
  series: Array<{
    id: string;
    name: string;
    workspaceId: string;
    workspaceName: string;
    trashedAt: Date;
    membershipCount: number;
    members: Array<{ projectId: string; title: string; trashed: boolean }>;
  }>;
  records: TrashedRecordGroup[];
}

export function countTrashedWorkspaces(db: DbOrTx): Promise<number> {
  return db.workspace.count({ where: { trashedAt: { not: null } } });
}

/**
 * What the Trash page shows. A project inside a workspace in the Trash is
 * listed with the workspace only, and records inside a project in the Trash
 * with the project only.
 */
export async function listTrash(db: DbOrTx): Promise<TrashListing> {
  const schema = await seriesSchemaStatus(db);
  const [workspaces, projects, records, seriesRows] = await Promise.all([
    db.workspace.findMany({
      where: { trashedAt: { not: null } },
      orderBy: { trashedAt: "desc" },
      select: { id: true, name: true, trashedAt: true, _count: { select: { projects: true } } },
    }),
    db.project.findMany({
      where: { trashedAt: { not: null }, workspace: { trashedAt: null } },
      orderBy: { trashedAt: "desc" },
      select: { id: true, title: true, trashedAt: true, workspace: { select: { name: true } }, _count: { select: { records: true } } },
    }),
    db.record.findMany({
      where: { trashedAt: { not: null }, project: LIVE_PROJECT },
      orderBy: [{ trashedAt: "desc" }, { title: "asc" }],
      select: {
        id: true,
        title: true,
        type: true,
        parentRecordId: true,
        trashedAt: true,
        trashBatchId: true,
        project: { select: { id: true, title: true, workspace: { select: { name: true } } } },
      },
    }),
    schema.status === "ready"
      ? db.series.findMany({
          where: { trashedAt: { not: null }, workspace: { trashedAt: null } },
          orderBy: { trashedAt: "desc" },
          select: {
            id: true,
            name: true,
            workspaceId: true,
            trashedAt: true,
            workspace: { select: { name: true } },
            memberships: {
              select: { projectId: true, project: { select: { title: true, trashedAt: true } } },
              orderBy: { projectId: "asc" },
            },
          },
        })
      : Promise.resolve([]),
  ]);

  const batches = new Map<string, typeof records>();
  for (const r of records) {
    const key = `${r.project.id}/${r.trashBatchId ?? r.id}`;
    batches.set(key, [...(batches.get(key) ?? []), r]);
  }
  const trashedIds = new Set(records.map((r) => r.id));
  const titleOf = new Map(records.map((r) => [r.id, r.title]));
  const groups: TrashedRecordGroup[] = [];
  for (const rows of batches.values()) {
    const ids = new Set(rows.map((r) => r.id));
    const lead = rows.find((r) => !r.parentRecordId || !ids.has(r.parentRecordId)) ?? rows[0];
    const view = (r: (typeof rows)[number]) => (isRecordType(r.type) ? [{ id: r.id, title: r.title, type: r.type }] : []);
    const leadView = view(lead)[0];
    if (!leadView) continue;
    groups.push({
      batchId: lead.trashBatchId ?? lead.id,
      projectId: lead.project.id,
      projectTitle: lead.project.title,
      workspaceName: lead.project.workspace.name,
      trashedAt: lead.trashedAt!,
      lead: leadView,
      inside: rows.filter((r) => r !== lead).flatMap(view),
      waitsFor: lead.parentRecordId && trashedIds.has(lead.parentRecordId) ? (titleOf.get(lead.parentRecordId) ?? null) : null,
    });
  }

  return {
    workspaces: workspaces.map((w) => ({ id: w.id, name: w.name, trashedAt: w.trashedAt!, projectCount: w._count.projects })),
    projects: projects.map((p) => ({
      id: p.id,
      title: p.title,
      workspaceName: p.workspace.name,
      trashedAt: p.trashedAt!,
      recordCount: p._count.records,
    })),
    series: seriesRows.map((row) => ({
      id: row.id,
      name: row.name,
      workspaceId: row.workspaceId,
      workspaceName: row.workspace.name,
      trashedAt: row.trashedAt!,
      membershipCount: row.memberships.length,
      members: row.memberships.map((member) => ({
        projectId: member.projectId,
        title: member.project.title,
        trashed: Boolean(member.project.trashedAt),
      })),
    })),
    records: groups,
  };
}

export type DeleteTarget =
  | { kind: "records"; projectId: string; batchId: string }
  | { kind: "project"; projectId: string }
  | { kind: "workspace"; workspaceId: string }
  | { kind: "series"; seriesId: string }
  | { kind: "all" };

interface DeletionPlan {
  workspaceIds: string[];
  projectIds: string[];
  seriesIds: string[];
  /** Trash batches per project that stays. */
  recordBatches: Map<string, string[]>;
  issues: Issue[];
}

async function planDeletion(db: DbOrTx, target: DeleteTarget): Promise<DeletionPlan> {
  const plan: DeletionPlan = { workspaceIds: [], projectIds: [], seriesIds: [], recordBatches: new Map(), issues: [] };
  const schema = await seriesSchemaStatus(db);
  const seriesReady = schema.status === "ready";

  if (seriesReady && (target.kind === "series" || target.kind === "all")) {
    const rows = await db.series.findMany({
      where: {
        trashedAt: { not: null },
        ...(target.kind === "series" ? { id: target.seriesId } : {}),
        ...(target.kind === "all" ? {} : { workspace: { trashedAt: null } }),
      },
      select: {
        id: true,
        name: true,
        workspace: { select: { name: true, trashedAt: true } },
        memberships: {
          select: { projectId: true, project: { select: { title: true, trashedAt: true } } },
          orderBy: { projectId: "asc" },
        },
      },
    });
    if (target.kind === "series" && rows.length === 0) {
      const existing = await db.series.findUnique({
        where: { id: target.seriesId },
        select: { trashedAt: true, workspace: { select: { trashedAt: true, name: true } } },
      });
      if (existing?.workspace.trashedAt) {
        plan.issues.push(
          errorIssue(
            "IN_TRASH",
            `Workspace "${existing.workspace.name}" is also in the Trash. Restore it first. Nothing was deleted.`,
          ),
        );
      }
    }
    for (const series of rows) {
      if (series.workspace.trashedAt && target.kind === "series") {
        plan.issues.push(
          errorIssue(
            "IN_TRASH",
            `Workspace "${series.workspace.name}" is also in the Trash. Restore it first. Nothing was deleted.`,
          ),
        );
        continue;
      }
      if (series.memberships.length > 0) {
        plan.issues.push(seriesMembershipDeleteIssue(series.name, series.memberships));
        continue;
      }
      plan.seriesIds.push(series.id);
    }
  }
  if (target.kind === "workspace" || target.kind === "all") {
    const rows = await db.workspace.findMany({
      where: { trashedAt: { not: null }, ...(target.kind === "workspace" ? { id: target.workspaceId } : {}) },
      select: { id: true, name: true },
    });
    plan.workspaceIds = rows.map((w) => w.id);
    if (seriesReady) {
      for (const workspace of rows) {
        plan.issues.push(...(await workspaceSeriesDeleteIssues(db, workspace.id, workspace.name, plan.seriesIds)));
      }
    }
  }
  if (target.kind === "project" || target.kind === "all") {
    const rows = await db.project.findMany({
      where: {
        trashedAt: { not: null },
        workspace: { trashedAt: null },
        ...(target.kind === "project" ? { id: target.projectId } : {}),
      },
      select: { id: true, title: true },
    });
    plan.projectIds = rows.map((p) => p.id);
    if (seriesReady) {
      for (const project of rows) {
        plan.issues.push(...(await projectMembershipDeleteIssues(db, project.id, project.title)));
      }
    }
  }
  if (target.kind === "records" || target.kind === "all") {
    const rows = await db.record.findMany({
      where: {
        trashedAt: { not: null },
        trashBatchId: target.kind === "records" ? target.batchId : { not: null },
        project: target.kind === "records" ? { id: target.projectId, ...LIVE_PROJECT } : LIVE_PROJECT,
      },
      select: { projectId: true, trashBatchId: true },
      distinct: ["projectId", "trashBatchId"],
    });
    for (const r of rows) plan.recordBatches.set(r.projectId, [...(plan.recordBatches.get(r.projectId) ?? []), r.trashBatchId!]);
    for (const [projectId, batchIds] of plan.recordBatches) {
      plan.issues.push(...(await planTrashedRecordDeletion(db, projectId, batchIds)).issues);
    }
  }
  plan.issues.push(...(await transferProvenanceDeleteIssues(db, plan)));
  return plan;
}

/**
 * Permanent deletion of a project currently removes that project's Source and
 * audit rows. Refuse when a surviving record still needs those rows as
 * historical provenance or ownership-transfer lineage.
 */
async function transferProvenanceDeleteIssues(db: DbOrTx, plan: DeletionPlan): Promise<Issue[]> {
  const deletingProjectIds = new Set(plan.projectIds);
  if (plan.workspaceIds.length) {
    const workspaceProjects = await db.project.findMany({
      where: { workspaceId: { in: plan.workspaceIds } },
      select: { id: true },
    });
    for (const project of workspaceProjects) deletingProjectIds.add(project.id);
  }
  if (deletingProjectIds.size === 0) return [];

  const deletingRecordIds = new Set<string>();
  if (plan.recordBatches.size) {
    const batches = [...plan.recordBatches.entries()];
    const trashed = await db.record.findMany({
      where: {
        OR: batches.map(([projectId, batchIds]) => ({ projectId, trashBatchId: { in: batchIds } })),
      },
      select: { id: true },
    });
    for (const record of trashed) deletingRecordIds.add(record.id);
  }
  const recordsInDeletedProjects = await db.record.findMany({
    where: { projectId: { in: [...deletingProjectIds] } },
    select: { id: true },
  });
  for (const record of recordsInDeletedProjects) deletingRecordIds.add(record.id);

  const survivingRecords = await db.record.findMany({
    where: deletingRecordIds.size ? { id: { notIn: [...deletingRecordIds] } } : {},
    select: { id: true, title: true, projectId: true },
  });
  if (survivingRecords.length === 0) return [];
  const survivingById = new Map(survivingRecords.map((record) => [record.id, record]));

  const issues: Issue[] = [];
  const blocked = new Map<string, Set<string>>();
  const note = (projectId: string, record: { id: string; title: string }) => {
    const set = blocked.get(projectId) ?? new Set<string>();
    set.add(`${record.title} (${record.id})`);
    blocked.set(projectId, set);
  };

  const historicalSources = await db.revision.findMany({
    where: {
      recordId: { in: [...survivingById.keys()] },
      source: { projectId: { in: [...deletingProjectIds] } },
    },
    select: { recordId: true, source: { select: { projectId: true } } },
  });
  for (const revision of historicalSources) {
    const record = survivingById.get(revision.recordId);
    if (record) note(revision.source.projectId, record);
  }

  const auditRows = await db.auditEntry.findMany({
    select: { id: true, projectId: true, action: true, detailsJson: true },
  });
  for (const event of parseLiveTransferEvents(auditRows)) {
    const surviving = event.recordId ? survivingById.get(event.recordId) : undefined;
    if (event.recordId && !surviving) continue;
    if (event.malformed) {
      for (const projectId of event.namedProjectIds) {
        if (!deletingProjectIds.has(projectId)) continue;
        if (surviving) note(projectId, surviving);
        else {
          const set = blocked.get(projectId) ?? new Set<string>();
          set.add("unreadable ownership-transfer lineage");
          blocked.set(projectId, set);
        }
      }
      continue;
    }
    if (!surviving) continue;
    for (const projectId of event.namedProjectIds) {
      if (deletingProjectIds.has(projectId)) note(projectId, surviving);
    }
  }

  if (blocked.size === 0) return [];
  const titles = await db.project.findMany({
    where: { id: { in: [...blocked.keys()] } },
    select: { id: true, title: true },
  });
  const titleById = new Map(titles.map((project) => [project.id, project.title]));
  for (const [projectId, records] of blocked) {
    const listed = [...records].sort().join(", ");
    issues.push(
      errorIssue(
        "DELETE_BLOCKED",
        `"${titleById.get(projectId) ?? projectId}" still holds historical provenance or ownership-transfer lineage for ${listed}. Permanent deletion would destroy that evidence. Nothing was deleted.`,
      ),
    );
  }
  return issues;
}

async function projectMembershipDeleteIssues(db: DbOrTx, projectId: string, title: string): Promise<Issue[]> {
  const membership = await db.seriesMembership.findUnique({
    where: { projectId },
    select: { series: { select: { name: true, trashedAt: true } } },
  });
  if (!membership) return [];
  const seriesState = membership.series.trashedAt ? "in the Trash" : "still live";
  return [
    errorIssue(
      "DELETE_BLOCKED",
      `"${title}" still belongs to series "${membership.series.name}", which is ${seriesState}. Permanent deletion does not remove that membership. Restore the book, or wait for a later authorized detach. Nothing was deleted.`,
    ),
  ];
}

async function workspaceSeriesDeleteIssues(
  db: DbOrTx,
  workspaceId: string,
  name: string,
  seriesIdsBeingDeleted: string[],
): Promise<Issue[]> {
  const series = await db.series.findMany({
    where: { workspaceId, ...(seriesIdsBeingDeleted.length ? { id: { notIn: seriesIdsBeingDeleted } } : {}) },
    select: {
      name: true,
      trashedAt: true,
      _count: { select: { memberships: true } },
    },
    orderBy: { name: "asc" },
  });
  if (series.length === 0) return [];
  const listed = series
    .map((row) => {
      const state = row.trashedAt ? "in the Trash" : "live";
      const members =
        row._count.memberships === 0
          ? "no memberships"
          : `${row._count.memberships} membership${row._count.memberships === 1 ? "" : "s"}`;
      return `"${row.name}" (${state}, ${members})`;
    })
    .join("; ");
  return [
    errorIssue(
      "DELETE_BLOCKED",
      `Workspace "${name}" still contains series: ${listed}. Permanent deletion does not remove series or memberships. Delete an empty trashed series first. A series that still has memberships cannot be emptied here. Nothing was deleted.`,
    ),
  ];
}

function seriesMembershipDeleteIssue(
  seriesName: string,
  memberships: Array<{ projectId: string; project: { title: string; trashedAt: Date | null } }>,
): Issue {
  const listed = memberships
    .map((member) => `"${member.project.title}"${member.project.trashedAt ? " (in the Trash)" : ""}`)
    .join(", ");
  return errorIssue(
    "DELETE_BLOCKED",
    `Series "${seriesName}" still has memberships: ${listed}. Permanent deletion is allowed only when no membership remains, including memberships of trashed books. Member books are not deleted. Nothing was deleted.`,
  );
}

const isEmpty = (plan: DeletionPlan) =>
  !plan.workspaceIds.length && !plan.projectIds.length && !plan.seriesIds.length && !plan.recordBatches.size;

/** Everything stored for a project, then the project. */
async function deleteProjectRowsInTx(tx: Tx, projectId: string) {
  const records = await tx.record.findMany({ where: { projectId }, select: { id: true } });
  await tx.assistantProposal.deleteMany({ where: { projectId } });
  await tx.assistantContextItem.deleteMany({ where: { message: { conversation: { projectId } } } });
  await tx.assistantMessage.deleteMany({ where: { conversation: { projectId } } });
  await tx.assistantConversation.deleteMany({ where: { projectId } });
  await tx.projectAssistantSettings.deleteMany({ where: { projectId } });
  await deleteRecordRowsInTx(
    tx,
    records.map((r) => r.id),
  );
  await tx.dictionaryEntry.deleteMany({ where: { projectId } });
  await deleteProjectOwnedEditorialRowsInTx(tx, projectId);
  await tx.changePackage.deleteMany({ where: { projectId } });
  await tx.auditEntry.deleteMany({ where: { projectId } });
  await tx.source.deleteMany({ where: { projectId } });
  await tx.rewriteSourceLink.deleteMany({ where: { projectId } });
  await tx.readingPin.deleteMany({ where: { projectId } });
  await tx.manuscriptAnnotation.deleteMany({ where: { projectId } });
  await tx.boardCard.deleteMany({ where: { projectId } });
  await tx.board.deleteMany({ where: { projectId } });
  await tx.worldMapPin.deleteMany({ where: { projectId } });
  await tx.worldMap.deleteMany({ where: { projectId } });
  await tx.placeRelation.deleteMany({ where: { projectId } });
  await tx.recordRelation.deleteMany({ where: { projectId } });
  // Cross-project placements/relations that pointed at this project's records or images.
  const recordIds = records.map((r) => r.id);
  if (recordIds.length) {
    await tx.boardCard.deleteMany({
      where: { projectId: { not: projectId }, OR: [{ recordId: { in: recordIds } }, { image: { recordId: { in: recordIds } } }] },
    });
    await tx.worldMapPin.deleteMany({
      where: { projectId: { not: projectId }, recordId: { in: recordIds } },
    });
    await tx.placeRelation.deleteMany({
      where: {
        projectId: { not: projectId },
        OR: [{ fromRecordId: { in: recordIds } }, { toRecordId: { in: recordIds } }],
      },
    });
    await tx.recordRelation.deleteMany({
      where: {
        projectId: { not: projectId },
        OR: [{ fromRecordId: { in: recordIds } }, { toRecordId: { in: recordIds } }],
      },
    });
  }
  const weaveBeats = await tx.weaveBeat.findMany({ where: { projectId }, select: { id: true } });
  if (weaveBeats.length) {
    const beatIds = weaveBeats.map((b) => b.id);
    await tx.weaveSetupPayoff.deleteMany({
      where: { OR: [{ fromBeatId: { in: beatIds } }, { toBeatId: { in: beatIds } }] },
    });
  }
  await tx.weaveBeatWorldRef.deleteMany({ where: { projectId } });
  await tx.weaveBeat.deleteMany({ where: { projectId } });
  await tx.weaveGrid.deleteMany({ where: { projectId } });
  const templates = await tx.weaveTemplate.findMany({ where: { projectId }, select: { id: true } });
  if (templates.length) {
    await tx.weaveTemplateBeat.deleteMany({ where: { templateId: { in: templates.map((t) => t.id) } } });
  }
  await tx.weaveTemplate.deleteMany({ where: { projectId } });
  await tx.weaveThread.deleteMany({ where: { projectId } }).catch(() => undefined);
  await tx.weaveBuildRun.deleteMany({ where: { projectId } }).catch(() => undefined);
  await tx.factEvidence.deleteMany({ where: { projectId } });
  await tx.establishedFact.deleteMany({ where: { projectId } });
  await tx.storyEventEvidence.deleteMany({ where: { projectId } });
  await tx.storyEventLocation.deleteMany({ where: { projectId } });
  await tx.storyEventScene.deleteMany({ where: { projectId } });
  await tx.storyEventOrder.deleteMany({ where: { projectId } });
  await tx.storyEvent.deleteMany({ where: { projectId } });
  await tx.projectCover.deleteMany({ where: { projectId } });
  await tx.worldKindTemplate.deleteMany({ where: { projectId } });
  await tx.worldCategoryDefinition.deleteMany({ where: { projectId } }).catch(() => undefined);
  await tx.compileProfile.deleteMany({ where: { projectId } }).catch(() => undefined);
  await tx.continuitySuppression.deleteMany({ where: { projectId } }).catch(() => undefined);
  await tx.worldContradictionCheck.deleteMany({ where: { projectId } }).catch(() => undefined);
  await tx.smartCollection.deleteMany({ where: { projectId } }).catch(() => undefined);
  await tx.writingGoal.deleteMany({ where: { projectId } }).catch(() => undefined);
  await tx.assistantPromptPreset.deleteMany({ where: { projectId } }).catch(() => undefined);
  await tx.sceneLocation.deleteMany({ where: { projectId } }).catch(() => undefined);
  await tx.chapterAnalysisRun.deleteMany({ where: { projectId } }).catch(() => undefined);
  await tx.characterAnalysisRun.deleteMany({ where: { projectId } }).catch(() => undefined);
  if ("worldCalendar" in tx) {
    const calendars = await tx.worldCalendar.findMany({ where: { projectId }, select: { id: true } });
    for (const calendar of calendars) {
      await tx.worldCalendarMonth.deleteMany({ where: { calendarId: calendar.id } }).catch(() => undefined);
      await tx.worldCalendarEra.deleteMany({ where: { calendarId: calendar.id } }).catch(() => undefined);
      if ("worldCalendarWeekday" in tx) {
        await tx.worldCalendarWeekday.deleteMany({ where: { calendarId: calendar.id } }).catch(() => undefined);
      }
      if ("worldCalendarIntercalary" in tx) {
        await tx.worldCalendarIntercalary.deleteMany({ where: { calendarId: calendar.id } }).catch(() => undefined);
      }
      if ("worldCalendarFestival" in tx) {
        await tx.worldCalendarFestival.deleteMany({ where: { calendarId: calendar.id } }).catch(() => undefined);
      }
    }
    await tx.worldCalendar.deleteMany({ where: { projectId } }).catch(() => undefined);
  }
  await tx.project.update({
    where: { id: projectId },
    data: { defaultReadingDraftId: null, defaultExportDraftId: null },
  });
  await tx.manuscriptDraft.deleteMany({ where: { projectId } });
  await tx.manuscriptGroup.deleteMany({ where: { projectId } });
  await tx.project.delete({ where: { id: projectId } });
}

async function deleteWorkspaceRowsInTx(tx: Tx, workspaceId: string) {
  const projects = await tx.project.findMany({ where: { workspaceId }, select: { id: true } });
  for (const p of projects) await deleteProjectRowsInTx(tx, p.id);
  await tx.dictionaryEntry.deleteMany({ where: { workspaceId } });
  await deleteWorkspaceEditorialStoreInTx(tx, workspaceId);
  await tx.workspace.delete({ where: { id: workspaceId } });
}

export interface DeleteCounts {
  workspaces: number;
  projects: number;
  series: number;
  records: number;
}

export type DeleteOutcome = { ok: true; backupDir: string; deleted: DeleteCounts } | { ok: false; issues: Issue[] };

export interface DeleteOptions {
  /** The SQLite file `db` is open on, for the backup snapshot. */
  databaseFile: string;
  /** Defaults to backups/ in the project folder. */
  backupsDir?: string;
  actor: string;
}

/**
 * Deletes items in the Trash permanently. Checks first, then writes a full
 * backup (SQLite snapshot plus one JSON backup per workspace, Trash included),
 * then deletes in one transaction. Nothing is deleted if the backup fails.
 */
export async function deleteFromTrash(db: Db, target: DeleteTarget, options: DeleteOptions): Promise<DeleteOutcome> {
  const check = await planDeletion(db, target);
  if (check.issues.length) return { ok: false, issues: check.issues };
  if (isEmpty(check)) return { ok: false, issues: [errorIssue("RECORD_NOT_FOUND", "Nothing in the Trash matches; it may already be gone.")] };

  const backup = await writeFullBackup(db, options.databaseFile, {
    backupsDir: options.backupsDir,
    label: "before-permanent-delete",
  });

  try {
    const deleted = await db.$transaction(
      async (tx) => {
        const plan = await planDeletion(tx, target);
        if (plan.issues.length) throw new MutationRejectedError(plan.issues);
        const counts: DeleteCounts = { workspaces: 0, projects: 0, series: 0, records: 0 };
        for (const [projectId, batchIds] of plan.recordBatches) {
          counts.records += (await deleteTrashedRecordsInTx(tx, { projectId, batchIds, actor: options.actor })).length;
        }
        for (const projectId of plan.projectIds) {
          counts.records += await tx.record.count({ where: { projectId } });
          await deleteProjectRowsInTx(tx, projectId);
          counts.projects += 1;
        }
        for (const seriesId of plan.seriesIds) {
          await deleteSeriesOwnedEditorialRowsInTx(tx, seriesId);
          await tx.series.delete({ where: { id: seriesId } });
          counts.series += 1;
        }
        for (const workspaceId of plan.workspaceIds) {
          counts.records += await tx.record.count({ where: { project: { workspaceId } } });
          counts.projects += await tx.project.count({ where: { workspaceId } });
          await deleteWorkspaceRowsInTx(tx, workspaceId);
          counts.workspaces += 1;
        }
        return counts;
      },
      { timeout: 120_000 },
    );
    return { ok: true, backupDir: backup.dir, deleted };
  } catch (error) {
    if (error instanceof MutationRejectedError) return { ok: false, issues: error.issues };
    throw error;
  }
}

/** "2 projects, 14 records" for messages. */
export function describeDeleteCounts(c: DeleteCounts): string {
  const parts = [
    c.workspaces ? plural(c.workspaces, "workspace", "workspaces") : "",
    c.projects ? plural(c.projects, "project", "projects") : "",
    c.series ? plural(c.series, "series", "series") : "",
    plural(c.records, "record", "records"),
  ];
  return parts.filter(Boolean).join(", ");
}
