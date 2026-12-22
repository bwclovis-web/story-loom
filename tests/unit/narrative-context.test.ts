import { describe, expect, it } from "vitest";
import {
  CHARACTER_DEVELOPMENT_VERSION,
  emptyCharacterDevelopment,
  unresolvedNamedBookProjectIds,
  type CharacterDevelopment,
  type KnowledgeItem,
  type StateChange,
} from "@/domain/characterDevelopment";
import {
  assembleNarrativeContext,
  eventOrderForContext,
  resolveCharacterStateForContext,
  resolveHolderKnowledgeForContext,
  resolveReaderKnowledgeForContext,
  type AssembleNarrativeContextInput,
} from "@/domain/narrativeContext";
import { emptyApplicableStoryTime } from "@/domain/storyTimeAnchor";
import { withSeriesBookOrderFallback } from "@/domain/characterWritingContext";

function knowledge(partial: Partial<KnowledgeItem> & Pick<KnowledgeItem, "id" | "statement">): KnowledgeItem {
  return {
    kind: "knowledge",
    approval: "approved",
    planned: false,
    bookProjectId: "book-1",
    fromStoryEventId: null,
    untilStoryEventId: null,
    sceneRecordId: null,
    holder: "character",
    aiVisibility: "include",
    establishedFactId: null,
    provenance: { origin: "author", note: "" },
    ...partial,
  };
}

function change(partial: Partial<StateChange> & Pick<StateChange, "id" | "facet" | "text">): StateChange {
  return {
    presence: "set",
    approval: "approved",
    planned: false,
    bookProjectId: "book-1",
    storyEventId: null,
    chapterRecordId: null,
    sceneRecordId: null,
    sequence: null,
    note: "",
    supersedesId: null,
    correctionNote: "",
    correctedAt: null,
    ...partial,
  };
}

function baseInput(overrides: Partial<AssembleNarrativeContextInput> = {}): AssembleNarrativeContextInput {
  return {
    projectId: "book-1",
    workspaceId: "wsp-1",
    siblingProjectIds: ["book-1", "book-2"],
    point: { bookProjectId: "book-1", storyEventId: "evt-quay", sequence: null, chapterRecordId: "ch-1" },
    edges: [{ earlierId: "evt-quay", laterId: "evt-archive" }],
    storyTime: {
      ...emptyApplicableStoryTime(""),
      status: "resolved",
      reason: "",
      origin: "chapter",
      storyEventId: "evt-quay",
      boundary: "at_point",
    },
    storyTimeStatus: "resolved",
    focusRecordId: "ch-1",
    presentation: {
      draftId: null,
      chapterRecordId: "ch-1",
      sceneRecordId: null,
      chapterPosition: 1,
      scenePosition: null,
      chapterIndex: 0,
      sceneIndex: null,
      presentationIndex: 0,
      presentedRecordIds: ["ch-1"],
    },
    ...overrides,
  };
}

describe("shared narrative-context resolver", () => {
  it("keeps overlay version 1 and this-book persistence", () => {
    expect(CHARACTER_DEVELOPMENT_VERSION).toBe(1);
    const context = assembleNarrativeContext(baseInput());
    expect(context.knowledgePersistence).toBe("item");
    expect(context.seriesOrderUsedAsKnowledgeChronology).toBe(false);
  });

  it("resolves ownership, draft, history, time, presentation, identity, authority, and operation independently", () => {
    const context = assembleNarrativeContext(
      baseInput({
        selectedDraftId: "draft-zero",
        draftExists: true,
        projectHasDrafts: true,
        characterRecordId: "char-iven",
        characterAvailable: true,
        perspective: "character",
        authorityRecordId: "char-iven",
        authorityApproval: "approved",
        authorityProtected: false,
        operation: "editorial",
        selectedRecordIds: ["char-iven"],
      }),
    );
    expect(context.ownership.status).toBe("resolved");
    expect(context.editorial.status).toBe("resolved");
    expect(context.history.status).toBe("resolved");
    expect(context.history.value?.kind).toBe("implicit");
    expect(context.eventTime.status).toBe("resolved");
    expect(context.presentation.status).toBe("resolved");
    expect(context.identity.status).toBe("resolved");
    expect(context.authority.status).toBe("resolved");
    expect(context.operation.status).toBe("resolved");
    expect(context.ownership.value?.siblingProjectIds).toEqual(["book-1", "book-2"]);
  });

  it("keeps unknown, restricted, conflicting, absent, and unresolved distinct", () => {
    const unresolvedTime = assembleNarrativeContext(
      baseInput({
        point: { bookProjectId: "book-1", storyEventId: null, sequence: null, chapterRecordId: "ch-1" },
        storyTime: emptyApplicableStoryTime("Unanchored story-time stays unresolved."),
        storyTimeStatus: "unresolved",
      }),
    );
    expect(unresolvedTime.eventTime.status).toBe("unresolved");

    const conflicting = assembleNarrativeContext(
      baseInput({
        storyTime: { ...emptyApplicableStoryTime("Several scene anchors disagree."), status: "multiple" },
        storyTimeStatus: "multiple",
      }),
    );
    expect(conflicting.eventTime.status).toBe("conflicting");

    const unknown = assembleNarrativeContext(
      baseInput({
        storyTime: { ...emptyApplicableStoryTime("The anchored event is unavailable."), status: "unavailable" },
        storyTimeStatus: "unavailable",
      }),
    );
    expect(unknown.eventTime.status).toBe("unknown");

    const absentHistoryTarget = assembleNarrativeContext(baseInput({ authorityRecordId: null }));
    expect(absentHistoryTarget.authority.status).toBe("absent");

    const restricted = assembleNarrativeContext(
      baseInput({
        characterRecordId: "char-hidden",
        characterAvailable: false,
        perspective: "character",
      }),
    );
    expect(restricted.identity.status).toBe("restricted");
    expect(new Set([
      unresolvedTime.eventTime.status,
      conflicting.eventTime.status,
      unknown.eventTime.status,
      absentHistoryTarget.authority.status,
      restricted.identity.status,
    ])).toEqual(new Set(["unresolved", "conflicting", "unknown", "absent", "restricted"]));
  });

  it("leaves unanchored story-time unresolved and does not use manuscript order", () => {
    const context = assembleNarrativeContext(
      baseInput({
        point: { bookProjectId: "book-1", storyEventId: null, sequence: null, chapterRecordId: "ch-later" },
        storyTime: emptyApplicableStoryTime("Time unresolved."),
        storyTimeStatus: "unresolved",
        presentation: {
          draftId: null,
          chapterRecordId: "ch-later",
          sceneRecordId: null,
          chapterPosition: 4,
          scenePosition: null,
          chapterIndex: 3,
          sceneIndex: null,
          presentationIndex: 3,
          presentedRecordIds: ["ch-1", "ch-2", "ch-3", "ch-later"],
        },
      }),
    );
    expect(context.eventTime.status).toBe("unresolved");
    expect(context.point.storyEventId).toBeNull();
    expect(context.presentation.status).toBe("resolved");
    expect(context.presentation.value?.presentationIndex).toBe(3);
  });

  it("keeps reader presentation cutoff independent of fictional chronology", () => {
    const flashback = assembleNarrativeContext(
      baseInput({
        point: { bookProjectId: "book-1", storyEventId: "evt-quay", sequence: null, chapterRecordId: "ch-flashback" },
        presentation: {
          draftId: "draft-author",
          chapterRecordId: "ch-flashback",
          sceneRecordId: null,
          chapterPosition: 8,
          scenePosition: null,
          chapterIndex: 7,
          sceneIndex: null,
          presentationIndex: 7,
          presentedRecordIds: ["ch-flashback"],
        },
        selectedDraftId: "draft-author",
        draftExists: true,
        projectHasDrafts: true,
      }),
    );
    expect(flashback.eventTime.value?.point.storyEventId).toBe("evt-quay");
    expect(flashback.presentation.value?.presentationIndex).toBe(7);
    expect(flashback.presentation.value?.draftId).toBe("draft-author");
  });

  it("does not treat series-order fallback as knowledge chronology", () => {
    let profile = emptyCharacterDevelopment();
    profile.knowledge = [
      knowledge({ id: "know-ledger", statement: "The ledger is forged", bookProjectId: "book-1" }),
    ];
    const laterPoint = assembleNarrativeContext(
      baseInput({
        projectId: "book-2",
        siblingProjectIds: ["book-1", "book-2"],
        point: { bookProjectId: "book-2", storyEventId: "evt-archive", sequence: null },
      }),
    );
    expect(resolveHolderKnowledgeForContext(profile, laterPoint).map((item) => item.id)).toEqual([]);

    const fallback = withSeriesBookOrderFallback(profile, ["book-1", "book-2"]);
    expect(fallback.bookStates.some((book) => book.narrativeIndex !== null)).toBe(true);
    expect(resolveHolderKnowledgeForContext(profile, laterPoint)).toEqual([]);
    expect(laterPoint.seriesOrderUsedAsKnowledgeChronology).toBe(false);
  });

  it("keeps unknown state distinct from unset", () => {
    const profile: CharacterDevelopment = emptyCharacterDevelopment();
    profile.stateChanges = [
      change({ id: "inj-unknown", facet: "injury", text: "", presence: "unknown", storyEventId: "evt-quay" }),
    ];
    const context = assembleNarrativeContext(baseInput());
    const state = resolveCharacterStateForContext(profile, context);
    expect(state.facets.injury).toEqual({ presence: "unknown", changeId: "inj-unknown" });
    expect(state.facets.location).toEqual({ presence: "unset" });
  });

  it("leaves unconnected events unresolved", () => {
    const context = assembleNarrativeContext(
      baseInput({
        edges: [],
        point: { bookProjectId: "book-1", storyEventId: "evt-b", sequence: null },
      }),
    );
    expect(eventOrderForContext(context, "evt-a", "evt-b")).toBe("unresolved");
  });

  it("does not treat availability or pins as assistant permission", () => {
    const context = assembleNarrativeContext(
      baseInput({
        operation: "assist",
        selectedRecordIds: [],
        pinnedRecordIds: ["char-iven"],
        availableRecords: [{ recordId: "char-iven", available: true, isShared: true, homeProjectId: "book-1" }],
      }),
    );
    expect(context.ownership.value?.records[0]?.available).toBe(true);
    expect(context.operation.status).toBe("restricted");
    expect(context.operation.value?.transmissionPermitted).toBe(false);
    expect(context.operation.value?.availabilityUsedAsPermission).toBe(false);
    expect(context.operation.value?.pinsUsedAsPermission).toBe(false);
  });

  it("does not treat plan approval as realization", () => {
    const context = assembleNarrativeContext(
      baseInput({
        authorityRecordId: "char-iven",
        authorityApproval: "approved",
        authorityPlanned: true,
        planApproved: true,
      }),
    );
    expect(context.authority.value?.planApproved).toBe(true);
    expect(context.authority.value?.realized).toBe(false);
  });

  it("does not treat planned overlay items as realized", () => {
    const context = assembleNarrativeContext(
      baseInput({
        authorityRecordId: "char-iven",
        authorityApproval: "approved",
        authorityPlanned: true,
        planApproved: false,
      }),
    );
    expect(context.authority.value?.planned).toBe(true);
    expect(context.authority.value?.realized).toBe(false);
  });

  it("requires an explicit Record.id for character perspective and does not match by name", () => {
    const context = assembleNarrativeContext(
      baseInput({
        perspective: "character",
        characterRecordId: null,
      }),
    );
    expect(context.identity.status).toBe("unresolved");
  });

  it("does not pin a requested revision to the current overlay", () => {
    const context = assembleNarrativeContext(
      baseInput({
        requestedRevision: 1,
        revisionPinned: false,
        focusRevision: 4,
      }),
    );
    expect(context.editorial.status).toBe("unresolved");
    expect(context.revision).toBeNull();
  });

  it("keeps reader knowledge on presentation cutoff rather than story-time", () => {
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [
      knowledge({
        id: "char-learn",
        statement: "Character learned the quay fact",
        holder: "character",
        fromStoryEventId: "evt-quay",
      }),
      knowledge({
        id: "reader-reveal",
        statement: "Reader was shown the quay fact",
        holder: "reader",
        fromStoryEventId: "evt-quay",
      }),
    ];
    const earlyPresentation = assembleNarrativeContext(baseInput());
    expect(resolveHolderKnowledgeForContext(profile, earlyPresentation, ["character", "both"]).map((item) => item.id)).toEqual([
      "char-learn",
    ]);
    expect(resolveReaderKnowledgeForContext(profile, earlyPresentation, []).map((item) => item.id)).toEqual([]);
    expect(resolveReaderKnowledgeForContext(profile, earlyPresentation, ["evt-quay"]).map((item) => item.id)).toEqual([
      "reader-reveal",
    ]);
  });

  it("keeps unresolved named-book IDs stored and excludes them from effective knowledge", () => {
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [
      knowledge({
        id: "know-named",
        statement: "Named carry",
        bookProjectId: "book-1",
        persistMode: "named_books",
        persistBookProjectIds: ["book-2", "book-missing"],
      }),
    ];
    expect(unresolvedNamedBookProjectIds(profile.knowledge[0]!, ["book-1", "book-2"])).toEqual(["book-missing"]);

    const laterLive = assembleNarrativeContext(
      baseInput({
        projectId: "book-2",
        siblingProjectIds: ["book-1", "book-2"],
        point: { bookProjectId: "book-2", storyEventId: "evt-archive", sequence: null },
      }),
    );
    expect(resolveHolderKnowledgeForContext(profile, laterLive).map((item) => item.id)).toEqual(["know-named"]);

    const missingPoint = assembleNarrativeContext(
      baseInput({
        projectId: "book-missing",
        siblingProjectIds: ["book-1", "book-2"],
        point: { bookProjectId: "book-missing", storyEventId: "evt-archive", sequence: null },
      }),
    );
    expect(resolveHolderKnowledgeForContext(profile, missingPoint)).toEqual([]);
  });
});
