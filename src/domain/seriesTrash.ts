import { sha256, stableStringify } from "@/domain/json";

/**
 * Preview tokens and paths for Series Trash and restoration.
 * Memberships and stored scopes stay unchanged.
 */

export const SERIES_TRASH_PREVIEW_KIND = "series-trash-preview" as const;

export type SeriesTrashOperation = "trash" | "restore";

export interface SeriesTrashMember {
  projectId: string;
  title: string;
  trashed: boolean;
  seriesPosition: number | null;
}

export interface SeriesTrashAvailabilityChange {
  recordId: string;
  title: string;
  homeProjectId: string;
  homeTitle: string;
  viewingProjectId: string;
  viewingTitle: string;
}

export interface SeriesTrashPreview {
  kind: typeof SERIES_TRASH_PREVIEW_KIND;
  operation: SeriesTrashOperation;
  workspaceId: string;
  workspaceName: string;
  seriesId: string;
  seriesName: string;
  trashedAt: string | null;
  members: SeriesTrashMember[];
  storedWorldScopesUnchanged: true;
  availabilityChanges: SeriesTrashAvailabilityChange[];
  previewToken: string;
}

export function seriesTrashPath(workspaceId: string, seriesId: string): string {
  return `/workspaces/${encodeURIComponent(workspaceId)}/series/${encodeURIComponent(seriesId)}/trash`;
}

export function seriesRestorePath(seriesId: string): string {
  return `/trash/series/${encodeURIComponent(seriesId)}`;
}

export function seriesTrashToken(preview: Omit<SeriesTrashPreview, "previewToken">): string {
  return sha256(stableStringify(preview));
}
