import type { DocumentHeading } from "@/components/world/DocumentSectionNav";

export type NumberedHeading = DocumentHeading & {
  /** Presentational outline number. Never stored in Markdown. */
  number: string;
};

/**
 * Assign presentational outline numbers from heading levels.
 * Does not mutate heading ids, text, or document content.
 */
export function numberDocumentHeadings(headings: readonly DocumentHeading[]): NumberedHeading[] {
  const counters: number[] = [];
  const topLevel = headings.length ? Math.min(...headings.map((heading) => heading.level)) : 1;
  return headings.map((heading) => {
    const level = Math.max(1, heading.level - topLevel + 1);
    counters.length = level;
    counters[level - 1] = (counters[level - 1] ?? 0) + 1;
    for (let index = 0; index < level - 1; index += 1) {
      if (!counters[index]) counters[index] = 1;
    }
    return {
      ...heading,
      number: counters.slice(0, level).join("."),
    };
  });
}
