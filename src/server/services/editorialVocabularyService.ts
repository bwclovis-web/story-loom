import { newId } from "@/domain/ids";
import type { JsonValue } from "@/domain/json";
import {
  EDITORIAL_VOCABULARY_STORE_VERSION,
  MAX_EDITORIAL_NOTE_CHARS,
  MAX_EDITORIAL_PHRASE_CHARS,
  MAX_EDITORIAL_REASON_CHARS,
  editorialPhraseKey,
  excerptHash,
  isEditorialExceptionContext,
  isEditorialMatchMode,
  isEditorialPreferenceKind,
  normalizeEditorialText,
  parseLinkedPreferenceIds,
  type EditorialCitationStatus,
  type EditorialExceptionContext,
  type EditorialMatchMode,
  type EditorialPreferenceKind,
  type EditorialThresholdScope,
} from "@/domain/editorialVocabulary";
import { errorIssue } from "@/domain/issues";
import type { Db, DbOrTx, Tx } from "../db";
import { writeAudit } from "./auditService";
import { MutationRejectedError, NotFoundError } from "./errors";
import { assertEditorialStoreWritable, probeEditorialSchema } from "./editorialVocabularySchema";
import { membershipReaderEnabled } from "./seriesReaderMode";
import { seriesSchemaStatus } from "./seriesMappingApplyService";
import { LIVE_PROJECT } from "./trashFilters";

export class EditorialVocabularyError extends Error {
  constructor(
    readonly code: "INVALID" | "NOT_FOUND" | "UNAVAILABLE" | "REFUSED",
    message: string,
  ) {
    super(message);
    this.name = "EditorialVocabularyError";
  }
}

export interface EditorialPreferenceView {
  id: string;
  workspaceId: string;
  projectId: string | null;
  seriesId: string | null;
  kind: EditorialPreferenceKind;
  phrase: string;
  matchMode: EditorialMatchMode;
  note: string;
  linkedPreferenceIds: string[];
  inherited: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EditorialExceptionView {
  id: string;
  preferenceId: string;
  projectId: string | null;
  seriesId: string | null;
  contextKind: EditorialExceptionContext;
  draftId: string | null;
  recordId: string | null;
  note: string;
  citationStatus: EditorialCitationStatus;
  createdAt: string;
}

export interface EditorialDismissalView {
  id: string;
  preferenceId: string;
  projectId: string | null;
  seriesId: string | null;
  draftId: string | null;
  recordId: string;
  revisionNumber: number;
  startOffset: number;
  endOffset: number;
  excerpt: string;
  reason: string;
  citationStatus: EditorialCitationStatus;
  stale: boolean;
  createdAt: string;
}

export interface EditorialThresholdView {
  id: string;
  projectId: string | null;
  seriesId: string | null;
  scopeKind: EditorialThresholdScope;
  preferenceId: string | null;
  threshold: number;
  citationStatus: EditorialCitationStatus;
}

export interface EditorialProjectView {
  available: boolean;
  unavailableReason: string | null;
  seriesAvailable: boolean;
  seriesRefusal: string | null;
  seriesId: string | null;
  seriesName: string | null;
  projectPreferences: EditorialPreferenceView[];
  seriesPreferences: EditorialPreferenceView[];
  exceptions: EditorialExceptionView[];
  dismissals: EditorialDismissalView[];
  thresholds: EditorialThresholdView[];
  unresolved: Array<{ kind: string; id: string; preferenceId: string | null }>;
}

async function requireReadyStore(db: DbOrTx, workspaceId: string) {
  const probe = await assertEditorialStoreWritable(db, workspaceId);
  if (probe.status === "absent") {
    throw new EditorialVocabularyError("UNAVAILABLE", "Editorial vocabulary is not available on this database.");
  }
  if (probe.status === "partial") {
    throw new EditorialVocabularyError("REFUSED", probe.message);
  }
}

async function ensureStore(tx: Tx, workspaceId: string) {
  await tx.editorialVocabularyStore.upsert({
    where: { workspaceId },
    create: { workspaceId, storeVersion: EDITORIAL_VOCABULARY_STORE_VERSION },
    update: {},
  });
}

function cleanPhrase(phrase: string): string {
  const normalized = normalizeEditorialText(phrase).trim();
  if (!normalized) throw new EditorialVocabularyError("INVALID", "Enter a word or phrase.");
  if (normalized.length > MAX_EDITORIAL_PHRASE_CHARS) {
    throw new EditorialVocabularyError("INVALID", `A phrase can have at most ${MAX_EDITORIAL_PHRASE_CHARS} characters.`);
  }
  return normalized;
}

function cleanNote(note: string | undefined): string {
  const value = (note ?? "").trim();
  if (value.length > MAX_EDITORIAL_NOTE_CHARS) {
    throw new EditorialVocabularyError("INVALID", `A note can have at most ${MAX_EDITORIAL_NOTE_CHARS} characters.`);
  }
  return value;
}

function preferenceView(
  row: {
    id: string;
    workspaceId: string;
    projectId: string | null;
    seriesId: string | null;
    kind: string;
    phrase: string;
    matchMode: string;
    note: string;
    linkedPreferenceIdsJson: string;
    createdAt: Date;
    updatedAt: Date;
  },
  inherited: boolean,
): EditorialPreferenceView {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    projectId: row.projectId,
    seriesId: row.seriesId,
    kind: row.kind as EditorialPreferenceKind,
    phrase: row.phrase,
    matchMode: row.matchMode as EditorialMatchMode,
    note: row.note,
    linkedPreferenceIds: parseLinkedPreferenceIds(row.linkedPreferenceIdsJson),
    inherited,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function liveProject(db: DbOrTx, projectId: string) {
  const project = await db.project.findFirst({
    where: { id: projectId, ...LIVE_PROJECT },
    select: { id: true, workspaceId: true, title: true },
  });
  if (!project) throw new NotFoundError(`Project ${projectId} not found`);
  return project;
}

async function confirmedSeriesForProject(db: DbOrTx, projectId: string) {
  const schema = await seriesSchemaStatus(db);
  if (schema.status === "absent") return null;
  if (schema.status === "partial") {
    throw new EditorialVocabularyError(
      "REFUSED",
      "Series schema is partial. Series-level editorial vocabulary will not use the stored series name and will not migrate the database.",
    );
  }
  if (!membershipReaderEnabled()) return null;
  const membership = await db.seriesMembership.findUnique({
    where: { projectId },
    include: { series: true },
  });
  if (!membership || membership.series.trashedAt) return null;
  return membership.series;
}

async function requireLiveSeries(db: DbOrTx, workspaceId: string, seriesId: string) {
  const schema = await seriesSchemaStatus(db);
  if (schema.status !== "ready") {
    throw new EditorialVocabularyError(
      "REFUSED",
      "Series-level editorial vocabulary needs confirmed Series identity. The stored series name is not used.",
    );
  }
  if (!membershipReaderEnabled()) {
    throw new EditorialVocabularyError(
      "REFUSED",
      "Series-level editorial vocabulary needs the confirmed membership reader. The stored series name is not used.",
    );
  }
  const series = await db.series.findFirst({ where: { id: seriesId, workspaceId } });
  if (!series) throw new NotFoundError(`Series ${seriesId} not found`);
  if (series.trashedAt) {
    throw new EditorialVocabularyError("REFUSED", "A series in the Trash does not supply series-level preferences.");
  }
  return series;
}

async function auditProjects(tx: Tx, workspaceId: string, seriesId: string | null, projectId: string | null) {
  if (projectId) return [projectId];
  if (!seriesId) return [];
  const members = await tx.seriesMembership.findMany({
    where: { seriesId, workspaceId },
    select: { projectId: true },
  });
  return members.map((row) => row.projectId);
}

async function writeEditorialAudit(
  tx: Tx,
  input: {
    workspaceId: string;
    projectId: string | null;
    seriesId: string | null;
    action: string;
    actor: string;
    summary: string;
    details: JsonValue;
  },
) {
  const projectIds = await auditProjects(tx, input.workspaceId, input.seriesId, input.projectId);
  for (const projectId of projectIds) {
    await writeAudit(tx, {
      projectId,
      action: input.action,
      actor: input.actor,
      summary: input.summary,
      details: input.details,
    });
  }
}

export async function editorialSchemaAvailability(db: DbOrTx) {
  return probeEditorialSchema(db);
}

export async function listProjectEditorialVocabulary(db: DbOrTx, projectId: string): Promise<EditorialProjectView> {
  const project = await liveProject(db, projectId);
  const probe = await probeEditorialSchema(db);
  if (probe.status === "absent") {
    return {
      available: false,
      unavailableReason: "Editorial vocabulary is not available until the dedicated store is present.",
      seriesAvailable: false,
      seriesRefusal: null,
      seriesId: null,
      seriesName: null,
      projectPreferences: [],
      seriesPreferences: [],
      exceptions: [],
      dismissals: [],
      thresholds: [],
      unresolved: [],
    };
  }
  if (probe.status === "partial") {
    throw new EditorialVocabularyError("REFUSED", probe.message);
  }
  const store = await db.editorialVocabularyStore.findUnique({ where: { workspaceId: project.workspaceId } });
  if (store && store.storeVersion !== EDITORIAL_VOCABULARY_STORE_VERSION) {
    throw new EditorialVocabularyError("REFUSED", `Editorial vocabulary store version ${store.storeVersion} is not supported.`);
  }

  let series: { id: string; name: string } | null = null;
  let seriesRefusal: string | null = null;
  try {
    series = await confirmedSeriesForProject(db, projectId);
  } catch (error) {
    if (error instanceof EditorialVocabularyError && error.code === "REFUSED") {
      series = null;
      seriesRefusal = error.message;
    } else {
      throw error;
    }
  }

  const [projectPreferences, seriesPreferences, exceptions, dismissals, thresholds] = await Promise.all([
    db.editorialPreference.findMany({
      where: { workspaceId: project.workspaceId, projectId },
      orderBy: [{ kind: "asc" }, { phraseKey: "asc" }],
    }),
    series
      ? db.editorialPreference.findMany({
          where: { workspaceId: project.workspaceId, seriesId: series.id },
          orderBy: [{ kind: "asc" }, { phraseKey: "asc" }],
        })
      : Promise.resolve([]),
    db.editorialException.findMany({
      where: {
        workspaceId: project.workspaceId,
        OR: [{ projectId }, ...(series ? [{ seriesId: series.id }] : [])],
      },
      orderBy: { createdAt: "asc" },
    }),
    db.editorialDismissal.findMany({
      where: { workspaceId: project.workspaceId, projectId },
      orderBy: { createdAt: "asc" },
    }),
    db.editorialThreshold.findMany({
      where: {
        workspaceId: project.workspaceId,
        OR: [{ projectId }, ...(series ? [{ seriesId: series.id }] : [])],
      },
    }),
  ]);

  const livePreferenceIds = new Set([...projectPreferences, ...seriesPreferences].map((row) => row.id));
  const unresolved = [
    ...exceptions
      .filter((row) => row.citationStatus === "unresolved" || !livePreferenceIds.has(row.preferenceId))
      .map((row) => ({ kind: "exception", id: row.id, preferenceId: row.preferenceId })),
    ...dismissals
      .filter((row) => row.citationStatus === "unresolved" || !livePreferenceIds.has(row.preferenceId))
      .map((row) => ({ kind: "dismissal", id: row.id, preferenceId: row.preferenceId })),
    ...thresholds
      .filter((row) => row.citationStatus === "unresolved" || (row.preferenceId !== null && !livePreferenceIds.has(row.preferenceId)))
      .map((row) => ({ kind: "threshold", id: row.id, preferenceId: row.preferenceId })),
  ];

  return {
    available: true,
    unavailableReason: null,
    seriesAvailable: Boolean(series) && !seriesRefusal,
    seriesRefusal,
    seriesId: series?.id ?? null,
    seriesName: series?.name ?? null,
    projectPreferences: projectPreferences.map((row) => preferenceView(row, false)),
    seriesPreferences: seriesPreferences.map((row) => preferenceView(row, true)),
    exceptions: exceptions.map((row) => ({
      id: row.id,
      preferenceId: row.preferenceId,
      projectId: row.projectId,
      seriesId: row.seriesId,
      contextKind: row.contextKind as EditorialExceptionContext,
      draftId: row.draftId,
      recordId: row.recordId,
      note: row.note,
      citationStatus: (row.citationStatus === "unresolved" || !livePreferenceIds.has(row.preferenceId)
        ? "unresolved"
        : "active") as EditorialCitationStatus,
      createdAt: row.createdAt.toISOString(),
    })),
    dismissals: dismissals.map((row) => ({
      id: row.id,
      preferenceId: row.preferenceId,
      projectId: row.projectId,
      seriesId: row.seriesId,
      draftId: row.draftId,
      recordId: row.recordId,
      revisionNumber: row.revisionNumber,
      startOffset: row.startOffset,
      endOffset: row.endOffset,
      excerpt: row.excerpt,
      reason: row.reason,
      citationStatus: (row.citationStatus === "unresolved" || !livePreferenceIds.has(row.preferenceId)
        ? "unresolved"
        : "active") as EditorialCitationStatus,
      stale: false,
      createdAt: row.createdAt.toISOString(),
    })),
    thresholds: thresholds.map((row) => ({
      id: row.id,
      projectId: row.projectId,
      seriesId: row.seriesId,
      scopeKind: row.scopeKind as EditorialThresholdScope,
      preferenceId: row.preferenceId,
      threshold: row.threshold,
      citationStatus: (row.citationStatus === "unresolved" ||
      (row.preferenceId !== null && !livePreferenceIds.has(row.preferenceId))
        ? "unresolved"
        : "active") as EditorialCitationStatus,
    })),
    unresolved,
  };
}

export async function listSeriesEditorialPreferences(db: DbOrTx, workspaceId: string, seriesId: string) {
  await requireReadyStore(db, workspaceId);
  await requireLiveSeries(db, workspaceId, seriesId);
  const rows = await db.editorialPreference.findMany({
    where: { workspaceId, seriesId },
    orderBy: [{ kind: "asc" }, { phraseKey: "asc" }],
  });
  return rows.map((row) => preferenceView(row, false));
}

export async function addEditorialPreference(
  db: Db,
  input: {
    projectId?: string;
    seriesId?: string;
    workspaceId?: string;
    kind: string;
    phrase: string;
    matchMode?: string;
    note?: string;
    linkedPreferenceIds?: string[];
    actor?: string;
  },
): Promise<EditorialPreferenceView> {
  if (!isEditorialPreferenceKind(input.kind)) {
    throw new EditorialVocabularyError("INVALID", "Choose avoid or preferred.");
  }
  const matchMode = input.matchMode ?? "whole";
  if (!isEditorialMatchMode(matchMode)) {
    throw new EditorialVocabularyError("INVALID", "Match mode must be whole or partial.");
  }
  const phrase = cleanPhrase(input.phrase);
  const note = cleanNote(input.note);
  const actor = input.actor ?? "author";

  return db.$transaction(async (tx) => {
    let workspaceId: string;
    let projectId: string | null = null;
    let seriesId: string | null = null;
    if (input.projectId) {
      const project = await liveProject(tx, input.projectId);
      workspaceId = project.workspaceId;
      projectId = project.id;
    } else if (input.seriesId && input.workspaceId) {
      const series = await requireLiveSeries(tx, input.workspaceId, input.seriesId);
      workspaceId = series.workspaceId;
      seriesId = series.id;
    } else {
      throw new EditorialVocabularyError("INVALID", "Name a project or a confirmed series.");
    }
    await requireReadyStore(tx, workspaceId);
    await ensureStore(tx, workspaceId);
    const linked = [...new Set(input.linkedPreferenceIds ?? [])];
    if (linked.length) {
      const found = await tx.editorialPreference.findMany({
        where: { id: { in: linked }, workspaceId },
        select: { id: true },
      });
      if (found.length !== linked.length) {
        throw new EditorialVocabularyError("INVALID", "A linked preference is missing.");
      }
    }
    const row = await tx.editorialPreference.create({
      data: {
        id: newId("evp"),
        workspaceId,
        projectId,
        seriesId,
        kind: input.kind,
        phrase,
        phraseKey: editorialPhraseKey(phrase),
        matchMode,
        note,
        linkedPreferenceIdsJson: JSON.stringify(linked),
      },
    });
    await writeEditorialAudit(tx, {
      workspaceId,
      projectId,
      seriesId,
      action: "editorial.preference.add",
      actor,
      summary: `Recorded ${input.kind} preference`,
      details: { preferenceId: row.id, kind: row.kind, matchMode: row.matchMode, projectId, seriesId },
    });
    return preferenceView(row, false);
  });
}

export async function updateEditorialPreference(
  db: Db,
  input: {
    preferenceId: string;
    phrase?: string;
    matchMode?: string;
    note?: string;
    linkedPreferenceIds?: string[];
    actor?: string;
  },
): Promise<EditorialPreferenceView> {
  const actor = input.actor ?? "author";
  return db.$transaction(async (tx) => {
    const existing = await tx.editorialPreference.findUnique({ where: { id: input.preferenceId } });
    if (!existing) throw new NotFoundError(`Preference ${input.preferenceId} not found`);
    await requireReadyStore(tx, existing.workspaceId);
    const phrase = input.phrase !== undefined ? cleanPhrase(input.phrase) : existing.phrase;
    const matchMode = input.matchMode ?? existing.matchMode;
    if (!isEditorialMatchMode(matchMode)) {
      throw new EditorialVocabularyError("INVALID", "Match mode must be whole or partial.");
    }
    const note = input.note !== undefined ? cleanNote(input.note) : existing.note;
    const linked = input.linkedPreferenceIds ?? parseLinkedPreferenceIds(existing.linkedPreferenceIdsJson);
    const row = await tx.editorialPreference.update({
      where: { id: existing.id },
      data: {
        phrase,
        phraseKey: editorialPhraseKey(phrase),
        matchMode,
        note,
        linkedPreferenceIdsJson: JSON.stringify(linked),
      },
    });
    await writeEditorialAudit(tx, {
      workspaceId: existing.workspaceId,
      projectId: existing.projectId,
      seriesId: existing.seriesId,
      action: "editorial.preference.update",
      actor,
      summary: "Updated editorial preference",
      details: { preferenceId: row.id, projectId: existing.projectId, seriesId: existing.seriesId },
    });
    return preferenceView(row, false);
  });
}

export async function removeEditorialPreference(db: Db, preferenceId: string, actor = "author"): Promise<void> {
  await db.$transaction(async (tx) => {
    const existing = await tx.editorialPreference.findUnique({ where: { id: preferenceId } });
    if (!existing) throw new NotFoundError(`Preference ${preferenceId} not found`);
    await requireReadyStore(tx, existing.workspaceId);
    await tx.editorialPreference.delete({ where: { id: preferenceId } });
    await writeEditorialAudit(tx, {
      workspaceId: existing.workspaceId,
      projectId: existing.projectId,
      seriesId: existing.seriesId,
      action: "editorial.preference.remove",
      actor,
      summary: "Removed editorial preference",
      details: { preferenceId, projectId: existing.projectId, seriesId: existing.seriesId },
    });
  });
}

export async function addEditorialException(
  db: Db,
  input: {
    projectId: string;
    preferenceId: string;
    contextKind: string;
    draftId?: string | null;
    recordId?: string | null;
    note?: string;
    actor?: string;
  },
): Promise<EditorialExceptionView> {
  if (!isEditorialExceptionContext(input.contextKind)) {
    throw new EditorialVocabularyError("INVALID", "Choose a recorded exception context.");
  }
  const actor = input.actor ?? "author";
  return db.$transaction(async (tx) => {
    const project = await liveProject(tx, input.projectId);
    await requireReadyStore(tx, project.workspaceId);
    await ensureStore(tx, project.workspaceId);
    const preference = await tx.editorialPreference.findUnique({ where: { id: input.preferenceId } });
    if (!preference || preference.workspaceId !== project.workspaceId) {
      throw new EditorialVocabularyError("NOT_FOUND", "That preference is not available.");
    }
    let series: { id: string; name: string } | null = null;
    try {
      series = await confirmedSeriesForProject(tx, project.id);
    } catch (error) {
      if (error instanceof EditorialVocabularyError && error.code === "REFUSED") throw error;
      throw error;
    }
    const ownsPreference =
      preference.projectId === project.id || (series !== null && preference.seriesId === series.id);
    if (!ownsPreference) {
      throw new EditorialVocabularyError("REFUSED", "That preference is not in this book or its confirmed series.");
    }
    const row = await tx.editorialException.create({
      data: {
        id: newId("evx"),
        workspaceId: project.workspaceId,
        projectId: project.id,
        seriesId: null,
        preferenceId: preference.id,
        contextKind: input.contextKind,
        draftId: input.draftId ?? null,
        recordId: input.recordId ?? null,
        note: cleanNote(input.note),
        citationStatus: "active",
      },
    });
    await writeAudit(tx, {
      projectId: project.id,
      action: "editorial.exception.add",
      actor,
      summary: "Recorded editorial exception",
      details: { exceptionId: row.id, preferenceId: preference.id, contextKind: row.contextKind },
    });
    return {
      id: row.id,
      preferenceId: row.preferenceId,
      projectId: row.projectId,
      seriesId: row.seriesId,
      contextKind: row.contextKind as EditorialExceptionContext,
      draftId: row.draftId,
      recordId: row.recordId,
      note: row.note,
      citationStatus: "active",
      createdAt: row.createdAt.toISOString(),
    };
  });
}

export async function addEditorialDismissal(
  db: Db,
  input: {
    projectId: string;
    preferenceId: string;
    draftId?: string | null;
    recordId: string;
    revisionNumber: number;
    startOffset: number;
    endOffset: number;
    excerpt: string;
    reason?: string;
    actor?: string;
  },
): Promise<EditorialDismissalView> {
  const actor = input.actor ?? "author";
  const reason = (input.reason ?? "").trim();
  if (reason.length > MAX_EDITORIAL_REASON_CHARS) {
    throw new EditorialVocabularyError("INVALID", `A reason can have at most ${MAX_EDITORIAL_REASON_CHARS} characters.`);
  }
  return db.$transaction(async (tx) => {
    const project = await liveProject(tx, input.projectId);
    await requireReadyStore(tx, project.workspaceId);
    await ensureStore(tx, project.workspaceId);
    const record = await tx.record.findFirst({
      where: { id: input.recordId, projectId: project.id, trashedAt: null },
      select: { id: true, currentRevision: true, body: true },
    });
    if (!record) throw new NotFoundError(`Record ${input.recordId} not found`);
    const row = await tx.editorialDismissal.create({
      data: {
        id: newId("evd"),
        workspaceId: project.workspaceId,
        projectId: project.id,
        seriesId: null,
        preferenceId: input.preferenceId,
        draftId: input.draftId ?? null,
        recordId: record.id,
        revisionNumber: input.revisionNumber,
        startOffset: input.startOffset,
        endOffset: input.endOffset,
        excerpt: input.excerpt,
        excerptHash: excerptHash(input.excerpt),
        reason,
        citationStatus: "active",
      },
    });
    await writeAudit(tx, {
      projectId: project.id,
      action: "editorial.dismissal.add",
      actor,
      summary: "Dismissed editorial finding",
      details: {
        dismissalId: row.id,
        preferenceId: input.preferenceId,
        recordId: record.id,
        revisionNumber: input.revisionNumber,
      },
    });
    return {
      id: row.id,
      preferenceId: row.preferenceId,
      projectId: row.projectId,
      seriesId: row.seriesId,
      draftId: row.draftId,
      recordId: row.recordId,
      revisionNumber: row.revisionNumber,
      startOffset: row.startOffset,
      endOffset: row.endOffset,
      excerpt: row.excerpt,
      reason: row.reason,
      citationStatus: "active",
      stale: record.currentRevision !== input.revisionNumber,
      createdAt: row.createdAt.toISOString(),
    };
  });
}

export async function promoteDismissalToException(
  db: Db,
  input: { projectId: string; dismissalId: string; confirmed: boolean; actor?: string },
) {
  if (!input.confirmed) {
    throw new EditorialVocabularyError("REFUSED", "Promoting a dismissal to a durable exception needs confirmation.");
  }
  const dismissal = await db.editorialDismissal.findUnique({ where: { id: input.dismissalId } });
  if (!dismissal || dismissal.projectId !== input.projectId) {
    throw new NotFoundError(`Dismissal ${input.dismissalId} not found`);
  }
  return addEditorialException(db, {
    projectId: input.projectId,
    preferenceId: dismissal.preferenceId,
    contextKind: "record",
    draftId: dismissal.draftId,
    recordId: dismissal.recordId,
    note: dismissal.reason,
    actor: input.actor,
  });
}

export async function setEditorialThreshold(
  db: Db,
  input: {
    projectId?: string;
    seriesId?: string;
    workspaceId?: string;
    scopeKind: EditorialThresholdScope;
    preferenceId?: string | null;
    threshold: number | null;
    actor?: string;
  },
) {
  const actor = input.actor ?? "author";
  if (input.threshold !== null && (!Number.isInteger(input.threshold) || input.threshold < 1)) {
    throw new EditorialVocabularyError("INVALID", "A threshold must be a whole number of 1 or greater.");
  }
  return db.$transaction(async (tx) => {
    let workspaceId: string;
    let projectId: string | null = null;
    let seriesId: string | null = null;
    if (input.projectId) {
      const project = await liveProject(tx, input.projectId);
      workspaceId = project.workspaceId;
      projectId = project.id;
    } else if (input.seriesId && input.workspaceId) {
      const series = await requireLiveSeries(tx, input.workspaceId, input.seriesId);
      workspaceId = series.workspaceId;
      seriesId = series.id;
    } else {
      throw new EditorialVocabularyError("INVALID", "Name a project or a confirmed series.");
    }
    await requireReadyStore(tx, workspaceId);
    await ensureStore(tx, workspaceId);
    const preferenceId = input.scopeKind === "term" ? input.preferenceId ?? null : null;
    if (input.scopeKind === "term" && !preferenceId) {
      throw new EditorialVocabularyError("INVALID", "A per-term threshold needs a preference.");
    }
    const existing = await tx.editorialThreshold.findFirst({
      where: { workspaceId, projectId, seriesId, scopeKind: input.scopeKind, preferenceId },
    });
    if (input.threshold === null) {
      if (existing) await tx.editorialThreshold.delete({ where: { id: existing.id } });
    } else if (existing) {
      await tx.editorialThreshold.update({
        where: { id: existing.id },
        data: { threshold: input.threshold, citationStatus: "active" },
      });
    } else {
      await tx.editorialThreshold.create({
        data: {
          id: newId("evt"),
          workspaceId,
          projectId,
          seriesId,
          scopeKind: input.scopeKind,
          preferenceId,
          threshold: input.threshold,
          citationStatus: "active",
        },
      });
    }
    await writeEditorialAudit(tx, {
      workspaceId,
      projectId,
      seriesId,
      action: "editorial.threshold.set",
      actor,
      summary: "Updated editorial overuse threshold",
      details: { projectId, seriesId, scopeKind: input.scopeKind, preferenceId, threshold: input.threshold },
    });
  });
}

export async function previewSeriesEditorialDeletion(db: DbOrTx, seriesId: string) {
  const probe = await probeEditorialSchema(db);
  if (probe.status !== "ready") {
    return {
      seriesOwned: [] as Array<{ kind: string; id: string; label: string }>,
      survivingCitations: [] as Array<{ kind: string; id: string; projectId: string | null; preferenceId: string | null; label: string }>,
    };
  }
  const series = await db.series.findUnique({ where: { id: seriesId } });
  if (!series) throw new NotFoundError(`Series ${seriesId} not found`);
  const [preferences, exceptions, dismissals, thresholds] = await Promise.all([
    db.editorialPreference.findMany({ where: { seriesId } }),
    db.editorialException.findMany({ where: { seriesId } }),
    db.editorialDismissal.findMany({ where: { seriesId } }),
    db.editorialThreshold.findMany({ where: { seriesId } }),
  ]);
  const preferenceIds = preferences.map((row) => row.id);
  const surviving =
    preferenceIds.length === 0
      ? []
      : await Promise.all([
          db.editorialException.findMany({
            where: { preferenceId: { in: preferenceIds }, projectId: { not: null } },
          }),
          db.editorialDismissal.findMany({
            where: { preferenceId: { in: preferenceIds }, projectId: { not: null } },
          }),
          db.editorialThreshold.findMany({
            where: { preferenceId: { in: preferenceIds }, projectId: { not: null } },
          }),
        ]);
  return {
    seriesOwned: [
      ...preferences.map((row) => ({
        kind: "preference",
        id: row.id,
        label: `${row.kind} preference ${row.id}: ${row.phrase}`,
      })),
      ...exceptions.map((row) => ({
        kind: "exception",
        id: row.id,
        label: `series exception ${row.id} citing preference ${row.preferenceId}`,
      })),
      ...dismissals.map((row) => ({
        kind: "dismissal",
        id: row.id,
        label: `series dismissal ${row.id} citing preference ${row.preferenceId}`,
      })),
      ...thresholds.map((row) => ({
        kind: "threshold",
        id: row.id,
        label: `series threshold ${row.id}${row.preferenceId ? ` citing preference ${row.preferenceId}` : " (global)"}`,
      })),
    ],
    survivingCitations: [
      ...surviving[0].map((row) => ({
        kind: "exception",
        id: row.id,
        projectId: row.projectId,
        preferenceId: row.preferenceId,
        label: `book exception ${row.id} in ${row.projectId} citing preference ${row.preferenceId}`,
      })),
      ...surviving[1].map((row) => ({
        kind: "dismissal",
        id: row.id,
        projectId: row.projectId,
        preferenceId: row.preferenceId,
        label: `book dismissal ${row.id} in ${row.projectId} citing preference ${row.preferenceId}`,
      })),
      ...surviving[2].map((row) => ({
        kind: "threshold",
        id: row.id,
        projectId: row.projectId,
        preferenceId: row.preferenceId,
        label: `book threshold ${row.id} in ${row.projectId}${row.preferenceId ? ` citing preference ${row.preferenceId}` : ""}`,
      })),
    ],
  };
}

export async function deleteSeriesOwnedEditorialRowsInTx(tx: Tx, seriesId: string) {
  const probe = await probeEditorialSchema(tx);
  if (probe.status !== "ready") return;
  const preferences = await tx.editorialPreference.findMany({ where: { seriesId }, select: { id: true } });
  const preferenceIds = preferences.map((row) => row.id);
  if (preferenceIds.length) {
    await tx.editorialException.updateMany({
      where: { preferenceId: { in: preferenceIds }, projectId: { not: null } },
      data: { citationStatus: "unresolved" },
    });
    await tx.editorialDismissal.updateMany({
      where: { preferenceId: { in: preferenceIds }, projectId: { not: null } },
      data: { citationStatus: "unresolved" },
    });
    await tx.editorialThreshold.updateMany({
      where: { preferenceId: { in: preferenceIds }, projectId: { not: null } },
      data: { citationStatus: "unresolved" },
    });
  }
  await tx.editorialDismissal.deleteMany({ where: { seriesId } });
  await tx.editorialException.deleteMany({ where: { seriesId } });
  await tx.editorialThreshold.deleteMany({ where: { seriesId } });
  await tx.editorialPreference.deleteMany({ where: { seriesId } });
}

export async function deleteProjectOwnedEditorialRowsInTx(tx: Tx, projectId: string) {
  const probe = await probeEditorialSchema(tx);
  if (probe.status !== "ready") return;
  await tx.editorialDismissal.deleteMany({ where: { projectId } });
  await tx.editorialException.deleteMany({ where: { projectId } });
  await tx.editorialThreshold.deleteMany({ where: { projectId } });
  await tx.editorialPreference.deleteMany({ where: { projectId } });
}

export async function deleteWorkspaceEditorialStoreInTx(tx: Tx, workspaceId: string) {
  const probe = await probeEditorialSchema(tx);
  if (probe.status !== "ready") return;
  await tx.editorialVocabularyStore.deleteMany({ where: { workspaceId } });
}

export function editorialUnavailableIssue(message: string) {
  return errorIssue("EDITORIAL_UNAVAILABLE", message);
}

export { MutationRejectedError };
