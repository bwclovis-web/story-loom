import type { DbOrTx } from "../db";
import { EDITORIAL_VOCABULARY_STORE_VERSION } from "@/domain/editorialVocabulary";

const TABLES = [
  "EditorialVocabularyStore",
  "EditorialPreference",
  "EditorialException",
  "EditorialDismissal",
  "EditorialThreshold",
] as const;

const REQUIRED_COLUMNS: Record<(typeof TABLES)[number], readonly string[]> = {
  EditorialVocabularyStore: ["workspaceId", "storeVersion", "updatedAt"],
  EditorialPreference: [
    "id",
    "workspaceId",
    "projectId",
    "seriesId",
    "kind",
    "phrase",
    "phraseKey",
    "matchMode",
    "note",
    "linkedPreferenceIdsJson",
    "createdAt",
    "updatedAt",
  ],
  EditorialException: [
    "id",
    "workspaceId",
    "projectId",
    "seriesId",
    "preferenceId",
    "contextKind",
    "draftId",
    "recordId",
    "note",
    "citationStatus",
    "createdAt",
    "updatedAt",
  ],
  EditorialDismissal: [
    "id",
    "workspaceId",
    "projectId",
    "seriesId",
    "preferenceId",
    "draftId",
    "recordId",
    "revisionNumber",
    "startOffset",
    "endOffset",
    "excerpt",
    "excerptHash",
    "reason",
    "citationStatus",
    "createdAt",
  ],
  EditorialThreshold: [
    "id",
    "workspaceId",
    "projectId",
    "seriesId",
    "scopeKind",
    "preferenceId",
    "threshold",
    "citationStatus",
    "createdAt",
    "updatedAt",
  ],
};

export type EditorialSchemaProbe =
  | { status: "absent" }
  | { status: "partial"; message: string }
  | { status: "ready" };

async function tableColumns(db: DbOrTx, table: string): Promise<Set<string>> {
  const rows = await db.$queryRawUnsafe<Array<{ name: string }>>(`PRAGMA table_info("${table}")`);
  return new Set(rows.map((row) => String(row.name)));
}

/** Distinguishes no editorial tables, a complete store, and a half-applied schema. */
export async function probeEditorialSchema(db: DbOrTx): Promise<EditorialSchemaProbe> {
  const rows = await db.$queryRawUnsafe<Array<{ name: string }>>(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name IN (${TABLES.map((name) => `'${name}'`).join(", ")})`,
  );
  const present = new Set(rows.map((row) => String(row.name)));
  if (present.size === 0) return { status: "absent" };
  if (present.size !== TABLES.length) {
    return {
      status: "partial",
      message: `Editorial vocabulary schema is partial (${TABLES.map((name) => `${name}=${present.has(name) ? "present" : "absent"}`).join(", ")}).`,
    };
  }
  const missing: string[] = [];
  for (const table of TABLES) {
    const columns = await tableColumns(db, table);
    for (const column of REQUIRED_COLUMNS[table]) {
      if (!columns.has(column)) missing.push(`${table}.${column}`);
    }
  }
  if (missing.length > 0) {
    return { status: "partial", message: `Editorial vocabulary schema is partial (missing ${missing.join(", ")}).` };
  }
  return { status: "ready" };
}

export function editorialSchemaRequiredMessage(probe: Exclude<EditorialSchemaProbe, { status: "ready" }>): string {
  if (probe.status === "absent") {
    return "This backup is format version 3 and needs the editorial vocabulary tables. This database has none. Restore will not create them. Use a database that already has those tables, or the SQLite snapshot for a full copy.";
  }
  return `${probe.message} Restore will not migrate this database.`;
}

export async function readEditorialStoreVersion(db: DbOrTx, workspaceId: string): Promise<number | null> {
  const probe = await probeEditorialSchema(db);
  if (probe.status !== "ready") return null;
  const row = await db.editorialVocabularyStore.findUnique({ where: { workspaceId } });
  return row?.storeVersion ?? EDITORIAL_VOCABULARY_STORE_VERSION;
}

export async function assertEditorialStoreWritable(db: DbOrTx, workspaceId: string): Promise<EditorialSchemaProbe> {
  const probe = await probeEditorialSchema(db);
  if (probe.status !== "ready") return probe;
  const row = await db.editorialVocabularyStore.findUnique({ where: { workspaceId } });
  if (row && row.storeVersion !== EDITORIAL_VOCABULARY_STORE_VERSION) {
    return {
      status: "partial",
      message: `Editorial vocabulary store version ${row.storeVersion} is not supported.`,
    };
  }
  return probe;
}
