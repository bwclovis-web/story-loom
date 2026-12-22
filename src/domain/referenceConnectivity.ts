import { isGlossaryTermType } from "@/domain/glossaryTerm";
import { canCreateManuscriptReferenceLink, isSimpleWorldLinkType } from "@/domain/referenceCapabilities";
import { isManuscriptType, requiresParent, type RecordType } from "@/domain/recordTypes";
import { isRecordRelationEndpoint } from "@/world/recordRelations";
import { worldbuildingKindFromFields } from "@/world/worldKinds";

/** Custom RecordRelation label used for a simple explicit reference link. */
export const SIMPLE_REFERENCE_LINK_LABEL = "Linked";

export type ExplicitLinkStore = "record_link" | "record_relation" | "place_relation";

export type ExplicitLinkAvailability = "this-book" | "series" | "sibling-book" | "unavailable";

/** Linking operations that reuse the shared picker. Reading availability is separate. */
export type LinkingOperation = "explicit-link" | "record-relation" | "place-relation";

export type LinkingIneligibleCode =
  | "sibling-read-only"
  | "manuscript-same-project"
  | "manuscript-target"
  | "relation-endpoint"
  | "place-target"
  | "source-cannot-link"
  | "nested-record"
  | "glossary-term";

/** Why this record cannot start a simple explicit link. Null means it can. */
export function simpleLinkSourceIneligibleReason(
  type: RecordType,
  fields: unknown,
): Extract<LinkingIneligibleCode, "nested-record" | "glossary-term" | "source-cannot-link"> | null {
  if (canCreateSimpleReferenceLink(type, fields)) return null;
  if (requiresParent(type)) return "nested-record";
  if (isGlossaryTermType(type)) return "glossary-term";
  return "source-cannot-link";
}

function nestedOrGlossaryReason(
  type: RecordType,
): Extract<LinkingIneligibleCode, "nested-record" | "glossary-term"> | null {
  if (requiresParent(type)) return "nested-record";
  if (isGlossaryTermType(type)) return "glossary-term";
  return null;
}

/** Simple explicit world links may use any standalone reference except a glossary term. */
export function isSimpleWorldLinkEndpoint(type: RecordType, _fields?: unknown): boolean {
  return isSimpleWorldLinkType(type);
}

export function canCreateSimpleReferenceLink(type: RecordType, fields: unknown): boolean {
  if (isManuscriptType(type)) return true;
  return isSimpleWorldLinkEndpoint(type, fields);
}

export function isComputedMentionKind(kind: string): boolean {
  return kind === "manuscript_name" || kind === "cross_ref";
}

export function isPlaceRecord(type: RecordType, fields: unknown): boolean {
  return type === "worldbuilding" && worldbuildingKindFromFields(fields) === "place";
}

/**
 * Why a readable reference cannot be chosen for this linking operation.
 * Null means the target is eligible. General availability is unchanged.
 */
export function linkingTargetIneligibleReason(input: {
  operation: LinkingOperation;
  viewingProjectId: string;
  source: { type: RecordType; fields: unknown; home: boolean };
  target: { type: RecordType; fields: unknown; projectId: string; home: boolean };
}): LinkingIneligibleCode | null {
  if (input.source.home) return "sibling-read-only";

  if (input.operation === "explicit-link") {
    const sourceReason = simpleLinkSourceIneligibleReason(input.source.type, input.source.fields);
    if (sourceReason) return sourceReason;
    if (isManuscriptType(input.source.type)) {
      if (!canCreateManuscriptReferenceLink(input.target.type)) return "manuscript-target";
      if (input.target.home || input.target.projectId !== input.viewingProjectId) return "manuscript-same-project";
      return null;
    }
    if (!isSimpleWorldLinkEndpoint(input.target.type, input.target.fields)) {
      return nestedOrGlossaryReason(input.target.type) ?? "relation-endpoint";
    }
    return null;
  }

  if (input.operation === "record-relation") {
    if (!isRecordRelationEndpoint(input.source.type, input.source.fields)) {
      return nestedOrGlossaryReason(input.source.type) ?? "source-cannot-link";
    }
    if (!isRecordRelationEndpoint(input.target.type, input.target.fields)) {
      return nestedOrGlossaryReason(input.target.type) ?? "relation-endpoint";
    }
    return null;
  }

  if (!isPlaceRecord(input.source.type, input.source.fields)) {
    return nestedOrGlossaryReason(input.source.type) ?? "source-cannot-link";
  }
  if (!isPlaceRecord(input.target.type, input.target.fields)) return "place-target";
  return null;
}
