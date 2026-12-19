"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Atoms/Button";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { IssueList } from "@/components/IssueList";
import type { Issue } from "@/domain/issues";
import {
  PLACE_RELATION_KINDS,
  PLACE_RELATION_LABELS,
  type PlaceRelationKind,
  type PlaceRelationView,
} from "@/world/placeRelations";
import { RELATION_SCOPE_LABELS, type RelationScope } from "@/domain/assignments";
import { SERIES, WORLD } from "@/ui/labels";
import { addPlaceRelationAction, removePlaceRelationAction } from "../../world/maps/actions";
import { ReferenceTargetPicker } from "@/components/world/referencePicker/ReferenceTargetPicker";
import type { ReferencePickerEntry } from "@/domain/referencePicker";

export function PlaceRelations({
  projectId,
  recordId,
  outgoing,
  incoming,
  choices,
  canShareSeries = false,
}: {
  projectId: string;
  recordId: string;
  outgoing: PlaceRelationView[];
  incoming: PlaceRelationView[];
  choices: Array<{ id: string; title: string; typeLabel: string; homeLabel?: string | null }>;
  canShareSeries?: boolean;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<PlaceRelationKind>("part_of");
  const [toRecordId, setToRecordId] = useState("");
  const [toChoice, setToChoice] = useState<ReferencePickerEntry | null>(null);
  const [scope, setScope] = useState<RelationScope>("book");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [pending, startTransition] = useTransition();
  const base = `/projects/${encodeURIComponent(projectId)}/records`;

  return (
    <section className="panel" id="place-relations" aria-labelledby="place-relations-heading">
      <h2 id="place-relations-heading">{WORLD.placeRelations}</h2>
      <p className="small muted">{WORLD.placeRelationsNote}</p>
      <IssueList issues={issues} />

      <div className="stack" style={{ marginTop: "0.75rem" }}>
        <h3 className="small">{WORLD.relationOutgoing}</h3>
        {outgoing.length === 0 ? (
          <p className="muted small">{WORLD.noPlaceRelations}</p>
        ) : (
          <ul className="context-links">
            {outgoing.map((r) => (
              <li key={r.id} className="row" style={{ justifyContent: "space-between", gap: "0.5rem" }}>
                <span>
                  {r.kindLabel}{" "}
                  <Link href={`${base}/${encodeURIComponent(r.toRecordId)}`}>{r.toTitle}</Link>
                  <span className="small muted">
                    {" "}
                    ({r.toTypeLabel}
                    {r.scope === "series" ? ` · ${SERIES.scopeWholeSeries}` : ` · ${SERIES.scopeThisBook}`})
                  </span>
                </span>
                <Button
                  type="button"
                 
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      const result = await removePlaceRelationAction(projectId, r.id, [r.fromRecordId, r.toRecordId]);
                      if (!result.ok) setIssues(result.issues);
                      else {
                        setIssues([]);
                        router.refresh();
                      }
                    })
                  }
                 variant="secondary" size="sm">
                  {WORLD.removePlaceRelation}
                </Button>
              </li>
            ))}
          </ul>
        )}

        <h3 className="small">{WORLD.relationIncoming}</h3>
        {incoming.length === 0 ? (
          <p className="muted small">{WORLD.noPlaceRelations}</p>
        ) : (
          <ul className="context-links">
            {incoming.map((r) => (
              <li key={r.id}>
                <Link href={`${base}/${encodeURIComponent(r.fromRecordId)}`}>{r.fromTitle}</Link>
                <span className="small muted">
                  {" "}
                  {r.kindLabel.toLowerCase()} this place ({r.fromTypeLabel})
                </span>
              </li>
            ))}
          </ul>
        )}

        <form
          className="row"
          style={{ flexWrap: "wrap", gap: "0.5rem", alignItems: "end" }}
          onSubmit={(e) => {
            e.preventDefault();
            if (!toRecordId) return;
            startTransition(async () => {
              const result = await addPlaceRelationAction(projectId, {
                fromRecordId: recordId,
                toRecordId,
                kind,
                scope,
              });
              if (!result.ok) {
                setIssues(result.issues);
                return;
              }
              setIssues([]);
              setToRecordId("");
              setToChoice(null);
              router.refresh();
            });
          }}
        >
          <label>
            {WORLD.relationKind}
            <select value={kind} onChange={(e) => setKind(e.target.value as PlaceRelationKind)}>
              {PLACE_RELATION_KINDS.map((k) => (
                <option key={k} value={k}>
                  {PLACE_RELATION_LABELS[k]}
                </option>
              ))}
            </select>
          </label>
          <div>
            <p className="small">{WORLD.relationTo}</p>
            <ReferenceTargetPicker
              projectId={projectId}
              sourceRecordId={recordId}
              linkedIds={outgoing.map((row) => row.toRecordId)}
              allowedTypes={["worldbuilding"]}
              operation="place-relation"
              disabled={pending}
              onChoose={(entry) => {
                setToChoice(entry);
                setToRecordId(entry.id);
              }}
            />
            {toChoice ? (
              <p className="small">
                {toChoice.title} ({toChoice.typeLabel}
                {toChoice.homeLabel ? ` · ${toChoice.homeLabel}` : ""}) · <code>{toChoice.id}</code>
              </p>
            ) : (
              <p className="small muted">{WORLD.chooseRelatedPlace}</p>
            )}
          </div>
          {canShareSeries ? (
            <label>
              Visibility
              <select value={scope} onChange={(e) => setScope(e.target.value as RelationScope)}>
                <option value="book">{RELATION_SCOPE_LABELS.book}</option>
                <option value="series">{RELATION_SCOPE_LABELS.series}</option>
              </select>
            </label>
          ) : null}
          <Button type="submit" disabled={pending || !toRecordId} size="sm">
            {WORLD.addPlaceRelation}
          </Button>
        </form>
      </div>
    </section>
  );
}
