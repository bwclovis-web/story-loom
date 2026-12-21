import { isGlossaryTermType } from "@/domain/glossaryTerm";
import { isLinkableReferenceType, RECORD_TYPES, type RecordType } from "@/domain/recordTypes";

/**
 * Types Weave may cite. Glossary terms stay available through
 * listAvailableReferences, but they are not Weave citations.
 */
export const WEAVE_CITATION_TYPES: readonly RecordType[] = RECORD_TYPES.filter(
  (type) => isLinkableReferenceType(type) && !isGlossaryTermType(type),
);

/**
 * Manuscript RecordLink creation. Glossary terms stay linkable as standalone
 * references; new manuscript term links wait for a connectivity contract.
 */
export function canCreateManuscriptReferenceLink(type: RecordType): boolean {
  return isLinkableReferenceType(type) && !isGlossaryTermType(type);
}

/**
 * Fail-closed rule for relationship writers that currently treat every
 * linkable reference as eligible. Search, inspection, and availability stay
 * on `isLinkableReferenceType`.
 */
export function canUseGlossaryTermOnUnsupportedRelationship(type: string): boolean {
  return !isGlossaryTermType(type);
}
