/** Presentational picker facts. Availability is decided before a row reaches this module. */

export type ReferencePickerAvailability = "this-book" | "series";

export type ReferencePickerEntry = {
  id: string;
  title: string;
  type: string;
  typeLabel: string;
  category: string | null;
  aliases: string[];
  availability: ReferencePickerAvailability;
  homeLabel: string | null;
  excerpt: string;
};

export type ReferencePickerChoice = "selectable" | "already-linked" | "self";

export function referencePickerChoice(
  entryId: string,
  linkedIds: readonly string[],
  sourceRecordId?: string | null,
): ReferencePickerChoice {
  if (sourceRecordId && entryId === sourceRecordId) return "self";
  if (linkedIds.includes(entryId)) return "already-linked";
  return "selectable";
}

export function referencePickerMatches(entry: ReferencePickerEntry, query: string): boolean {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return true;
  const haystack = [entry.title, entry.category ?? "", ...entry.aliases].join("\n").toLocaleLowerCase();
  return haystack.includes(needle);
}

export function matchedReferencePickerAlias(entry: ReferencePickerEntry, query: string): string | null {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return null;
  return entry.aliases.find((alias) => alias.toLocaleLowerCase().includes(needle)) ?? null;
}

export function filterReferencePickerEntries(
  entries: readonly ReferencePickerEntry[],
  query: string,
  type: string,
): ReferencePickerEntry[] {
  return entries.filter((entry) => {
    if (type !== "all" && entry.type !== type) return false;
    return referencePickerMatches(entry, query);
  });
}
