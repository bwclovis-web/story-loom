import { errorIssue } from "@/domain/issues";
import {
  canCreateSimpleReferenceLink,
  SIMPLE_REFERENCE_LINK_LABEL,
  type ExplicitLinkAvailability,
  type ExplicitLinkStore,
} from "@/domain/referenceConnectivity";
import { isLinkableReferenceType, isManuscriptType, isRecordType, RECORD_TYPE_LABELS } from "@/domain/recordTypes";
import { isRecordRelationEndpoint } from "@/world/recordRelations";
import type { Db, DbOrTx } from "../db";
import { MutationRejectedError } from "./errors";
import { linkReference, listLinkedReferences, listLinkingRecords, unlinkReference } from "./linkService";
import {
  addRecordRelation,
  listRecordRelationsForRecord,
  removeRecordRelation,
} from "./recordRelationService";
import { listPlaceRelationsForRecord, removePlaceRelation } from "./placeRelationService";
import { resolveAvailableReference } from "./seriesBibleService";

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
};

function rejected(message: string, recordId?: string): MutationRejectedError {
  return new MutationRejectedError([errorIssue("INVALID_REFERENCE", message, recordId ? { recordId } : {})]);
}

function recordHref(projectId: string, recordId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/records/${encodeURIComponent(recordId)}`;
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
        ...described,
      });
    }
    return { outgoing, incoming };
  }

  if (isRecordType(source.record.type) && isLinkableReferenceType(source.record.type)) {
    const manuscriptLinks = await listLinkingRecords(db, projectId, recordId);
    for (const link of manuscriptLinks) {
      const described = await describeTarget(
        db,
        projectId,
        link.recordId,
        link.title,
        isRecordType(link.type) ? RECORD_TYPE_LABELS[link.type] : link.type,
      );
      incoming.push({
        id: `${link.recordId}:${recordId}`,
        store: "record_link",
        direction: "incoming",
        otherRecordId: link.recordId,
        kindLabel: "Linked from manuscript",
        ...described,
      });
    }
  }

  if (isRecordType(source.record.type) && isRecordRelationEndpoint(source.record.type, source.record.fields)) {
    const relations = await listRecordRelationsForRecord(db, projectId, recordId);
    for (const row of relations.outgoing) {
      const described = await describeTarget(db, projectId, row.toRecordId, row.toTitle, row.toTypeLabel);
      outgoing.push({
        id: row.id,
        store: "record_relation",
        direction: "outgoing",
        otherRecordId: row.toRecordId,
        kindLabel: row.kindLabel,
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
    throw rejected(
      "This record cannot take a simple explicit link yet. Broader reference-type connectivity stays deferred.",
      fromRecordId,
    );
  }
  const target = await resolveAvailableReference(db, projectId, toRecordId);
  if (!target) throw rejected(`Record ${toRecordId} is not available in this book.`, toRecordId);

  if (isManuscriptType(from.record.type)) {
    await linkReference(db, projectId, fromRecordId, toRecordId);
    return;
  }

  if (!isRecordType(target.record.type) || !isRecordRelationEndpoint(target.record.type, target.record.fields)) {
    throw rejected(
      "That record cannot be a simple link target yet. Broader reference-type connectivity stays deferred.",
      toRecordId,
    );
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
  input: { store: ExplicitLinkStore; linkId: string; fromRecordId: string; toRecordId: string },
): Promise<void> {
  const from = await resolveAvailableReference(db, projectId, input.fromRecordId);
  const to = await resolveAvailableReference(db, projectId, input.toRecordId);
  if (from?.home && to?.home) {
    throw rejected("Series-shared references are edited in the home book.", input.fromRecordId);
  }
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
