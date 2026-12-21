import { isWorldScope, type WorldScope } from "@/domain/assignments";
import {
  emptyGlossaryTerm,
  GLOSSARY_TERM_KEY,
  glossaryTermWriteProblems,
  isGlossaryTermType,
  readGlossaryTerm,
  withGlossaryTerm,
  type GlossaryTermV1,
} from "@/domain/glossaryTerm";
import { errorIssue } from "@/domain/issues";
import type { JsonObject } from "@/domain/json";
import type { RecordView } from "@/domain/records";
import { isAuthorityStatus, type AuthorityStatus } from "@/domain/statuses";
import type { Db, DbOrTx } from "../db";
import { MutationRejectedError, NotFoundError } from "./errors";
import { applyMutations, restoreTrashBatch, trashRecord, type MutationContext } from "./mutationService";
import { listAvailableReferences, resolveAvailableReference } from "./seriesBibleService";

const UI_ACTOR = "author";

function uiContext(projectId: string): MutationContext {
  return {
    projectId,
    actor: UI_ACTOR,
    source: { kind: "ui" },
    scope: "reference",
    protectedOverrides: new Set(),
  };
}

function rejected(message: string, recordId?: string): MutationRejectedError {
  return new MutationRejectedError([errorIssue("INVALID_CHANGE", message, recordId ? { recordId } : {})]);
}

export interface GlossaryCitationView {
  recordId: string;
  title: string | null;
  unresolved: boolean;
}

export interface GlossaryTermView {
  record: RecordView;
  term: GlossaryTermV1;
  home: boolean;
  homeProjectId: string;
  citations: GlossaryCitationView[];
}

export interface GlossaryListQuery {
  q?: string;
  category?: string;
  authorityStatus?: string;
  associationKind?: string;
  scope?: "book" | "series" | "all";
  letter?: string;
}

function matchesQuery(view: GlossaryTermView, query: GlossaryListQuery): boolean {
  const needle = (query.q ?? "").normalize("NFC").trim().toLocaleLowerCase();
  if (needle) {
    const hay = [view.record.title, view.term.definition, ...view.term.alternatives].join("\n").toLocaleLowerCase();
    if (!hay.includes(needle)) return false;
  }
  if (query.category?.trim()) {
    const category = query.category.trim().toLocaleLowerCase();
    if (!view.term.categories.some((item) => item.toLocaleLowerCase() === category)) return false;
  }
  if (query.authorityStatus && isAuthorityStatus(query.authorityStatus) && view.record.authorityStatus !== query.authorityStatus) {
    return false;
  }
  if (query.associationKind?.trim()) {
    if (!view.term.associations.some((item) => item.kind === query.associationKind)) return false;
  }
  if (query.scope === "book" && (view.record.worldScope === "series" || view.home === false)) return false;
  if (query.scope === "series" && view.record.worldScope !== "series") return false;
  if (query.letter?.trim()) {
    const letter = query.letter.trim().toLocaleUpperCase();
    const first = view.record.title.trim().charAt(0).toLocaleUpperCase();
    if (letter === "#") {
      if (/[A-Z]/.test(first)) return false;
    } else if (first !== letter) {
      return false;
    }
  }
  return true;
}

async function citationViews(db: DbOrTx, projectId: string, term: GlossaryTermV1): Promise<GlossaryCitationView[]> {
  const ids = [...new Set([...term.citations, ...term.associations.flatMap((item) => (item.recordId ? [item.recordId] : []))])];
  const views: GlossaryCitationView[] = [];
  for (const recordId of ids) {
    const resolved = await resolveAvailableReference(db, projectId, recordId);
    views.push({
      recordId,
      title: resolved?.record.title ?? null,
      unresolved: !resolved,
    });
  }
  return views;
}

async function toView(db: DbOrTx, projectId: string, record: RecordView, home: boolean): Promise<GlossaryTermView> {
  const term = readGlossaryTerm(record.fields);
  return {
    record,
    term,
    home,
    homeProjectId: record.projectId,
    citations: await citationViews(db, projectId, term),
  };
}

export async function listGlossaryTerms(db: DbOrTx, projectId: string, query: GlossaryListQuery = {}): Promise<GlossaryTermView[]> {
  const available = await listAvailableReferences(db, projectId, { types: ["glossary_term"] });
  const views: GlossaryTermView[] = [];
  for (const entry of available) {
    if (!isGlossaryTermType(entry.record.type)) continue;
    views.push(await toView(db, projectId, entry.record, !entry.isShared));
  }
  return views
    .filter((view) => matchesQuery(view, query))
    .sort((left, right) => left.record.title.localeCompare(right.record.title) || left.record.id.localeCompare(right.record.id));
}

export async function getGlossaryTerm(db: DbOrTx, projectId: string, recordId: string): Promise<GlossaryTermView> {
  const resolved = await resolveAvailableReference(db, projectId, recordId);
  if (!resolved || !isGlossaryTermType(resolved.record.type)) {
    throw new NotFoundError(`Glossary term ${recordId} not found`);
  }
  return toView(db, projectId, resolved.record, !resolved.isShared);
}

function parseTermInput(input: Partial<GlossaryTermV1> | undefined): GlossaryTermV1 {
  const base = emptyGlossaryTerm();
  const next: GlossaryTermV1 = {
    ...base,
    ...input,
    version: 1,
    definition: input?.definition ?? "",
    alternatives: input?.alternatives ?? [],
    pronunciation: input?.pronunciation ?? "",
    examples: input?.examples ?? [],
    categories: input?.categories ?? [],
    associations: input?.associations ?? [],
    citations: input?.citations ?? [],
    visibility: input?.visibility ?? "author",
  };
  const problems = glossaryTermWriteProblems(next);
  if (problems.length) throw rejected(problems[0]!.message);
  return readGlossaryTerm({ [GLOSSARY_TERM_KEY]: next });
}

export async function createGlossaryTerm(
  db: Db,
  projectId: string,
  input: {
    title: string;
    body?: string;
    term?: Partial<GlossaryTermV1>;
    authorityStatus?: AuthorityStatus;
    worldScope?: WorldScope | null;
  },
): Promise<GlossaryTermView> {
  const title = input.title.trim();
  if (!title) throw rejected("Give the glossary term a canonical form.");
  const term = parseTermInput(input.term);
  const fields = withGlossaryTerm({}, term);
  const worldScope = input.worldScope && isWorldScope(input.worldScope) ? input.worldScope : null;
  const batch = await applyMutations(
    db,
    uiContext(projectId),
    [
      {
        kind: "create_record",
        type: "glossary_term",
        title,
        body: input.body ?? "",
        fields,
        authorityStatus: input.authorityStatus ?? "draft",
        worldScope,
      },
    ],
    { action: "record.create", summary: `Created glossary term "${title}"` },
  );
  return getGlossaryTerm(db, projectId, batch.outcomes[0]!.recordId);
}

async function requireHomeTerm(db: Db, projectId: string, recordId: string): Promise<RecordView> {
  const view = await getGlossaryTerm(db, projectId, recordId);
  if (!view.home) throw rejected("Series-shared glossary terms are edited in the home book.", recordId);
  return view.record;
}

export async function updateGlossaryTerm(
  db: Db,
  projectId: string,
  input: {
    recordId: string;
    expectedRevision: number;
    title?: string;
    body?: string;
    term?: Partial<GlossaryTermV1>;
    authorityStatus?: AuthorityStatus;
  },
): Promise<GlossaryTermView> {
  const current = await requireHomeTerm(db, projectId, input.recordId);
  const term = parseTermInput({ ...readGlossaryTerm(current.fields), ...input.term });
  const fields: JsonObject = withGlossaryTerm(current.fields, term);
  await applyMutations(
    db,
    uiContext(projectId),
    [
      {
        kind: "update_record",
        recordId: current.id,
        expectedRevision: input.expectedRevision,
        changes: {
          title: input.title,
          body: input.body,
          fields: { set: fields, unset: [] },
        },
        authorityStatus: input.authorityStatus,
      },
    ],
    { action: "record.update", summary: `Edited glossary term "${input.title ?? current.title}"` },
  );
  return getGlossaryTerm(db, projectId, current.id);
}

export async function approveGlossaryTerm(
  db: Db,
  projectId: string,
  input: { recordId: string; expectedRevision: number },
): Promise<GlossaryTermView> {
  const current = await requireHomeTerm(db, projectId, input.recordId);
  await applyMutations(
    db,
    uiContext(projectId),
    [
      {
        kind: "set_authority_status",
        recordId: current.id,
        expectedRevision: input.expectedRevision,
        status: "approved",
      },
    ],
    { action: "record.update", summary: `Approved glossary term "${current.title}"` },
  );
  return getGlossaryTerm(db, projectId, current.id);
}

export async function trashGlossaryTerm(db: Db, projectId: string, recordId: string): Promise<{ batchId: string }> {
  await requireHomeTerm(db, projectId, recordId);
  const batch = await trashRecord(db, { projectId, recordId, actor: UI_ACTOR, unlockProtected: false });
  return { batchId: batch.batchId };
}

export async function restoreGlossaryTerm(db: Db, projectId: string, recordId: string): Promise<GlossaryTermView> {
  const row = await db.record.findFirst({
    where: { id: recordId, projectId, type: "glossary_term" },
    select: { trashBatchId: true, trashedAt: true },
  });
  if (!row?.trashedAt || !row.trashBatchId) throw new NotFoundError(`Trashed glossary term ${recordId} not found`);
  await restoreTrashBatch(db, { projectId, batchId: row.trashBatchId, actor: UI_ACTOR });
  return getGlossaryTerm(db, projectId, recordId);
}

export async function listTrashedGlossaryTerms(db: DbOrTx, projectId: string): Promise<Array<{ id: string; title: string }>> {
  const rows = await db.record.findMany({
    where: { projectId, type: "glossary_term", trashedAt: { not: null } },
    orderBy: [{ title: "asc" }, { id: "asc" }],
    select: { id: true, title: true },
  });
  return rows;
}
