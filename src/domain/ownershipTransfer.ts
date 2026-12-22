import { sha256, stableStringify } from "@/domain/json";

export const OWNERSHIP_TRANSFER_PREVIEW_KIND = "ownership-transfer-preview" as const;

/** Eligible live World references. Glossary terms stay on the glossary host. */
export const TRANSFERABLE_WORLD_REFERENCE_TYPES = [
  "character_dossier",
  "worldbuilding",
  "rules_glossary",
  "research_note",
  "canon_decision",
  "continuity_note",
  "reference_note",
] as const;

export function isTransferableWorldReferenceType(type: string): boolean {
  return (TRANSFERABLE_WORLD_REFERENCE_TYPES as readonly string[]).includes(type);
}

export interface OwnershipTransferDependent {
  id: string;
  kind: string;
  dependentId: string;
  recordId: string;
  recordTitle: string;
  viewingProjectId: string;
  viewingTitle: string;
  blocking: boolean;
  explanation: string;
}

export interface OwnershipTransferAvailability {
  recordId: string;
  recordTitle: string;
  viewingProjectId: string;
  viewingTitle: string;
  currentAvailable: boolean;
  hypotheticalAvailable: boolean;
}

export interface OwnershipTransferItem {
  recordId: string;
  title: string;
  type: string;
  fromProjectId: string;
  fromTitle: string;
  toProjectId: string;
  toTitle: string;
  currentRevision: number;
  storedScope: string | null;
  protected: boolean;
  authorityStatus: string;
  imageIds: string[];
  proofreadRunIds: string[];
  nextSequence: number;
  dependents: OwnershipTransferDependent[];
  blockers: string[];
}

export interface OwnershipTransferPreview {
  kind: typeof OWNERSHIP_TRANSFER_PREVIEW_KIND;
  viewingProjectId: string;
  workspaceId: string;
  destinationProjectId: string;
  recordIds: string[];
  items: OwnershipTransferItem[];
  availability: OwnershipTransferAvailability[];
  canApply: boolean;
  blockers: string[];
  writesNothing: true;
  previewToken: string;
}

export function ownershipTransferToken(preview: Omit<OwnershipTransferPreview, "previewToken">): string {
  return sha256(stableStringify(preview));
}
