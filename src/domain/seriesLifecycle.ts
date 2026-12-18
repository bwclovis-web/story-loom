import { sha256, stableStringify } from "@/domain/json";

/**
 * Preview tokens and paths for the WP7a Series lifecycle writer.
 * Membership is never inferred from a stored series name.
 */

export const SERIES_LIFECYCLE_PREVIEW_KIND = "series-lifecycle-preview" as const;
export const SERIES_NAME_MAX = 200;

export type SeriesLifecycleOperation = "create" | "rename" | "join" | "convert";

export interface SeriesLifecycleAvailabilityChange {
  recordId: string;
  title: string;
  homeProjectId: string;
  homeTitle: string;
  viewingProjectId: string;
  viewingTitle: string;
}

export interface SeriesLifecyclePreview {
  kind: typeof SERIES_LIFECYCLE_PREVIEW_KIND;
  operation: SeriesLifecycleOperation;
  workspaceId: string;
  workspaceName: string;
  seriesId: string | null;
  seriesName: string | null;
  proposedName: string | null;
  projectId: string | null;
  projectTitle: string | null;
  seriesPosition: null;
  storedSeriesName: string | null;
  storedBookName: string | null;
  assignmentRevision: number | null;
  members: Array<{ projectId: string; seriesPosition: number | null }>;
  storedWorldScopesUnchanged: true;
  newlyAvailable: SeriesLifecycleAvailabilityChange[];
  previewToken: string;
}

export function seriesCreatePath(workspaceId: string): string {
  return `/workspaces/${encodeURIComponent(workspaceId)}/series/new`;
}

export function seriesRenamePath(workspaceId: string, seriesId: string): string {
  return `/workspaces/${encodeURIComponent(workspaceId)}/series/${encodeURIComponent(seriesId)}/rename`;
}

export function seriesJoinPath(workspaceId: string, seriesId: string): string {
  return `/workspaces/${encodeURIComponent(workspaceId)}/series/${encodeURIComponent(seriesId)}/join`;
}

export function seriesConvertPath(workspaceId: string, projectId: string): string {
  return `/workspaces/${encodeURIComponent(workspaceId)}/series/convert?projectId=${encodeURIComponent(projectId)}`;
}

export function requiredSeriesName(value: string): string | null {
  const name = value.trim();
  if (!name || name.length > SERIES_NAME_MAX) return null;
  return name;
}

export function seriesLifecycleToken(preview: Omit<SeriesLifecyclePreview, "previewToken">): string {
  return sha256(stableStringify(preview));
}
