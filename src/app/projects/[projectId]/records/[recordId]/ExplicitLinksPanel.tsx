"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Atoms/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { IssueList } from "@/components/IssueList";
import { ReferenceTargetPicker } from "@/components/world/referencePicker/ReferenceTargetPicker";
import type { Issue } from "@/domain/issues";
import type { ReferencePickerEntry } from "@/domain/referencePicker";
import type { ExplicitLinkView } from "@/server/services/referenceConnectivityService";
import { REFERENCE_LINKS, REFERENCE_PICKER } from "@/ui/labels";
import {
  addExplicitReferenceLinkAction,
  removeExplicitReferenceLinkAction,
} from "../referenceConnectivityActions";

function availabilityLabel(link: ExplicitLinkView): string {
  if (link.availability === "unavailable") return REFERENCE_LINKS.unavailable;
  if (link.availability === "series") {
    return link.homeLabel ? `${REFERENCE_PICKER.series} · ${REFERENCE_PICKER.home(link.homeLabel)}` : REFERENCE_PICKER.series;
  }
  if (link.availability === "sibling-book") {
    return link.homeLabel ? REFERENCE_PICKER.home(link.homeLabel) : REFERENCE_LINKS.siblingManuscript;
  }
  return link.homeLabel ? `${REFERENCE_PICKER.thisBook} · ${REFERENCE_PICKER.home(link.homeLabel)}` : REFERENCE_PICKER.thisBook;
}

function LinkList({
  heading,
  empty,
  links,
  pending,
  onRemove,
}: {
  heading: string;
  empty: string;
  links: ExplicitLinkView[];
  pending: boolean;
  onRemove?: (link: ExplicitLinkView) => void;
}) {
  return (
    <div className="stack" style={{ gap: "0.35rem" }}>
      <h3 className="small">{heading}</h3>
      {links.length === 0 ? (
        <EmptyState as="div">
          <p>{empty}</p>
        </EmptyState>
      ) : (
        <ul className="context-links">
          {links.map((link) => (
            <li key={`${link.store}-${link.id}-${link.direction}`} className="row" style={{ justifyContent: "space-between", gap: "0.5rem" }}>
              <span>
                <Link href={link.href}>{link.title}</Link>{" "}
                <span className="small muted">
                  {link.typeLabel} · {availabilityLabel(link)} · {link.kindLabel}
                </span>
              </span>
              {onRemove && link.ownedHere ? (
                <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={() => onRemove(link)}>
                  {REFERENCE_LINKS.remove}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ExplicitLinksPanel({
  projectId,
  recordId,
  canCreate,
  readOnly = false,
  outgoing,
  incoming,
}: {
  projectId: string;
  recordId: string;
  canCreate: boolean;
  readOnly?: boolean;
  outgoing: ExplicitLinkView[];
  incoming: ExplicitLinkView[];
}) {
  const router = useRouter();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [pendingChoice, setPendingChoice] = useState<ReferencePickerEntry | null>(null);
  const [pendingRemove, setPendingRemove] = useState<ExplicitLinkView | null>(null);
  const [pending, startTransition] = useTransition();
  const linkedIds = outgoing.map((link) => link.otherRecordId);

  return (
    <section className="panel" id="explicit-links" aria-labelledby="explicit-links-heading">
      <h2 id="explicit-links-heading">{REFERENCE_LINKS.heading}</h2>
      <p className="small muted">{REFERENCE_LINKS.note}</p>
      <IssueList issues={issues} />

      {readOnly ? <Banner tone="info">{REFERENCE_LINKS.readOnly}</Banner> : null}
      {!readOnly && !canCreate ? <Banner tone="warn">{REFERENCE_LINKS.createUnavailable}</Banner> : null}

      {!readOnly && canCreate ? (
        <div className="row" style={{ gap: "0.5rem", marginTop: "0.75rem", flexWrap: "wrap" }}>
          <ReferenceTargetPicker
            projectId={projectId}
            sourceRecordId={recordId}
            linkedIds={linkedIds}
            operation="explicit-link"
            disabled={pending}
            onChoose={(entry) => {
              setIssues([]);
              setPendingChoice(entry);
              setPendingRemove(null);
            }}
          />
        </div>
      ) : null}

      {pendingChoice ? (
        <Banner tone="info">
          <p>
            {REFERENCE_LINKS.confirmAdd(pendingChoice.title, pendingChoice.typeLabel, pendingChoice.id)}
            {" · "}
            {pendingChoice.availability === "series" ? REFERENCE_PICKER.series : REFERENCE_PICKER.thisBook}
            {pendingChoice.homeLabel ? ` · ${REFERENCE_PICKER.home(pendingChoice.homeLabel)}` : ""}
          </p>
          <div className="row" style={{ gap: "0.5rem", marginTop: "0.5rem" }}>
            <Button
              type="button"
              size="sm"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await addExplicitReferenceLinkAction(projectId, recordId, pendingChoice.id);
                  if (!result.ok) {
                    setIssues(result.issues);
                    return;
                  }
                  setIssues([]);
                  setPendingChoice(null);
                  router.refresh();
                })
              }
            >
              {REFERENCE_LINKS.confirm}
            </Button>
            <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={() => setPendingChoice(null)}>
              {REFERENCE_PICKER.cancel}
            </Button>
          </div>
        </Banner>
      ) : null}

      {pendingRemove ? (
        <Banner tone="warn">
          <p>{REFERENCE_LINKS.confirmRemove(pendingRemove.title)}</p>
          <div className="row" style={{ gap: "0.5rem", marginTop: "0.5rem" }}>
            <Button
              type="button"
              size="sm"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const fromRecordId = pendingRemove.direction === "outgoing" ? recordId : pendingRemove.otherRecordId;
                  const toRecordId = pendingRemove.direction === "outgoing" ? pendingRemove.otherRecordId : recordId;
                  const result = await removeExplicitReferenceLinkAction(projectId, {
                    store: pendingRemove.store,
                    linkId: pendingRemove.id,
                    fromRecordId,
                    toRecordId,
                    actingRecordId: recordId,
                  });
                  if (!result.ok) {
                    setIssues(result.issues);
                    return;
                  }
                  setIssues([]);
                  setPendingRemove(null);
                  router.refresh();
                })
              }
            >
              {REFERENCE_LINKS.confirm}
            </Button>
            <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={() => setPendingRemove(null)}>
              {REFERENCE_PICKER.cancel}
            </Button>
          </div>
        </Banner>
      ) : null}

      <div className="stack" style={{ marginTop: "0.75rem", gap: "0.75rem" }}>
        <LinkList
          heading={REFERENCE_LINKS.outgoing}
          empty={REFERENCE_LINKS.noOutgoing}
          links={outgoing}
          pending={pending}
          onRemove={
            readOnly
              ? undefined
              : (link) => {
                  setPendingChoice(null);
                  setPendingRemove(link);
                }
          }
        />
        <LinkList
          heading={REFERENCE_LINKS.incoming}
          empty={REFERENCE_LINKS.noIncoming}
          links={incoming}
          pending={pending}
          onRemove={
            readOnly
              ? undefined
              : (link) => {
                  setPendingChoice(null);
                  setPendingRemove(link);
                }
          }
        />
      </div>
    </section>
  );
}
