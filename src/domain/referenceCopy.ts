import { sha256, stableStringify, type JsonObject } from "@/domain/json";
import { isWorldReferenceType } from "@/domain/worldProfile";
import type { AuthorityStatus } from "@/domain/statuses";
import { isAuthorityStatus } from "@/domain/statuses";

export const REFERENCE_COPY_KIND = "reference_copy" as const;
export const REFERENCE_COPY_PROVENANCE_PREFIX = "reference_copy:v1:";

const RECORD_ID_KEYS = new Set([
  "recordId",
  "relationshipRecordId",
  "chapterRecordId",
  "sceneRecordId",
  "referenceRecordId",
  "foundationRecordId",
]);

const RECORD_ID_LIST_KEYS = new Set(["participantRecordIds", "linkedRecordIds"]);

export interface ReferenceCopyProvenance {
  sourceProjectId: string;
  sourceRecordId: string;
  sourceRevision: number;
  sourceAuthorityStatus: AuthorityStatus;
  sourceTitle: string;
  destinationProjectId: string;
  copiedAt: string;
}

export interface StructuredReferenceIds {
  recordIds: string[];
  relationIds: string[];
}

export function isCopyableWorldReferenceType(type: string): boolean {
  return isWorldReferenceType(type) && type !== "glossary_term";
}

export function encodeReferenceCopyProvenance(provenance: ReferenceCopyProvenance): string {
  return `${REFERENCE_COPY_PROVENANCE_PREFIX}${stableStringify(provenance)}`;
}

export function decodeReferenceCopyProvenance(label: string | null | undefined): ReferenceCopyProvenance | null {
  if (!label || !label.startsWith(REFERENCE_COPY_PROVENANCE_PREFIX)) return null;
  try {
    const parsed: unknown = JSON.parse(label.slice(REFERENCE_COPY_PROVENANCE_PREFIX.length));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const row = parsed as Record<string, unknown>;
    if (
      typeof row.sourceProjectId !== "string" ||
      typeof row.sourceRecordId !== "string" ||
      typeof row.sourceRevision !== "number" ||
      !Number.isInteger(row.sourceRevision) ||
      typeof row.sourceAuthorityStatus !== "string" ||
      !isAuthorityStatus(row.sourceAuthorityStatus) ||
      typeof row.sourceTitle !== "string" ||
      typeof row.destinationProjectId !== "string" ||
      typeof row.copiedAt !== "string"
    ) {
      return null;
    }
    return {
      sourceProjectId: row.sourceProjectId,
      sourceRecordId: row.sourceRecordId,
      sourceRevision: row.sourceRevision,
      sourceAuthorityStatus: row.sourceAuthorityStatus,
      sourceTitle: row.sourceTitle,
      destinationProjectId: row.destinationProjectId,
      copiedAt: row.copiedAt,
    };
  } catch {
    return null;
  }
}

export function collectStructuredReferenceIds(fields: JsonObject | unknown): StructuredReferenceIds {
  const recordIds = new Set<string>();
  const relationIds = new Set<string>();
  walk(fields, recordIds, relationIds);
  return {
    recordIds: [...recordIds].sort(),
    relationIds: [...relationIds].sort(),
  };
}

function walk(value: unknown, recordIds: Set<string>, relationIds: Set<string>): void {
  if (Array.isArray(value)) {
    for (const item of value) walk(item, recordIds, relationIds);
    return;
  }
  if (!value || typeof value !== "object") return;
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (RECORD_ID_KEYS.has(key) && typeof child === "string" && child.trim()) {
      recordIds.add(child.trim());
      continue;
    }
    if (key === "relationId" && typeof child === "string" && child.trim()) {
      relationIds.add(child.trim());
      continue;
    }
    if (RECORD_ID_LIST_KEYS.has(key) && Array.isArray(child)) {
      for (const item of child) {
        if (typeof item === "string" && item.trim()) recordIds.add(item.trim());
      }
      continue;
    }
    walk(child, recordIds, relationIds);
  }
}

export function referenceCopyRenameKey(sourceRecordId: string, destinationProjectId: string): string {
  return `${sourceRecordId}::${destinationProjectId}`;
}

export function referenceCopyToken(preview: unknown): string {
  return sha256(stableStringify(preview));
}

export function normalizeCopyTitle(title: string): string {
  return title.trim().replace(/\s+/g, " ");
}

export function titlesCollide(left: string, right: string): boolean {
  return normalizeCopyTitle(left).toLocaleLowerCase() === normalizeCopyTitle(right).toLocaleLowerCase();
}
