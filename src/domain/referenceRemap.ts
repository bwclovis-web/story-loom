import { sha256, stableStringify, type JsonObject, type JsonValue } from "@/domain/json";
import { CHARACTER_DEVELOPMENT_KEY } from "@/domain/characterDevelopment";

export const REFERENCE_REMAP_KIND = "reference-remap-preview" as const;

export const REFERENCE_REMAP_SUPPORTED_KINDS = [
  "manuscript_link",
  "reading_pin",
  "world_map_pin",
  "board_card",
  "board_card_image",
  "world_map_image",
  "place_relation",
  "record_relation",
  "structured_field",
] as const;

export type ReferenceRemapSupportedKind = (typeof REFERENCE_REMAP_SUPPORTED_KINDS)[number];

export const REFERENCE_REMAP_DEFERRED_KINDS = [
  "weave_world_ref",
  "established_fact",
  "fact_evidence",
  "character_development",
  "scene_location",
] as const;

export interface ReferenceRemapDependent {
  id: string;
  kind: string;
  dependentId: string;
  projectId: string;
  projectTitle: string;
  citedId: string;
  proposedId: string | null;
  supported: boolean;
  available: boolean;
  blocking: boolean;
  explanation: string;
}

export interface ReferenceRemapPreview {
  kind: typeof REFERENCE_REMAP_KIND;
  viewingProjectId: string;
  sourceRecordId: string;
  sourceTitle: string;
  copyRecordId: string;
  copyTitle: string;
  copyProjectId: string;
  dependents: ReferenceRemapDependent[];
  canApply: boolean;
  blockers: string[];
  writesNothing: true;
  previewToken: string;
}

export function isReferenceRemapSupportedKind(kind: string): kind is ReferenceRemapSupportedKind {
  return (REFERENCE_REMAP_SUPPORTED_KINDS as readonly string[]).includes(kind);
}

export function referenceRemapToken(preview: Omit<ReferenceRemapPreview, "previewToken">): string {
  return sha256(
    stableStringify({
      kind: preview.kind,
      viewingProjectId: preview.viewingProjectId,
      sourceRecordId: preview.sourceRecordId,
      copyRecordId: preview.copyRecordId,
      copyProjectId: preview.copyProjectId,
      dependents: preview.dependents,
      writesNothing: preview.writesNothing,
    }),
  );
}

export function selectedRemapDependentIdsFromForm(formData: FormData): string[] {
  const selected: string[] = [];
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("remap:") || String(value) !== "remap") continue;
    const id = key.slice("remap:".length).trim();
    if (id) selected.push(id);
  }
  return [...new Set(selected)];
}

const RECORD_ID_KEYS = new Set([
  "recordId",
  "relationshipRecordId",
  "chapterRecordId",
  "sceneRecordId",
  "referenceRecordId",
  "foundationRecordId",
]);
const RECORD_ID_LIST_KEYS = new Set(["participantRecordIds", "linkedRecordIds"]);

/** Replace supported structured record IDs. Character-development JSON stays unchanged. */
export function remapStructuredRecordIds(
  fields: JsonObject,
  fromRecordId: string,
  toRecordId: string,
): { fields: JsonObject; changed: boolean } {
  const next = remapValue(fields, fromRecordId, toRecordId, true) as JsonObject;
  return { fields: next, changed: stableStringify(next) !== stableStringify(fields) };
}

function remapValue(value: JsonValue, fromRecordId: string, toRecordId: string, topLevel: boolean): JsonValue {
  if (Array.isArray(value)) {
    return value.map((item) => remapValue(item, fromRecordId, toRecordId, false));
  }
  if (!value || typeof value !== "object") return value;
  const out: JsonObject = {};
  for (const [key, child] of Object.entries(value)) {
    if (topLevel && key === CHARACTER_DEVELOPMENT_KEY) {
      out[key] = child;
      continue;
    }
    if (RECORD_ID_KEYS.has(key) && child === fromRecordId) {
      out[key] = toRecordId;
      continue;
    }
    if (RECORD_ID_LIST_KEYS.has(key) && Array.isArray(child)) {
      out[key] = child.map((item) => (item === fromRecordId ? toRecordId : item));
      continue;
    }
    out[key] = remapValue(child, fromRecordId, toRecordId, false);
  }
  return out;
}

export function structuredFieldsCiteRecord(fields: unknown, recordId: string): boolean {
  return citeWalk(fields, recordId, true);
}

function citeWalk(value: unknown, recordId: string, topLevel: boolean): boolean {
  if (Array.isArray(value)) return value.some((item) => citeWalk(item, recordId, false));
  if (!value || typeof value !== "object") return false;
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (topLevel && key === CHARACTER_DEVELOPMENT_KEY) continue;
    if (RECORD_ID_KEYS.has(key) && child === recordId) return true;
    if (RECORD_ID_LIST_KEYS.has(key) && Array.isArray(child) && child.includes(recordId)) return true;
    if (citeWalk(child, recordId, false)) return true;
  }
  return false;
}
