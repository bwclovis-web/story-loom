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
      "A later reviewed change can set stored World scope away from series on the home record. Home identity stays. Sibling pins, cards, and relations are not deleted by unsharing.",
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
      "A later reviewed choice can remove a blocking pin, card, map image, or series-scoped relation so a version 2 backup can stay restorable. This preview does not remove them.",
  },
  {
    id: "move_to_book",
    available: false,
    explanation:
      "Move-to-book is unavailable. Home project identity is the ownership location, and relocating a record to another book is not authorized.",
  },
  {
    id: "leave_shared",
    available: false,
    explanation:
      "Leave-shared cannot keep sibling availability after membership ends. Stored scope may stay series, but former siblings would no longer open the record.",
  },
];
