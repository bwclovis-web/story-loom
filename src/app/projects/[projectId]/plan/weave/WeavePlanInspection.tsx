import { WEAVE, WORLD } from "@/ui/labels";
import type { PlanProgressInspection } from "@/weave/planProgressInspection";

function recordHref(projectId: string, recordId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/records/${encodeURIComponent(recordId)}`;
}

function draftLine(inspection: PlanProgressInspection): string {
  if (inspection.selectedDraft.kind === "selected" && inspection.selectedDraft.label) {
    return WEAVE.planInspectionSelectedDraft(inspection.selectedDraft.label);
  }
  if (inspection.selectedDraft.kind === "legacy") return WEAVE.planInspectionLegacyDraft;
  return WEAVE.planInspectionNoDraft;
}

/**
 * Read-only original plan, manuscript links, and selected-draft evidence.
 * The page title stays in ProjectPageHeader.
 */
export function WeavePlanInspection({ inspection }: { inspection: PlanProgressInspection }) {
  const headingId = "weave-plan-inspection";
  const { progress } = inspection;
  return (
    <section className="panel" aria-labelledby={headingId} style={{ margin: "0 0 1rem" }}>
      <h2 id={headingId}>{WEAVE.planInspectionHeading}</h2>
      <p className="small muted">{WEAVE.planInspectionLead}</p>
      <p className="small muted">{WEAVE.planInspectionOrders}</p>
      <p>{draftLine(inspection)}</p>

      <h3>{WEAVE.planInspectionProgress}</h3>
      <p className="small muted">{WEAVE.planInspectionProgressNote}</p>
      <ul>
        <li>{WEAVE.planInspectionMappedBeats(progress.mappedBeatCount)}</li>
        <li>{WEAVE.planInspectionLiveLinks(progress.liveManuscriptLinkCount)}</li>
        <li>{WEAVE.planInspectionUnmappedBeats(progress.unmappedBeatCount)}</li>
        <li>{WEAVE.planInspectionOpenSetup(progress.openSetupPayoffCount)}</li>
        <li>{WEAVE.planInspectionPlannedEvents(progress.plannedEventCount)}</li>
      </ul>

      <h3>{WEAVE.planInspectionOriginal}</h3>
      <p className="small muted">{WEAVE.planInspectionOriginalOrder}</p>
      {inspection.originalBeats.length === 0 ? (
        <p className="muted">{WEAVE.planInspectionNoOriginal}</p>
      ) : (
        <ol>
          {inspection.originalBeats.map((beat) => (
            <li key={beat.id}>
              <strong>{beat.title}</strong>
              <span className="small muted"> — {beat.gridTitle}</span>
              {beat.mapped ? null : <span className="small"> — {WEAVE.planInspectionUnmapped}</span>}
              <div>
                <span className="small">{WEAVE.planInspectionLinks}</span>
                {beat.links.length === 0 ? (
                  <p className="small muted">{WEAVE.planInspectionNoLinks}</p>
                ) : (
                  <ul>
                    {beat.links.map((link) => (
                      <li key={link.recordId}>
                        {link.unavailable || !link.title ? (
                          <span>{link.title || WEAVE.planInspectionUnavailable}</span>
                        ) : (
                          <a href={recordHref(inspection.projectId, link.recordId)}>{link.title}</a>
                        )}
                        {link.typeLabel ? <span className="small muted"> {link.typeLabel}</span> : null}
                        {link.unavailable ? <span className="small"> {WEAVE.planInspectionUnavailable}</span> : null}
                        <span className="small muted">
                          {" "}
                          {inspection.selectedDraft.kind === "missing"
                            ? WEAVE.planInspectionNoDraft
                            : link.onSelectedDraft
                              ? WEAVE.planInspectionOnSelectedDraft
                              : WEAVE.planInspectionOtherDraftLink}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <span className="small">{WEAVE.planInspectionEvidence}</span>
                {beat.evidence.length === 0 ? (
                  <p className="small muted">{WEAVE.planInspectionNoEvidence}</p>
                ) : (
                  <ul>
                    {beat.evidence.map((item) => (
                      <li key={item.id}>
                        <span>{item.sourceTitle || WEAVE.planInspectionUnavailable}</span>
                        <span className="small muted">
                          {" "}
                          {WEAVE.planInspectionEvidenceRevision(item.revisionNumber)} · {item.evidenceKindLabel}
                        </span>
                        {item.unavailable ? <span className="small"> {WEAVE.planInspectionUnavailable}</span> : null}
                        {item.needsRecheck ? <span className="small"> {WEAVE.planInspectionNeedsRecheck}</span> : null}
                        <span className="small">
                          {" "}
                          {WEAVE.planInspectionEvidenceEvent}: {item.eventTitle}
                          {item.eventPlanned ? ` (${WORLD.plannedEvent})` : ""}
                        </span>
                        <span className="small muted"> {WEAVE.planInspectionEventSeparate}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}

      {inspection.unlinkedEvidence.length > 0 ? (
        <>
          <h3>{WEAVE.planInspectionUnlinkedEvidence}</h3>
          <ul>
            {inspection.unlinkedEvidence.map((item) => (
              <li key={item.id}>
                <span>{item.sourceTitle || WEAVE.planInspectionUnavailable}</span>
                <span className="small muted">
                  {" "}
                  {WEAVE.planInspectionEvidenceRevision(item.revisionNumber)} · {item.evidenceKindLabel}
                </span>
                <span className="small">
                  {" "}
                  {WEAVE.planInspectionEvidenceEvent}: {item.eventTitle}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {inspection.otherDraftEvidenceCount > 0 ? (
        <p className="small muted">{WEAVE.planInspectionOtherDraftEvidence(inspection.otherDraftEvidenceCount)}</p>
      ) : null}
      {inspection.heldEvidenceCount > 0 ? (
        <p className="small muted">{WEAVE.planInspectionHeldEvidence(inspection.heldEvidenceCount)}</p>
      ) : null}

      <h3>{WEAVE.planInspectionOpenSetupHeading}</h3>
      <p className="small muted">{WEAVE.planInspectionOpenSetupNote}</p>
      {inspection.openSetupPayoffs.length === 0 ? (
        <p className="muted">{WEAVE.planInspectionNoOpenSetup}</p>
      ) : (
        <ul>
          {inspection.openSetupPayoffs.map((link) => (
            <li key={link.id}>
              {WEAVE.planInspectionSetupToPayoff(link.fromTitle, link.toTitle)}
              {link.crossBook ? (
                <span className="small muted"> {WEAVE.planInspectionCrossBook(link.fromProjectTitle, link.toProjectTitle)}</span>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <h3>{WEAVE.planInspectionPlannedHeading}</h3>
      <p className="small muted">{WEAVE.planInspectionPlannedNote}</p>
      {inspection.plannedEvents.length === 0 ? (
        <p className="muted">{WEAVE.planInspectionNoPlanned}</p>
      ) : (
        <ul>
          {inspection.plannedEvents.map((event) => (
            <li key={event.id}>
              <strong>{event.title}</strong>
              <span className="small"> {WORLD.plannedEvent}</span>
              <div className="small muted">
                {WEAVE.planInspectionDraftScope}: {event.draftScopeLabel}
              </div>
              <div className="small muted">
                {event.timeLabel
                  ? `${WEAVE.planInspectionAuthorTime}: ${event.timeLabel}`
                  : WEAVE.planInspectionTimeNotRecorded}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
