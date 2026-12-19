import { isManuscriptType, type RecordType } from "@/domain/recordTypes";
import { isRecordRelationEndpoint } from "@/world/recordRelations";

/** Custom RecordRelation label used for a simple explicit reference link. */
export const SIMPLE_REFERENCE_LINK_LABEL = "Linked";

export type ExplicitLinkStore = "record_link" | "record_relation" | "place_relation";

export type ExplicitLinkAvailability = "this-book" | "series" | "unavailable";

export function canCreateSimpleReferenceLink(type: RecordType, fields: unknown): boolean {
  if (isManuscriptType(type)) return true;
  return isRecordRelationEndpoint(type, fields);
}

export function isComputedMentionKind(kind: string): boolean {
  return kind === "manuscript_name" || kind === "cross_ref";
}
