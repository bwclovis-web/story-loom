import { errorIssue } from "@/domain/issues";
import {
  canCreateSimpleReferenceLink,
  isSimpleWorldLinkEndpoint,
  linkingTargetIneligibleReason,
  simpleLinkSourceIneligibleReason,
  SIMPLE_REFERENCE_LINK_LABEL,
  type ExplicitLinkAvailability,
  type ExplicitLinkStore,
  type LinkingIneligibleCode,
  type LinkingOperation,
} from "@/domain/referenceConnectivity";
import type { ReferencePickerEntry } from "@/domain/referencePicker";
import { isLinkableReferenceType, isManuscriptType, isRecordType, RECORD_TYPE_LABELS, type RecordType } from "@/domain/recordTypes";
import { seriesBookLabel, seriesRecordHref } from "@/world/seriesHome";
import type { Db, DbOrTx } from "../db";
import { MutationRejectedError } from "./errors";
import { linkReference, listLinkedReferences, unlinkReference } from "./linkService";
import {
  addRecordRelation,
  listRecordRelationsForRecord,
  removeRecordRelation,
} from "./recordRelationService";
import { listPlaceRelationsForRecord, removePlaceRelation } from "./placeRelationService";
import { listSeriesBookProjects } from "./projectService";
import { toReferencePickerEntry } from "./referencePickerService";
import { listAvailableReferences, resolveAvailableReference, type AvailableReference } from "./seriesBibleService";

export type ExplicitLinkView = {
  id: string;
  store: ExplicitLinkStore;
  direction: "outgoing" | "incoming";
  otherRecordId: string;
  title: string;
  typeLabel: string;
  homeLabel: string | null;
  availability: ExplicitLinkAvailability;
  kindLabel: string;
  href: string;
  /** False when the stored manuscript link belongs to a sibling book. */
  ownedHere: boolean;
};

function rejected(message: string, recordId?: string): MutationRejectedError {
  return new MutationRejectedError([errorIssue("INVALID_REFERENCE", message, recordId ? { recordId } : {})]);
}

function sameUndirectedPair(
  storedFrom: string,
  storedTo: string,
  requestedFrom: string,
  requestedTo: string,
): boolean {
  return (
    (storedFrom === requestedFrom && storedTo === requestedTo) ||
    (storedFrom === requestedTo && storedTo === requestedFrom)
  );
}

async function assertStoredLinkMatches(
  db: Db,
  projectId: string,
  input: { store: ExplicitLinkStore; linkId: string; fromRecordId: string; toRecordId: string },
): Promise<void> {
  if (input.store === "record_link") {
    const row = await db.recordLink.findFirst({
      where: { id: input.linkId, projectId },
      select: { fromRecordId: true, toRecordId: true },
    });
    if (!row || !sameUndirectedPair(row.fromRecordId, row.toRecordId, input.fromRecordId, input.toRecordId)) {
      throw rejected("That link is not on this record.", input.fromRecordId);
    }
    return;
  }
  if (input.store === "record_relation") {
    const row = await db.recordRelation.findFirst({
      where: { id: input.linkId, projectId },
      select: { fromRecordId: true, toRecordId: true },
    });
    if (!row || !sameUndirectedPair(row.fromRecordId, row.toRecordId, input.fromRecordId, input.toRecordId)) {
      throw rejected("That link is not on this record.", input.fromRecordId);
    }
    return;
  }
  const row = await db.placeRelation.findFirst({
    where: { id: input.linkId, projectId },
    select: { fromRecordId: true, toRecordId: true },
  });
  if (!row || !sameUndirectedPair(row.fromRecordId, row.toRecordId, input.fromRecordId, input.toRecordId)) {
    throw rejected("That link is not on this record.", input.fromRecordId);
  }
}

function recordHref(projectId: string, recordId: string): string {
  return seriesRecordHref(projectId, recordId);
}

const LINKING_INELIGIBLE_MESSAGES: Record<LinkingIneligibleCode, string> = {
  "sibling-read-only": "Series-shared references are edited in the home book.",
  "manuscript-same-project":
    "Manuscript links stay in this book. A series-shared reference from another book cannot be linked from this chapter or scene.",
  "manuscript-target": "That record cannot be linked from a chapter or scene.",
  "relation-endpoint": "That record cannot be a relationship target.",
  "place-target": "Place relationships need another place.",
  "source-cannot-link": "This record cannot start this relationship.",
  "nested-record": "Nested records cannot take a simple explicit link.",
  "glossary-term": "Glossary terms stay on the glossary.",
};

function asRecordType(type: string): RecordType | null {
  return isRecordType(type) ? type : null;
}

function eligibilityInput(
  viewingProjectId: string,
  operation: LinkingOperation,
  source: AvailableReference,
  target: AvailableReference,
) {
  const sourceType = asRecordType(source.record.type);
  const targetType = asRecordType(target.record.type);
  if (!sourceType || !targetType) return null;
  return {
    operation,
    viewingProjectId,
    source: { type: sourceType, fields: source.record.fields, home: Boolean(source.home) },
    target: {
      type: targetType,
      fields: target.record.fields,
      projectId: target.record.projectId,
      home: Boolean(target.home),
    },
  };
}

export async function listLinkingPickerEntries(
  db: DbOrTx,
  viewingProjectId: string,
  sourceRecordId: string,
  operation: LinkingOperation,
  types?: readonly RecordType[],
): Promise<{
  entries: ReferencePickerEntry[];
  seriesMember: boolean;
  ineligibleReasons: Record<string, LinkingIneligibleCode>;
}> {
  const source = await resolveAvailableReference(db, viewingProjectId, sourceRecordId);
  if (!source) throw rejected(`Record ${sourceRecordId} is not available in this book.`, sourceRecordId);
  const books = await listSeriesBookProjects(db, viewingProjectId);
  const available = await listAvailableReferences(
    db,
    viewingProjectId,
    types ? { types } : { linkableOnly: true },
  );
  const ineligibleReasons: Record<string, LinkingIneligibleCode> = {};
  for (const target of available) {
    const input = eligibilityInput(viewingProjectId, operation, source, target);
    const reason = input ? linkingTargetIneligibleReason(input) : "relation-endpoint";
    if (reason) ineligibleReasons[target.record.id] = reason;
  }
  return {
    entries: available.map(toReferencePickerEntry),
    seriesMember: books.length > 1,
    ineligibleReasons,
  };
}

async function describeTarget(
  db: DbOrTx,
  projectId: string,
  recordId: string,
  fallbackTitle: string,
  fallbackTypeLabel: string,
): Promise<Pick<ExplicitLinkView, "title" | "typeLabel" | "homeLabel" | "availability" | "href">> {
  const resolved = await resolveAvailableReference(db, projectId, recordId);
  if (!resolved) {
    return {
      title: fallbackTitle,
      typeLabel: fallbackTypeLabel,
      homeLabel: null,
      availability: "unavailable",
      href: recordHref(projectId, recordId),
    };
  }
  return {
    title: resolved.record.title,
    typeLabel: isRecordType(resolved.record.type) ? RECORD_TYPE_LABELS[resolved.record.type] : fallbackTypeLabel,
    homeLabel: resolved.home ? resolved.home.bookName?.trim() || resolved.home.title : null,
    availability: resolved.isShared ? "series" : "this-book",
    href: recordHref(projectId, recordId),
  };
}

async function listIncomingManuscriptBacklinks(
  db: DbOrTx,
  projectId: string,
  recordId: string,
): Promise<ExplicitLinkView[]> {
  const siblings = await listSeriesBookProjects(db, projectId);
  const books = siblings.length > 0 ? siblings : [{ id: projectId, title: "", bookName: null }];
  const bookById = new Map(books.map((book) => [book.id, book]));
  const rows = await db.recordLink.findMany({
    where: {
      toRecordId: recordId,
      projectId: { in: books.map((book) => book.id) },
      from: { trashedAt: null },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    include: { from: { select: { id: true, title: true, type: true, projectId: true } } },
  });
  const incoming: ExplicitLinkView[] = [];
  for (const row of rows) {
    if (!isRecordType(row.from.type) || !isManuscriptType(row.from.type)) continue;
    if (row.from.projectId !== row.projectId) continue;
    const ownedHere = row.projectId === projectId;
    if (ownedHere) {
      const described = await describeTarget(
        db,
        projectId,
        row.from.id,
        row.from.title,
        RECORD_TYPE_LABELS[row.from.type],
      );
      incoming.push({
        id: `${row.from.id}:${recordId}`,
        store: "record_link",
        direction: "incoming",
        otherRecordId: row.from.id,
        kindLabel: "Linked from manuscript",
        ownedHere: true,
        ...described,
      });
      continue;
    }
    const owner = bookById.get(row.projectId);
    incoming.push({
      id: `${row.from.id}:${recordId}`,
      store: "record_link",
      direction: "incoming",
      otherRecordId: row.from.id,
      title: row.from.title,
      typeLabel: RECORD_TYPE_LABELS[row.from.type],
      homeLabel: owner ? seriesBookLabel(owner) : null,
      availability: "sibling-book",
      kindLabel: "Linked from manuscript",
      href: recordHref(row.projectId, row.from.id),
      ownedHere: false,
    });
  }
  return incoming;
}

export async function listExplicitLinksForRecord(
  db: DbOrTx,
  projectId: string,
  recordId: string,
): Promise<{ outgoing: ExplicitLinkView[]; incoming: ExplicitLinkView[] }> {
  const source = await resolveAvailableReference(db, projectId, recordId);
  if (!source) throw rejected(`Record ${recordId} is not available in this book.`, recordId);
  const outgoing: ExplicitLinkView[] = [];
  const incoming: ExplicitLinkView[] = [];

  if (isRecordType(source.record.type) && isManuscriptType(source.record.type)) {
    const links = await listLinkedReferences(db, projectId, recordId);
    for (const link of links) {
      const described = await describeTarget(db, projectId, link.recordId, link.title, RECORD_TYPE_LABELS[link.type]);
      outgoing.push({
        id: link.linkId,
        store: "record_link",
        direction: "outgoing",
        otherRecordId: link.recordId,
        kindLabel: "Linked reference",
        ownedHere: true,
        ...described,
      });
    }
    return { outgoing, incoming };
  }

  if (isRecordType(source.record.type) && isLinkableReferenceType(source.record.type)) {
    const manuscriptLinks = await listIncomingManuscriptBacklinks(db, projectId, recordId);
    incoming.push(...manuscriptLinks);
  }

  if (isRecordType(source.record.type) && isSimpleWorldLinkEndpoint(source.record.type, source.record.fields)) {
    const relations = await listRecordRelationsForRecord(db, projectId, recordId);
    for (const row of relations.outgoing) {
      const described = await describeTarget(db, projectId, row.toRecordId, row.toTitle, row.toTypeLabel);
      outgoing.push({
        id: row.id,
        store: "record_relation",
        direction: "outgoing",
        otherRecordId: row.toRecordId,
        kindLabel: row.kindLabel,
        ownedHere: true,
        ...described,
      });
    }
    for (const row of relations.incoming) {
      const described = await describeTarget(db, projectId, row.fromRecordId, row.fromTitle, row.fromTypeLabel);
      incoming.push({
        id: row.id,
        store: "record_relation",
        direction: "incoming",
        otherRecordId: row.fromRecordId,
        kindLabel: row.kindLabel,
        ownedHere: true,
        ...described,
      });
    }
  }

  const places = await listPlaceRelationsForRecord(db, projectId, recordId);
  for (const row of places.outgoing) {
    const described = await describeTarget(db, projectId, row.toRecordId, row.toTitle, row.toTypeLabel);
    outgoing.push({
      id: row.id,
      store: "place_relation",
      direction: "outgoing",
      otherRecordId: row.toRecordId,
      kindLabel: row.kindLabel,
      ownedHere: true,
      ...described,
    });
  }
  for (const row of places.incoming) {
    const described = await describeTarget(db, projectId, row.fromRecordId, row.fromTitle, row.fromTypeLabel);
    incoming.push({
      id: row.id,
      store: "place_relation",
      direction: "incoming",
      otherRecordId: row.fromRecordId,
      kindLabel: row.kindLabel,
      ownedHere: true,
      ...described,
    });
  }

  return { outgoing, incoming };
}

export async function addExplicitReferenceLink(
  db: Db,
  projectId: string,
  fromRecordId: string,
  toRecordId: string,
): Promise<void> {
  if (fromRecordId === toRecordId) throw rejected("A record cannot link to itself.", fromRecordId);
  const from = await resolveAvailableReference(db, projectId, fromRecordId);
  if (!from) throw rejected(`Record ${fromRecordId} is not available in this book.`, fromRecordId);
  if (from.home) {
    throw rejected("Series-shared references are edited in the home book.", fromRecordId);
  }
  if (!isRecordType(from.record.type) || !canCreateSimpleReferenceLink(from.record.type, from.record.fields)) {
    const sourceReason = isRecordType(from.record.type)
      ? simpleLinkSourceIneligibleReason(from.record.type, from.record.fields)
      : "source-cannot-link";
    throw rejected(LINKING_INELIGIBLE_MESSAGES[sourceReason ?? "source-cannot-link"], fromRecordId);
  }
  const target = await resolveAvailableReference(db, projectId, toRecordId);
  if (!target) throw rejected(`Record ${toRecordId} is not available in this book.`, toRecordId);

  const eligibility = eligibilityInput(projectId, "explicit-link", from, target);
  const ineligible = eligibility ? linkingTargetIneligibleReason(eligibility) : "relation-endpoint";
  if (ineligible) throw rejected(LINKING_INELIGIBLE_MESSAGES[ineligible], toRecordId);

  if (isManuscriptType(from.record.type)) {
    await linkReference(db, projectId, fromRecordId, toRecordId);
    return;
  }

  const existing = await listRecordRelationsForRecord(db, projectId, fromRecordId);
  if (
    existing.outgoing.some(
      (row) =>
        row.toRecordId === toRecordId &&
        row.kind === "custom" &&
        row.customLabel === SIMPLE_REFERENCE_LINK_LABEL,
    )
  ) {
    throw rejected("That reference is already linked here.", toRecordId);
  }

  await addRecordRelation(db, projectId, {
    fromRecordId,
    toRecordId,
    kind: "custom",
    customLabel: SIMPLE_REFERENCE_LINK_LABEL,
    scope: "book",
  });
}

export async function removeExplicitReferenceLink(
  db: Db,
  projectId: string,
  input: {
    store: ExplicitLinkStore;
    linkId: string;
    fromRecordId: string;
    toRecordId: string;
    actingRecordId: string;
  },
): Promise<void> {
  const acting = await resolveAvailableReference(db, projectId, input.actingRecordId);
  if (!acting) throw rejected(`Record ${input.actingRecordId} is not available in this book.`, input.actingRecordId);
  if (acting.home) {
    throw rejected("Series-shared references are edited in the home book.", input.actingRecordId);
  }
  if (input.actingRecordId !== input.fromRecordId && input.actingRecordId !== input.toRecordId) {
    throw rejected("That link is not on this record.", input.actingRecordId);
  }
  const from = await resolveAvailableReference(db, projectId, input.fromRecordId);
  const to = await resolveAvailableReference(db, projectId, input.toRecordId);
  if (!from && !to) {
    throw rejected("That link is not available in this book.", input.actingRecordId);
  }
  await assertStoredLinkMatches(db, projectId, input);
  if (input.store === "record_link") {
    if (from && isRecordType(from.record.type) && isManuscriptType(from.record.type)) {
      await unlinkReference(db, projectId, input.fromRecordId, input.toRecordId);
      return;
    }
    await unlinkReference(db, projectId, input.toRecordId, input.fromRecordId);
    return;
  }
  if (input.store === "record_relation") {
    await removeRecordRelation(db, projectId, input.linkId);
    return;
  }
  await removePlaceRelation(db, projectId, input.linkId);
}
