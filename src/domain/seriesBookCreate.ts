import { sha256, stableStringify } from "@/domain/json";
import {
  DEFAULT_PROJECT_TEMPLATE,
  isProjectTemplateId,
  type ProjectTemplateId,
} from "@/domain/projectTemplates";
import {
  landingPathForStart,
  resolveProjectStart,
  type ProjectStartId,
} from "@/domain/projectStarts";
import type { SeriesLifecycleAvailabilityChange } from "@/domain/seriesLifecycle";

/**
 * Direct creation of one new book inside an existing live series.
 * Membership is confirmed for the opened series id. Titles, leftover
 * series names, and template labels are not membership.
 */

export const SERIES_BOOK_CREATE_PREVIEW_KIND = "series-book-create-preview" as const;
export const SERIES_BOOK_CREATE_AUDIT = "series.membership.create_book";
export const SERIES_BOOK_TITLE_MAX = 200;
export const SERIES_BOOK_DESIGNATION_MAX = 200;

export const SERIES_BOOK_TEMPLATE_IDS = [
  "novel",
  "fantasy",
  "science_fiction",
  "mystery",
  "romance",
  "screenplay",
] as const;

export type SeriesBookTemplateId = (typeof SERIES_BOOK_TEMPLATE_IDS)[number];

export interface SeriesBookCreatePreview {
  kind: typeof SERIES_BOOK_CREATE_PREVIEW_KIND;
  workspaceId: string;
  workspaceName: string;
  seriesId: string;
  seriesName: string;
  title: string;
  bookName: string | null;
  start: ProjectStartId;
  templateId: ProjectTemplateId | null;
  requestId: string;
  seriesPosition: null;
  members: Array<{ projectId: string; seriesPosition: number | null }>;
  storedWorldScopesUnchanged: true;
  newlyAvailable: SeriesLifecycleAvailabilityChange[];
  previewToken: string;
}

export function seriesBookCreatePath(workspaceId: string, seriesId: string): string {
  return `/workspaces/${encodeURIComponent(workspaceId)}/series/${encodeURIComponent(seriesId)}/books/new`;
}

export function isSeriesBookTemplateId(value: string): value is SeriesBookTemplateId {
  return (SERIES_BOOK_TEMPLATE_IDS as readonly string[]).includes(value);
}

export function requiredSeriesBookTitle(value: string | null | undefined): string | null {
  const title = value?.trim() ?? "";
  if (!title || title.length > SERIES_BOOK_TITLE_MAX) return null;
  return title;
}

export function optionalSeriesBookDesignation(value: string | null | undefined): string | null | "too_long" {
  const name = value?.trim() ?? "";
  if (!name) return null;
  if (name.length > SERIES_BOOK_DESIGNATION_MAX) return "too_long";
  return name;
}

export function resolveSeriesBookTemplate(
  start: ProjectStartId,
  rawTemplate: string | null | undefined,
): { templateId: ProjectTemplateId | null; refusedSeriesTemplate: boolean } {
  if (start !== "manuscript") return { templateId: null, refusedSeriesTemplate: false };
  if (rawTemplate === "series") return { templateId: null, refusedSeriesTemplate: true };
  if (rawTemplate && isSeriesBookTemplateId(rawTemplate)) {
    return { templateId: rawTemplate, refusedSeriesTemplate: false };
  }
  if (rawTemplate && isProjectTemplateId(rawTemplate) && rawTemplate !== "series") {
    return { templateId: rawTemplate, refusedSeriesTemplate: false };
  }
  return { templateId: DEFAULT_PROJECT_TEMPLATE, refusedSeriesTemplate: false };
}

export function seriesBookCreateToken(preview: Omit<SeriesBookCreatePreview, "previewToken">): string {
  return sha256(stableStringify(preview));
}

export function landingPathForSeriesBook(projectId: string, start: string | null | undefined): string {
  return landingPathForStart(projectId, resolveProjectStart(start));
}

export function upgradePathForSeriesBook(projectId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/upgrade`;
}
