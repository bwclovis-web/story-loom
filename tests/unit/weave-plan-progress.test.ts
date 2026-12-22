import { describe, expect, it } from "vitest";
import { assemblePlanProgressInspection, type PlanInspectionInput } from "@/weave/planProgressInspection";

function input(overrides: Partial<PlanInspectionInput> = {}): PlanInspectionInput {
  return {
    projectId: "prj_unit",
    selectedDraft: { kind: "legacy", id: null, label: null },
    originalBeats: [],
    evidence: [],
    setupPayoffs: [],
    plannedEvents: [],
    ...overrides,
  };
}

describe("assemblePlanProgressInspection", () => {
  it("keeps stored plan order and does not sort planned events by author time text", () => {
    const view = assemblePlanProgressInspection(
      input({
        originalBeats: [
          {
            id: "beat_late_in_book",
            gridId: "grid_original",
            gridTitle: "Original",
            title: "Second in the manuscript",
            links: [
              {
                recordId: "rec_pos_50",
                title: "Chapter late",
                typeLabel: "Chapter",
                draftId: null,
                unavailable: false,
              },
            ],
          },
          {
            id: "beat_early_in_book",
            gridId: "grid_original",
            gridTitle: "Original",
            title: "First in the manuscript",
            links: [
              {
                recordId: "rec_pos_1",
                title: "Chapter early",
                typeLabel: "Chapter",
                draftId: null,
                unavailable: false,
              },
            ],
          },
        ],
        plannedEvents: [
          { id: "sev_b", title: "Promised Storm", draftScopeLabel: "All drafts", timeLabel: "" },
          { id: "sev_a", title: "Amber bell", draftScopeLabel: "All drafts", timeLabel: "Year 900" },
        ],
      }),
    );
    expect(view.originalBeats.map((beat) => beat.id)).toEqual(["beat_late_in_book", "beat_early_in_book"]);
    expect(view.plannedEvents.map((event) => event.id)).toEqual(["sev_b", "sev_a"]);
    expect(view.progress).toEqual({
      mappedBeatCount: 2,
      liveManuscriptLinkCount: 2,
      unmappedBeatCount: 0,
      openSetupPayoffCount: 0,
      plannedEventCount: 2,
    });
  });

  it("attaches evidence only through an explicit manuscript link", () => {
    const view = assemblePlanProgressInspection(
      input({
        originalBeats: [
          {
            id: "beat_plan",
            gridId: "grid_original",
            gridTitle: "Original",
            title: "Shared title",
            links: [
              {
                recordId: "rec_linked",
                title: "Shared title",
                typeLabel: "Chapter",
                draftId: null,
                unavailable: false,
              },
            ],
          },
        ],
        evidence: [
          {
            id: "eve_linked",
            sourceRecordId: "rec_linked",
            sourceTitle: "Shared title",
            sourceDraftId: null,
            sourceUnavailable: false,
            revisionNumber: 1,
            evidenceKind: "zero_draft",
            needsRecheck: false,
            eventId: "sev_linked",
            eventTitle: "Linked gale",
            eventPlanned: false,
          },
          {
            id: "eve_same_title",
            sourceRecordId: "rec_other",
            sourceTitle: "Shared title",
            sourceDraftId: null,
            sourceUnavailable: false,
            revisionNumber: 1,
            evidenceKind: "zero_draft",
            needsRecheck: false,
            eventId: "sev_other",
            eventTitle: "Unlinked gale",
            eventPlanned: false,
          },
        ],
      }),
    );
    expect(view.originalBeats[0]?.evidence.map((item) => item.id)).toEqual(["eve_linked"]);
    expect(view.unlinkedEvidence.map((item) => item.id)).toEqual(["eve_same_title"]);
    expect(JSON.stringify(view)).not.toContain("passageExcerpt");
  });

  it("counts a trashed link as unmapped and leaves a live payoff closed", () => {
    const view = assemblePlanProgressInspection(
      input({
        originalBeats: [
          {
            id: "beat_open",
            gridId: "grid_original",
            gridTitle: "Original",
            title: "Unmapped payoff",
            links: [
              {
                recordId: "rec_trashed",
                title: "Gone chapter",
                typeLabel: "Chapter",
                draftId: null,
                unavailable: true,
              },
            ],
          },
          {
            id: "beat_mapped",
            gridId: "grid_original",
            gridTitle: "Original",
            title: "Mapped payoff",
            links: [
              {
                recordId: "rec_live",
                title: "Live chapter",
                typeLabel: "Chapter",
                draftId: "drf_author",
                unavailable: false,
              },
              {
                recordId: "rec_live",
                title: "Live chapter",
                typeLabel: "Chapter",
                draftId: "drf_author",
                unavailable: false,
              },
            ],
          },
        ],
        selectedDraft: { kind: "selected", id: "drf_zero", label: "Zero draft" },
        setupPayoffs: [
          {
            id: "sp_open",
            fromTitle: "Setup",
            toTitle: "Unmapped payoff",
            fromProjectTitle: "Book",
            toProjectTitle: "Book",
            payoffHasLiveManuscriptLink: false,
          },
          {
            id: "sp_closed",
            fromTitle: "Setup",
            toTitle: "Mapped payoff",
            fromProjectTitle: "Book",
            toProjectTitle: "Other book",
            payoffHasLiveManuscriptLink: true,
          },
        ],
        evidence: [
          {
            id: "eve_other_draft",
            sourceRecordId: "rec_live",
            sourceTitle: "Live chapter",
            sourceDraftId: "drf_author",
            sourceUnavailable: false,
            revisionNumber: 2,
            evidenceKind: "author_rewrite",
            needsRecheck: false,
            eventId: "sev_author",
            eventTitle: "Author gale",
            eventPlanned: true,
          },
        ],
      }),
    );
    expect(view.originalBeats.map((beat) => beat.mapped)).toEqual([false, true]);
    expect(view.progress.liveManuscriptLinkCount).toBe(1);
    expect(view.progress.unmappedBeatCount).toBe(1);
    expect(view.openSetupPayoffs.map((link) => link.id)).toEqual(["sp_open"]);
    expect(view.openSetupPayoffs[0]?.crossBook).toBe(false);
    expect(view.originalBeats[1]?.evidence).toEqual([]);
    expect(view.originalBeats[1]?.links[0]?.onSelectedDraft).toBe(false);
    expect(view.otherDraftEvidenceCount).toBe(1);
    expect(view.unlinkedEvidence).toEqual([]);
  });

  it("holds every pinned passage when no draft is selected", () => {
    const view = assemblePlanProgressInspection(
      input({
        selectedDraft: { kind: "missing", id: null, label: null },
        evidence: [
          {
            id: "eve_held",
            sourceRecordId: "rec_any",
            sourceTitle: "Chapter",
            sourceDraftId: "drf_zero",
            sourceUnavailable: false,
            revisionNumber: 1,
            evidenceKind: "planned",
            needsRecheck: true,
            eventId: "sev_held",
            eventTitle: "Held gale",
            eventPlanned: false,
          },
        ],
      }),
    );
    expect(view.heldEvidenceCount).toBe(1);
    expect(view.otherDraftEvidenceCount).toBe(0);
    expect(view.unlinkedEvidence).toEqual([]);
    expect(view.originalBeats).toEqual([]);
  });
});
