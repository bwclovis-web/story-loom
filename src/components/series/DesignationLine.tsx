import { projectContextParts } from "@/domain/seriesWorkspace";
import { SERIES_MAPPING } from "@/ui/labels";

/** Subordinate designation and series position. Not a heading. */
export function DesignationLine({
  title,
  bookName,
  seriesPosition,
  member,
}: {
  title: string;
  bookName: string | null;
  seriesPosition: number | null;
  member: boolean;
}) {
  const parts = projectContextParts({
    title,
    bookName,
    seriesPosition,
    member,
    designationLabel: SERIES_MAPPING.designation,
    designationUnset: SERIES_MAPPING.designationUnset,
    positionSet: SERIES_MAPPING.positionSet,
    positionUnset: SERIES_MAPPING.positionUnset,
    positionInvalid: SERIES_MAPPING.positionInvalid,
  });
  if (parts.length === 0) return null;
  return <p className="m-0 text-sm text-[var(--color-text-muted)]">{parts.join(" · ")}</p>;
}
