import { sha256, stableStringify } from "@/domain/json";

/**
 * Read-only Series detachment dependency preview.
 * Membership, ownership, and stored scopes stay unchanged.
 */

export const SERIES_DETACH_PREVIEW_KIND = "series-detach-preview" as const;

export type SeriesDetachClass = "blocking" | "author_decision" | "remaining_valid" | "informational";

export type SeriesDetachDirection = "inbound" | "outbound" | "local" | "none";

export interface SeriesDetachAvailability {
  recordId: string;
  recordTitle: string;
  viewingProjectId: string;
  viewingTitle: string;
  currentAvailable: boolean;
  hypotheticalAvailable: boolean;
}

export interface SeriesDetachItem {
  id: string;
  class: SeriesDetachClass;
  kind: string;
  direction: SeriesDetachDirection;
  recordId: string | null;
  recordTitle: string | null;
  dependentId: string | null;
  homeProjectId: string | null;
  homeTitle: string | null;
  viewingProjectId: string | null;
  viewingTitle: string | null;
  storedScope: string | null;
  currentAvailable: boolean | null;
  hypotheticalAvailable: boolean | null;
  trashed: boolean;
  explanation: string;
  containerTitle?: string | null;
}

export const SERIES_DETACH_REMOVABLE_KINDS = [
  "world_map_pin",
  "board_card",
  "board_card_image",
  "place_relation",
  "record_relation",
] as const;

export type SeriesDetachRemovableKind = (typeof SERIES_DETACH_REMOVABLE_KINDS)[number];

export const SERIES_DETACH_MAP_IMAGE_KIND = "world_map_image" as const;

export function isSeriesDetachRemovableKind(kind: string): kind is SeriesDetachRemovableKind {
  return (SERIES_DETACH_REMOVABLE_KINDS as readonly string[]).includes(kind);
}

export function isSeriesDetachBoardCardKind(kind: string): boolean {
  return kind === "board_card" || kind === "board_card_image";
}

export interface SeriesDetachDecision {
  key: string;
  items: SeriesDetachItem[];
  primary: SeriesDetachItem;
}

/** One author-facing Keep/Remove decision per physical dependent. Image cards can classify twice. */
export function groupSeriesDetachBlockingDecisions(items: readonly SeriesDetachItem[]): SeriesDetachDecision[] {
  const blocking = items.filter((item) => item.class === "blocking");
  const decisions: SeriesDetachDecision[] = [];
  const seenCards = new Set<string>();
  for (const item of blocking) {
    if (isSeriesDetachBoardCardKind(item.kind) && item.dependentId) {
      if (seenCards.has(item.dependentId)) continue;
      seenCards.add(item.dependentId);
      const siblings = blocking.filter(
        (row) => row.dependentId === item.dependentId && isSeriesDetachBoardCardKind(row.kind),
      );
      decisions.push({
        key: `board:${item.dependentId}`,
        items: siblings,
        primary: siblings[0] ?? item,
      });
      continue;
    }
    decisions.push({ key: item.id, items: [item], primary: item });
  }
  return decisions;
}

export interface SeriesDetachFutureChoice {
  id: "refuse" | "unshare" | "copy" | "remove" | "move_to_book" | "leave_shared";
  available: boolean;
  explanation: string;
}

export interface SeriesDetachPreview {
  kind: typeof SERIES_DETACH_PREVIEW_KIND;
  workspaceId: string;
  workspaceName: string;
  seriesId: string;
  seriesName: string;
  leavingProjectId: string;
  leavingTitle: string;
  seriesPosition: number | null;
  siblingProjectIds: string[];
  items: SeriesDetachItem[];
  availability: SeriesDetachAvailability[];
  futureChoices: SeriesDetachFutureChoice[];
  writesNothing: true;
  previewToken: string;
}

export function seriesDetachPath(workspaceId: string, seriesId: string, projectId: string): string {
  return `/workspaces/${encodeURIComponent(workspaceId)}/series/${encodeURIComponent(seriesId)}/leave/${encodeURIComponent(projectId)}`;
}

export function seriesDetachToken(preview: Omit<SeriesDetachPreview, "previewToken">): string {
  return sha256(stableStringify(preview));
}

/**
 * Collect reviewed-removal IDs from the leave form.
 * Hidden `selectedItemId` values are the preview row IDs, including every
 * sibling citation for a grouped board card. Radio names use the author-facing
 * decision key, which is not a preview row ID for a grouped card.
 */
export function selectedSeriesDetachItemIdsFromForm(formData: FormData): string[] {
  const selected = formData.getAll("selectedItemId").map((value) => String(value));
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("choice:") || String(value) !== "remove") continue;
    const choiceKey = key.slice("choice:".length);
    if (!choiceKey || choiceKey.startsWith("board:")) continue;
    selected.push(choiceKey);
  }
  return [...new Set(selected.filter(Boolean))];
}

export const SERIES_DETACH_FUTURE_CHOICES: SeriesDetachFutureChoice[] = [
  {
    id: "refuse",
    available: true,
    explanation: "A later detach can refuse and leave membership and content unchanged. This preview writes nothing.",
  },
  {
    id: "unshare",
    available: true,
    explanation:
      "A reviewed unshare can set stored World scope from series to book on a home reference owned by this book. Home identity stays. Sibling pins, cards, and relations are not deleted. Unshare refuses when those dependents would make a version 2 backup unrestorable.",
  },
  {
    id: "copy",
    available: true,
    explanation:
      "A later reviewed copy can create a new record id in the book that needs a local copy, with provenance to the source. The source id stays.",
  },
  {
    id: "remove",
    available: true,
    explanation:
      "A reviewed choice on this page can remove a selected blocking pin, card, or series-scoped relation so a version 2 backup can stay restorable. Map-image association removal is refused because a map must keep its image. Removal does not detach the book.",
  },
  {
    id: "move_to_book",
    available: true,
    explanation:
      "A reviewed ownership transfer can relocate a live World reference to another live book in this workspace. Keep ownership in the current home is the default. Transfer keeps the record identity and historical Source provenance, and refuses when a preserved dependent would make a portable backup unrestorable.",
  },
  {
    id: "leave_shared",
    available: false,
    explanation:
      "Leave-shared cannot keep sibling availability after membership ends. Stored scope may stay series, but former siblings would no longer open the record.",
  },
];
