/**
 * Shared narrative-context read contract (A3 Slice 1).
 * Assembles existing inputs. Does not write canon, knowledge, chronology, or persistence.
 * Missing knowledge persistence keeps current this-book behavior.
 * Series-order fallback is not knowledge chronology.
 */

import {
  resolveCharacterState,
  resolveKnowledgeAtPoint,
  type CharacterDevelopment,
  type KnowledgeHolder,
  type KnowledgeItem,
  type NarrativePoint,
  type ResolvedState,
} from "@/domain/characterDevelopment";
import type { ApplicableStoryTime } from "@/domain/storyTimeAnchor";
import { resolveWorldFieldsAtPoint, type ResolvedWorldFields } from "@/domain/worldProfileHistory";
import type { WorldProfile } from "@/domain/worldProfile";
import { orderRelation, type OrderEdge, type OrderRelation } from "@/world/storyOrder";

/** ADR-043: these stay distinct. Incomplete context is not absence. */
export const CONTEXT_STATUSES = [
  "resolved",
  "absent",
  "unknown",
  "restricted",
  "conflicting",
  "unresolved",
  "inapplicable",
] as const;
export type ContextStatus = (typeof CONTEXT_STATUSES)[number];

export const NARRATIVE_PERSPECTIVES = ["author", "character", "reader", "pov"] as const;
export type NarrativePerspective = (typeof NARRATIVE_PERSPECTIVES)[number];

export const NARRATIVE_OPERATIONS = [
  "drafting",
  "editorial",
  "planning",
  "analysis",
  "proofread",
  "assist",
  "export",
] as const;
export type NarrativeOperation = (typeof NARRATIVE_OPERATIONS)[number];

export const IDENTITY_MODES = ["ordinary", "variant-in-view"] as const;
export type IdentityMode = (typeof IDENTITY_MODES)[number];

export interface ContextDimension<T> {
  status: ContextStatus;
  value: T | null;
  reason: string | null;
}

export interface OwnershipAvailabilityValue {
  projectId: string;
  workspaceId: string;
  /** Sibling books from `listSeriesBookProjects`. Availability only; not knowledge. */
  siblingProjectIds: string[];
  records: Array<{
    recordId: string;
    available: boolean;
    isShared: boolean;
    homeProjectId: string | null;
  }>;
  images: Array<{
    imageId: string;
    available: boolean;
    isShared: boolean;
  }>;
}

export interface EditorialDraftValue {
  draftId: string | null;
  recordId: string | null;
  revision: number | null;
  legacySingleManuscript: boolean;
}

export interface FictionalHistoryValue {
  kind: "implicit" | "explicit";
  historyId: string | null;
}

export interface EventTimeValue {
  point: NarrativePoint;
  edges: OrderEdge[];
  storyTime: ApplicableStoryTime | null;
}

export interface PresentationCutoffValue {
  draftId: string | null;
  chapterRecordId: string | null;
  sceneRecordId: string | null;
  chapterPosition: number | null;
  scenePosition: number | null;
  chapterIndex: number | null;
  sceneIndex: number | null;
  /** Linear index in selected-draft presentation order. Not a packed chapter/scene encoding. */
  presentationIndex: number | null;
  presentedRecordIds: string[];
}

export interface IdentityPerspectiveValue {
  characterRecordId: string | null;
  povCharacterRecordId: string | null;
  perspective: NarrativePerspective;
  identityMode: IdentityMode;
}

export interface AuthorityValue {
  recordId: string | null;
  approval: string | null;
  planned: boolean | null;
  protected: boolean | null;
  /** Plan approval is not realization. */
  planApproved: boolean;
  realized: boolean;
}

export interface OperationPermissionValue {
  operation: NarrativeOperation;
  selectedRecordIds: string[];
  transmissionPermitted: boolean;
  availabilityUsedAsPermission: false;
  pinsUsedAsPermission: false;
}

export interface NarrativeContext {
  projectId: string;
  draftId: string | null;
  revision: number | null;
  point: NarrativePoint;
  edges: OrderEdge[];
  ownership: ContextDimension<OwnershipAvailabilityValue>;
  editorial: ContextDimension<EditorialDraftValue>;
  history: ContextDimension<FictionalHistoryValue>;
  eventTime: ContextDimension<EventTimeValue>;
  presentation: ContextDimension<PresentationCutoffValue>;
  identity: ContextDimension<IdentityPerspectiveValue>;
  authority: ContextDimension<AuthorityValue>;
  operation: ContextDimension<OperationPermissionValue>;
  /** Missing persistence stays this-book. Explicit persistMode may carry knowledge forward. */
  knowledgePersistence: "this_book" | "item";
  seriesOrderUsedAsKnowledgeChronology: false;
}

export interface AssembleNarrativeContextInput {
  projectId: string;
  workspaceId: string | null;
  siblingProjectIds: readonly string[];
  availableRecords?: OwnershipAvailabilityValue["records"];
  availableImages?: OwnershipAvailabilityValue["images"];
  selectedDraftId?: string | null;
  draftExists?: boolean | null;
  projectHasDrafts?: boolean;
  focusRecordId?: string | null;
  focusRevision?: number | null;
  requestedRevision?: number | null;
  /** True only when overlay reads were loaded from the requested revision. */
  revisionPinned?: boolean | null;
  explicitHistoryId?: string | null;
  point: NarrativePoint;
  edges: readonly OrderEdge[];
  storyTime?: ApplicableStoryTime | null;
  storyTimeStatus?: ApplicableStoryTime["status"] | null;
  presentation?: PresentationCutoffValue | null;
  characterRecordId?: string | null;
  characterAvailable?: boolean | null;
  povCharacterRecordId?: string | null;
  povAvailable?: boolean | null;
  perspective?: NarrativePerspective;
  identityMode?: IdentityMode;
  authorityRecordId?: string | null;
  authorityApproval?: string | null;
  authorityPlanned?: boolean | null;
  authorityProtected?: boolean | null;
  planApproved?: boolean;
  operation?: NarrativeOperation;
  selectedRecordIds?: readonly string[];
  pinnedRecordIds?: readonly string[];
}

function dimension<T>(status: ContextStatus, value: T | null, reason: string | null = null): ContextDimension<T> {
  return { status, value, reason };
}

export function emptyNarrativePoint(projectId: string): NarrativePoint {
  return { bookProjectId: projectId, storyEventId: null, sequence: null };
}

/**
 * Assemble one NarrativeContext from already-resolved inputs.
 * Each dimension is decided independently. Selection does not mutate canon.
 */
export function assembleNarrativeContext(input: AssembleNarrativeContextInput): NarrativeContext {
  const ownership = resolveOwnership(input);
  const editorial = resolveEditorial(input);
  const history = resolveHistory(input);
  const eventTime = resolveEventTime(input);
  const presentation = resolvePresentation(input);
  const identity = resolveIdentity(input);
  const authority = resolveAuthority(input);
  const operation = resolveOperation(input);

  return {
    projectId: input.projectId,
    draftId: editorial.value?.draftId ?? null,
    revision: editorial.value?.revision ?? null,
    point: input.point,
    edges: [...input.edges],
    ownership,
    editorial,
    history,
    eventTime,
    presentation,
    identity,
    authority,
    operation,
    knowledgePersistence: "item",
    seriesOrderUsedAsKnowledgeChronology: false,
  };
}

function resolveOwnership(input: AssembleNarrativeContextInput): ContextDimension<OwnershipAvailabilityValue> {
  if (!input.workspaceId) {
    return dimension<OwnershipAvailabilityValue>("absent", null, "The project is not available.");
  }
  return dimension("resolved", {
    projectId: input.projectId,
    workspaceId: input.workspaceId,
    siblingProjectIds: [...input.siblingProjectIds],
    records: [...(input.availableRecords ?? [])],
    images: [...(input.availableImages ?? [])],
  });
}

function resolveEditorial(input: AssembleNarrativeContextInput): ContextDimension<EditorialDraftValue> {
  const selected = input.selectedDraftId ?? null;
  const hasDrafts = input.projectHasDrafts === true;
  if (input.requestedRevision != null && input.revisionPinned !== true) {
    return dimension<EditorialDraftValue>(
      "unresolved",
      null,
      "The requested revision could not be pinned. Current overlay is not used as that revision.",
    );
  }
  const revision = input.requestedRevision ?? input.focusRevision ?? null;
  if (selected) {
    if (input.draftExists === false) {
      return dimension<EditorialDraftValue>("unresolved", null, "The selected draft is not available.");
    }
    return dimension("resolved", {
      draftId: selected,
      recordId: input.focusRecordId ?? null,
      revision,
      legacySingleManuscript: false,
    });
  }
  if (!hasDrafts) {
    return dimension("resolved", {
      draftId: null,
      recordId: input.focusRecordId ?? null,
      revision,
      legacySingleManuscript: true,
    });
  }
  return dimension<EditorialDraftValue>("unresolved", null, "Select a manuscript draft. The active editor draft is not assumed.");
}

function resolveHistory(input: AssembleNarrativeContextInput): ContextDimension<FictionalHistoryValue> {
  if (input.explicitHistoryId) {
    return dimension(
      "unresolved",
      { kind: "explicit", historyId: input.explicitHistoryId },
      "No explicit narrative history store is available. Ordinary implicit continuity is not substituted.",
    );
  }
  return dimension("resolved", { kind: "implicit", historyId: null });
}

function resolveEventTime(input: AssembleNarrativeContextInput): ContextDimension<EventTimeValue> {
  const storyTime = input.storyTime ?? null;
  const status = input.storyTimeStatus ?? storyTime?.status ?? null;
  const value: EventTimeValue = {
    point: input.point,
    edges: [...input.edges],
    storyTime,
  };
  if (!input.focusRecordId && !input.point.storyEventId) {
    return dimension("unresolved", value, "Time unresolved. Open a chapter or scene to set story-time.");
  }
  if (status === "multiple") {
    return dimension("conflicting", value, storyTime?.reason || "Story-time is ambiguous.");
  }
  if (status === "unavailable") {
    return dimension("unknown", value, storyTime?.reason || "The anchored story event is unavailable.");
  }
  if (status === "unresolved" || !input.point.storyEventId) {
    return dimension("unresolved", value, storyTime?.reason || "Unanchored story-time stays unresolved.");
  }
  return dimension("resolved", value);
}

function resolvePresentation(input: AssembleNarrativeContextInput): ContextDimension<PresentationCutoffValue> {
  if (input.presentation) {
    if (input.presentation.presentationIndex == null || !input.presentation.chapterRecordId) {
      return dimension("unresolved", input.presentation, "The focus chapter is not in this book's selected-draft presentation order.");
    }
    return dimension("resolved", input.presentation);
  }
  if (input.projectHasDrafts && !input.selectedDraftId) {
    return dimension<PresentationCutoffValue>("unresolved", null, "Reader presentation cutoff needs a selected draft.");
  }
  if (!input.focusRecordId) {
    return dimension<PresentationCutoffValue>("absent", null, "No manuscript presentation focus is selected.");
  }
  return dimension<PresentationCutoffValue>("unresolved", null, "Manuscript presentation order could not be resolved.");
}

function resolveIdentity(input: AssembleNarrativeContextInput): ContextDimension<IdentityPerspectiveValue> {
  const perspective = input.perspective ?? "author";
  const characterRecordId = input.characterRecordId ?? null;
  const povCharacterRecordId = input.povCharacterRecordId ?? null;
  if (characterRecordId && input.characterAvailable === false) {
    return dimension<IdentityPerspectiveValue>("restricted", null, "The named character identity is not available.");
  }
  if ((perspective === "pov" || perspective === "character") && povCharacterRecordId && input.povAvailable === false) {
    return dimension<IdentityPerspectiveValue>("restricted", null, "The named viewpoint identity is not available.");
  }
  if ((perspective === "character" || perspective === "pov") && !characterRecordId && !povCharacterRecordId) {
    return dimension<IdentityPerspectiveValue>("unresolved", null, "Character or viewpoint perspective needs an explicit Record.id.");
  }
  return dimension("resolved", {
    characterRecordId,
    povCharacterRecordId,
    perspective,
    identityMode: input.identityMode ?? "ordinary",
  });
}

function resolveAuthority(input: AssembleNarrativeContextInput): ContextDimension<AuthorityValue> {
  if (!input.authorityRecordId) {
    return dimension<AuthorityValue>("absent", null, "No record authority is in view.");
  }
  if (input.authorityProtected === true && (input.operation === "drafting" || input.operation === "assist")) {
    return dimension(
      "restricted",
      {
        recordId: input.authorityRecordId,
        approval: input.authorityApproval ?? null,
        planned: input.authorityPlanned ?? null,
        protected: true,
        planApproved: input.planApproved === true,
        realized: false,
      },
      "The record is protected. Author inspection stays available; this operation does not unlock it.",
    );
  }
  const planned = input.authorityPlanned === true;
  const planApproved = input.planApproved === true;
  return dimension("resolved", {
    recordId: input.authorityRecordId,
    approval: input.authorityApproval ?? null,
    planned: input.authorityPlanned ?? false,
    protected: input.authorityProtected ?? null,
    planApproved,
    realized: !planned && !planApproved && input.authorityApproval === "approved",
  });
}

function resolveOperation(input: AssembleNarrativeContextInput): ContextDimension<OperationPermissionValue> {
  const operation = input.operation ?? "editorial";
  const selected = [...(input.selectedRecordIds ?? [])];
  const needsSelection = operation === "assist" || operation === "drafting" || operation === "proofread";
  const transmissionPermitted = needsSelection ? selected.length > 0 : true;
  return dimension(transmissionPermitted ? "resolved" : "restricted", {
    operation,
    selectedRecordIds: selected,
    transmissionPermitted,
    availabilityUsedAsPermission: false,
    pinsUsedAsPermission: false,
  }, transmissionPermitted ? null : "Assistant transmission needs an explicit author selection. Availability and pins are not permission.");
}

/**
 * Established character-held knowledge at the resolved NarrativePoint.
 * Uses existing this-book windows. Does not apply series-order fallback.
 * Does not treat availability, membership, or sibling order as knowledge.
 */
export function resolveHolderKnowledgeForContext(
  profile: CharacterDevelopment,
  context: NarrativeContext,
  holders?: readonly KnowledgeHolder[],
): KnowledgeItem[] {
  const atPoint = resolveKnowledgeAtPoint(profile, context.point, context.edges, context.ownership.value?.siblingProjectIds);
  if (!holders) return atPoint;
  return atPoint.filter((item) => holders.includes(item.holder));
}

/**
 * Reader knowledge follows selected draft and presentation cutoff (ADR-035).
 * Story-time alone does not grant reader knowledge. Missing persistence stays this-book.
 */
export function resolveReaderKnowledgeForContext(
  profile: CharacterDevelopment,
  context: NarrativeContext,
  revealedEventIds: readonly string[] = [],
): KnowledgeItem[] {
  if (context.presentation.status !== "resolved" || !context.presentation.value) return [];
  const presented = new Set(context.presentation.value.presentedRecordIds);
  const revealed = new Set(revealedEventIds);
  return profile.knowledge.filter((item) => {
    if (item.approval !== "approved" || item.planned) return false;
    if (item.holder !== "reader" && item.holder !== "both") return false;
    if (item.bookProjectId && context.point.bookProjectId && item.bookProjectId !== context.point.bookProjectId) {
      return false;
    }
    if (item.kind === "secret" && !item.fromStoryEventId && !item.sceneRecordId) return false;
    if (item.sceneRecordId && !presented.has(item.sceneRecordId)) return false;
    if (item.fromStoryEventId && !revealed.has(item.fromStoryEventId)) return false;
    if (!item.sceneRecordId && !item.fromStoryEventId) return false;
    return true;
  });
}

/** Established character state at the resolved point. Unknown stays distinct from unset. */
export function resolveCharacterStateForContext(
  profile: CharacterDevelopment,
  context: NarrativeContext,
): ResolvedState {
  return resolveCharacterState(profile, context.point, context.edges);
}

/** World as-of facts. Distinct from character knowledge. Does not use series-order fallback. */
export function resolveWorldFieldsForContext(
  profile: WorldProfile,
  context: NarrativeContext,
  viewingProjectId: string,
): ResolvedWorldFields {
  return resolveWorldFieldsAtPoint(profile, context.point, context.edges, {
    viewingProjectId,
  });
}

/** Event order between two ids. Unconnected events stay unresolved. */
export function eventOrderForContext(
  context: NarrativeContext,
  leftEventId: string,
  rightEventId: string,
): OrderRelation {
  return orderRelation(context.edges, leftEventId, rightEventId);
}

export function knowledgePersistenceMode(): "item" {
  return "item";
}
