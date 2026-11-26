"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Atoms/Button";
import { ManuscriptRecordLinks, StoryEventNavLinks } from "@/components/writing/ManuscriptTargetLinks";
import type { WritingPointContext } from "@/server/services/writingPointContextService";
import { WRITE } from "@/ui/labels";
import {
  clearStoryTimeAnchorAction,
  listStoryEventsForAnchorAction,
  loadWritingPointContextAction,
  setStoryTimeAnchorAction,
} from "@/app/projects/[projectId]/records/[recordId]/storyTimeActions";

type EventChoice = { id: string; title: string; timeLabel: string; planned: boolean };

/**
 * Compact “at this point” writing context. Loads on demand — no model calls.
 * Anchor edits are metadata only; they must not clear unsaved editor text.
 */
export function StoryTimeRail(props: {
  projectId: string;
  recordId: string;
  recordRevision: number;
  kind: "chapter" | "scene";
  editorDirty: boolean;
  /** Nested-scene lock recovery still blocks save; this panel must not bypass it. */
  locksBlockingSave?: boolean;
}) {
  const [ctx, setCtx] = useState<WritingPointContext | null>(null);
  const [events, setEvents] = useState<EventChoice[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [relation, setRelation] = useState<"at" | "before" | "after">("at");
  const [eventId, setEventId] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [explicitIds, setExplicitIds] = useState<string[]>([]);

  const reload = useCallback(() => {
    startTransition(async () => {
      setError(null);
      try {
        const [next, eventList] = await Promise.all([
          loadWritingPointContextAction(props.projectId, props.recordId, {
            unsavedEditorText: props.editorDirty,
            explicitCharacterIds: explicitIds.length ? explicitIds : undefined,
          }),
          listStoryEventsForAnchorAction(props.projectId),
        ]);
        setCtx(next);
        setEvents(eventList);
        if (next?.storyTime.anchor?.relation) setRelation(next.storyTime.anchor.relation);
        if (next?.storyTime.anchor?.storyEventId) setEventId(next.storyTime.anchor.storyEventId);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load story-time context.");
      }
    });
  }, [props.projectId, props.recordId, props.editorDirty, explicitIds]);

  useEffect(() => {
    reload();
  }, [reload]);

  const saveAnchor = () => {
    if (!eventId) {
      setError("Choose a story event.");
      return;
    }
    startTransition(async () => {
      setError(null);
      const result = await setStoryTimeAnchorAction(props.projectId, props.recordId, {
        relation,
        storyEventId: eventId,
        expectedAnchorRevision: ctx?.storyTime.anchor?.revision ?? null,
        expectedRecordRevision: props.recordRevision,
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      reload();
    });
  };

  const clear = () => {
    const rev = ctx?.storyTime.anchor?.revision;
    if (rev == null) return;
    startTransition(async () => {
      setError(null);
      const result = await clearStoryTimeAnchorAction(props.projectId, props.recordId, {
        expectedAnchorRevision: rev,
        expectedRecordRevision: props.recordRevision,
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      reload();
    });
  };

  const status = ctx?.storyTime.status;
  const tone =
    status === "resolved" || status === "inherited"
      ? "ok"
      : status === "multiple"
        ? "warn"
        : "info";

  return (
    <section className="story-time-rail stack" aria-label={WRITE.atThisPoint}>
      <div className="row wrap" style={{ justifyContent: "space-between", gap: "0.5rem", alignItems: "center" }}>
        <h3 className="small" style={{ margin: 0 }}>
          {WRITE.atThisPoint}
        </h3>
        <Button type="button" size="sm" variant="ghost" onClick={() => setExpanded((v) => !v)} disabled={pending}>
          {expanded ? "Hide details" : "Show details"}
        </Button>
      </div>

      {error ? <Banner tone="error">{error}</Banner> : null}
      {props.locksBlockingSave ? (
        <p className="small muted">{WRITE.nestedLocksBlockedSave}</p>
      ) : null}
      {props.editorDirty ? <p className="small muted">{WRITE.storyTimeUnsaved}</p> : null}

      {ctx ? (
        <Banner tone={tone === "ok" ? "ok" : tone === "warn" ? "warn" : "info"} role="status">
          <p>
            <strong>{WRITE.storyTime}: </strong>
            {status === "unresolved" || status === "unavailable"
              ? WRITE.storyTimeUnresolved
              : status === "multiple"
                ? WRITE.storyTimeMultiple
                : status === "inherited"
                  ? WRITE.storyTimeInherited
                  : ctx.storyTime.chapterIsReference
                    ? WRITE.storyTimeReference
                    : ctx.anchorLabel}
          </p>
          {ctx.storyTime.reason ? <p className="small">{ctx.storyTime.reason}</p> : null}
          {ctx.anchorLabel && status !== "unresolved" && status !== "unavailable" ? (
            <p className="small muted">
              {WRITE.storyTimeHappens}:{" "}
              <StoryEventNavLinks
                projectId={props.projectId}
                eventId={ctx.storyTime.storyEventId}
                eventTitle={ctx.storyTime.eventTitle || ctx.anchorLabel}
                manuscriptRecordId={props.recordId}
              />
              {ctx.storyTime.inherited ? ` · ${WRITE.storyTimeInherited}` : ""}
            </p>
          ) : null}
          {status === "unavailable" ? (
            <p className="small muted">
              <StoryEventNavLinks
                projectId={props.projectId}
                eventId={null}
                eventTitle={ctx.storyTime.anchor?.eventTitleSnapshot || ctx.storyTime.eventTitle || "Event"}
                unavailable
              />
            </p>
          ) : null}
        </Banner>
      ) : (
        <p className="small muted">{pending ? WRITE.storyTimeWorking : "…"}</p>
      )}

      {ctx?.storyTime.sceneChoices.length ? (
        <ul className="small stack" style={{ listStyle: "none", padding: 0, margin: 0, gap: "0.25rem" }}>
          {ctx.storyTime.sceneChoices.map((scene) => (
            <li key={scene.id}>
              <ManuscriptRecordLinks
                projectId={props.projectId}
                recordId={scene.id}
                title={scene.title}
                kind="manuscript_scene"
                showOpenAction
              />
              <span className="muted"> — {scene.anchorLabel}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <details
        id="story-time-set"
        open={status === "unresolved" || status === "unavailable" || status === "multiple"}
      >
        <summary className="small">{WRITE.storyTimeSet}</summary>
        <div className="stack" style={{ marginTop: "0.5rem" }}>
          {events.length === 0 ? (
            <p className="small muted">{WRITE.storyTimeNoEvents}</p>
          ) : (
            <>
              <label className="small">
                {WRITE.storyTimePickEvent}
                <select value={eventId} onChange={(e) => setEventId(e.target.value)} disabled={pending}>
                  <option value="">Choose…</option>
                  {events.map((event) => (
                    <option key={event.id} value={event.id}>
                      {event.title}
                      {event.timeLabel ? ` (${event.timeLabel})` : ""}
                      {event.planned ? " · planned" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <fieldset className="small" style={{ border: "none", padding: 0, margin: 0 }}>
                <legend className="sr-only">{WRITE.storyTime}</legend>
                {(
                  [
                    ["at", WRITE.storyTimeRelationAt],
                    ["before", WRITE.storyTimeRelationBefore],
                    ["after", WRITE.storyTimeRelationAfter],
                  ] as const
                ).map(([value, label]) => {
                  const inputId = `story-time-relation-${props.recordId}-${value}`;
                  return (
                    <label key={value} htmlFor={inputId} style={{ display: "block" }}>
                      <input
                        id={inputId}
                        type="radio"
                        name={`story-time-relation-${props.recordId}`}
                        value={value}
                        checked={relation === value}
                        onChange={() => setRelation(value)}
                        disabled={pending}
                      />{" "}
                      {label}
                    </label>
                  );
                })}
              </fieldset>
              {(relation === "at" || relation === "after" || ctx?.storyTime.anchor?.relation === "at") ? (
                <p className="small muted" role="note">
                  {WRITE.storyTimeAtBoundaryNote}
                </p>
              ) : null}
              <div className="row wrap" style={{ gap: "0.5rem" }}>
                <Button type="button" size="sm" onClick={saveAnchor} disabled={pending || !eventId}>
                  {props.kind === "scene" && ctx?.storyTime.inherited
                    ? WRITE.storyTimeOverride
                    : WRITE.storyTimeSet}
                </Button>
                {ctx?.storyTime.anchor ? (
                  <Button type="button" size="sm" variant="secondary" onClick={clear} disabled={pending}>
                    {WRITE.storyTimeClear}
                  </Button>
                ) : null}
              </div>
              <p className="small muted">{WRITE.storyTimeSaveOk}</p>
            </>
          )}
        </div>
      </details>

      {ctx?.revelations.length ? (
        <div>
          <h4 className="small">{WRITE.storyTimeReveals}</h4>
          <p className="small muted">{WRITE.storyTimeRevealsNote}</p>
          <ul className="small">
            {ctx.revelations.map((rev) => (
              <li key={rev.eventId}>
                <StoryEventNavLinks
                  projectId={props.projectId}
                  eventId={rev.eventId}
                  eventTitle={rev.eventTitle}
                  manuscriptRecordId={props.recordId}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {expanded && ctx ? (
        <div className="stack">
          <div>
            <h4 className="small">{WRITE.storyTimeCharacterState}</h4>
            {ctx.characters.length === 0 ? (
              <p className="small muted">No character dossiers included at this point.</p>
            ) : (
              ctx.characters.map((character) => (
                <details key={character.recordId} className="small">
                  <summary>
                    <Link href={`/projects/${encodeURIComponent(props.projectId)}/records/${encodeURIComponent(character.recordId)}`}>
                      {character.title}
                    </Link>
                    {character.sourceRevision != null ? ` · rev ${character.sourceRevision}` : ""}
                  </summary>
                  <ul>
                    {character.facets.map((facet) => (
                      <li key={facet.changeId}>
                        {facet.facet}: {facet.text}
                      </li>
                    ))}
                  </ul>
                  {character.knowledge.length ? (
                    <>
                      <p>{WRITE.storyTimeKnowledge}</p>
                      <ul>
                        {character.knowledge.map((item) => (
                          <li key={item.id}>
                            [{item.holder}] {item.summary}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </details>
              ))
            )}
          </div>

          {ctx.world.length ? (
            <div>
              <h4 className="small">{WRITE.storyTimeWorld}</h4>
              {ctx.world.map((row) => (
                <details key={row.recordId} className="small">
                  <summary>
                    <Link href={`/projects/${encodeURIComponent(props.projectId)}/records/${encodeURIComponent(row.recordId)}`}>
                      {row.title}
                    </Link>
                    {row.sourceRevision != null ? ` · rev ${row.sourceRevision}` : ""}
                  </summary>
                  <pre className="small" style={{ whiteSpace: "pre-wrap" }}>
                    {row.text}
                  </pre>
                </details>
              ))}
            </div>
          ) : null}

          <div>
            <h4 className="small">{WRITE.storyTimeRetrieval}</h4>
            <p className="small muted">{ctx.retrieval.note}</p>
            <ul className="small">
              {ctx.retrieval.included.map((row) => (
                <li key={row.recordId}>
                  {row.title} — {row.reason}
                </li>
              ))}
            </ul>
            {ctx.retrieval.excludedByCap.length ? (
              <>
                <h4 className="small">{WRITE.storyTimeExcluded}</h4>
                <ul className="small">
                  {ctx.retrieval.excludedByCap.map((row) => (
                    <li key={row.recordId}>
                      {row.title}{" "}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setExplicitIds((prev) => (prev.includes(row.recordId) ? prev : [...prev, row.recordId]))
                        }
                      >
                        Include
                      </Button>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>

          {ctx.staleOrExcluded.length ? (
            <div>
              <h4 className="small">{WRITE.storyTimeStale}</h4>
              <ul className="small">
                {ctx.staleOrExcluded.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
