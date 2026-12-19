import { RECORD_TYPE_LABELS, type RecordType } from "@/domain/recordTypes";
import type { ReferencePickerEntry } from "@/domain/referencePicker";
import { categoryLabel } from "@/ui/world";
import { aliasesOf } from "@/writing/crossRefs";
import { getTaxonomyCategory, getTaxonomySubcategory } from "@/world/taxonomy";
import { worldKindDisplayFromFields } from "@/world/worldKinds";
import type { DbOrTx } from "../db";
import { listSeriesBookProjects } from "./projectService";
import {
  listAvailableReferences,
  resolveAvailableReference,
  type AvailableReference,
} from "./seriesBibleService";

const EXCERPT_LENGTH = 240;

function excerptOf(body: string): string {
  const compact = body.replace(/\s+/g, " ").trim();
  if (compact.length <= EXCERPT_LENGTH) return compact;
  return `${compact.slice(0, EXCERPT_LENGTH).trimEnd()}…`;
}

function categoryOf(entry: AvailableReference): string | null {
  const taxonomy = entry.taxonomy;
  const primary = taxonomy?.primaryCategory ? getTaxonomyCategory(taxonomy.primaryCategory) : null;
  const sub =
    primary && taxonomy?.primarySubcategory
      ? getTaxonomySubcategory(primary.id, taxonomy.primarySubcategory)
      : null;
  const thematic = [primary?.label, sub?.label].filter(Boolean).join(" · ");
  if (thematic) return thematic;
  const kind = entry.record.type === "worldbuilding" ? worldKindDisplayFromFields(entry.record.fields) : null;
  if (kind) return kind;
  return categoryLabel(entry.record.type);
}

export function toReferencePickerEntry(entry: AvailableReference): ReferencePickerEntry {
  const homeLabel = entry.home ? entry.home.bookName?.trim() || entry.home.title : null;
  return {
    id: entry.record.id,
    title: entry.record.title,
    type: entry.record.type,
    typeLabel: RECORD_TYPE_LABELS[entry.record.type],
    category: categoryOf(entry),
    aliases: aliasesOf(entry.record.fields),
    availability: entry.isShared ? "series" : "this-book",
    homeLabel,
    excerpt: excerptOf(entry.record.body),
  };
}

/**
 * Available references for the picker. Membership and availability come only
 * from listSeriesBookProjects and listAvailableReferences.
 */
export async function listReferencePickerEntries(
  db: DbOrTx,
  viewingProjectId: string,
  types?: readonly RecordType[],
): Promise<{ entries: ReferencePickerEntry[]; seriesMember: boolean }> {
  const books = await listSeriesBookProjects(db, viewingProjectId);
  const available = await listAvailableReferences(
    db,
    viewingProjectId,
    types ? { types } : { linkableOnly: true },
  );
  return {
    entries: available.map(toReferencePickerEntry),
    seriesMember: books.length > 1,
  };
}

/** Fresh read of one available reference. Unavailable ids stay unavailable. */
export async function previewReferencePickerEntry(
  db: DbOrTx,
  viewingProjectId: string,
  recordId: string,
): Promise<ReferencePickerEntry | null> {
  const resolved = await resolveAvailableReference(db, viewingProjectId, recordId);
  return resolved ? toReferencePickerEntry(resolved) : null;
}
