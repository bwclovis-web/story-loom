/**
 * Series workspace presentation helpers.
 *
 * Designation, series position, publication order, and chronology stay
 * independent. These helpers never infer a position or rewrite a title.
 */

import { classifySeriesPosition, seriesOrderPath, type SeriesPositionKind } from "@/domain/seriesOrder";

export function visibleDesignation(title: string, bookName: string | null | undefined): string | null {
  const designation = bookName?.trim() || null;
  if (!designation) return null;
  if (designation === title.trim()) return null;
  return designation;
}

export function seriesPositionLabel(
  seriesPosition: number | null,
  labels: {
    positionSet: (position: number) => string;
    positionUnset: string;
    positionInvalid: (position: number) => string;
  },
): string {
  const kind = classifySeriesPosition(seriesPosition);
  if (kind === "unpositioned") return labels.positionUnset;
  if (kind === "valid" && seriesPosition != null) return labels.positionSet(seriesPosition);
  return labels.positionInvalid(seriesPosition ?? 0);
}

export function projectContextParts(input: {
  title: string;
  bookName: string | null;
  seriesPosition: number | null;
  member: boolean;
  designationLabel: string;
  designationUnset: string;
  positionSet: (position: number) => string;
  positionUnset: string;
  positionInvalid: (position: number) => string;
}): string[] {
  const parts: string[] = [];
  const designation = visibleDesignation(input.title, input.bookName);
  if (designation) parts.push(`${input.designationLabel}: ${designation}`);
  else if (!input.bookName?.trim() && input.member) parts.push(input.designationUnset);
  if (input.member) {
    parts.push(
      seriesPositionLabel(input.seriesPosition, {
        positionSet: input.positionSet,
        positionUnset: input.positionUnset,
        positionInvalid: input.positionInvalid,
      }),
    );
  }
  return parts;
}

export function projectWriteHref(projectId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/write`;
}

export function projectWeaveHref(projectId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/plan`;
}

export function projectWeaveGridHref(projectId: string, gridId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/plan/weave/${encodeURIComponent(gridId)}`;
}

export function projectWorldHref(projectId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/world`;
}

export function projectAssistantHref(projectId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/assistant`;
}

export function projectUpgradeHref(projectId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/upgrade`;
}

export { seriesOrderPath };
export type { SeriesPositionKind };
