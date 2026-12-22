import { Banner } from "@/components/ui/Banner";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { HelpPopover } from "@/components/ui/HelpPopover";
import { CHARACTER_DEVELOPMENT, WEAVE, WORLD } from "@/ui/labels";
import {
  milestoneAnchor,
  type CharacterWorldPlanningInspection as Inspection,
} from "@/weave/characterWorldPlanningInspection";

function seriesPlanLabel(key: string): string {
  return CHARACTER_DEVELOPMENT.seriesPlanFields[key as keyof typeof CHARACTER_DEVELOPMENT.seriesPlanFields] ?? key;
}

function bookPlanLabel(key: string): string {
  if (key === "openingNote") return WEAVE.characterWorldOpeningNote;
  if (key === "closingNote") return WEAVE.characterWorldClosingNote;
  return CHARACTER_DEVELOPMENT.bookPlanFields[key as keyof typeof CHARACTER_DEVELOPMENT.bookPlanFields] ?? key;
}

/**
 * Read-only character and world planning. The page title stays in ProjectPageHeader.
 */
export function CharacterWorldPlanningInspection({ inspection }: { inspection: Inspection }) {
  return (
    <section className="panel" aria-label={WEAVE.characterWorldInspectionHeading} style={{ margin: "0 0 1rem" }}>
      <p className="small muted">
        {WEAVE.characterWorldInspectionLead}{" "}
        <HelpPopover label={WEAVE.characterWorldInspectionHelpLabel}>{WEAVE.characterWorldInspectionHelp}</HelpPopover>
      </p>
      <Banner>{WEAVE.characterWorldInspectionBanner}</Banner>

      {inspection.omittedVariantCount > 0 ? (
        <p className="small muted">{WEAVE.characterWorldOmittedVariants(inspection.omittedVariantCount)}</p>
      ) : null}

      <h3>{WEAVE.characterWorldCharactersHeading}</h3>
      <p className="small muted">{WEAVE.characterWorldCharactersNote}</p>
      {inspection.characters.length === 0 ? (
        <EmptyState>{WEAVE.characterWorldNoCharacters}</EmptyState>
      ) : (
        <ul>
          {inspection.characters.map((character) => (
            <li key={character.id} id={`character-${character.id}`}>
              <strong>
                <a href={character.href}>{character.title}</a>
              </strong>
              <div>
                <span className="small">{CHARACTER_DEVELOPMENT.seriesPlan}</span>
                <span className="small"> — {WEAVE.characterWorldIntention}</span>
                <span className="small muted">
                  {" "}
                  {WEAVE.characterWorldStoredApproval(character.seriesPlan.approval)}
                </span>
                {character.seriesPlan.fields.length === 0 ? (
                  <p className="small muted">{WEAVE.characterWorldNoSeriesPlan}</p>
                ) : (
                  <ul>
                    {character.seriesPlan.fields.map((field) => (
                      <li key={field.key}>
                        <span className="small">{seriesPlanLabel(field.key)}</span>
                        <div>{field.text}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <span className="small">{WEAVE.characterWorldArcsHeading}</span>
                {character.arcs.length === 0 ? (
                  <p className="small muted">{CHARACTER_DEVELOPMENT.noArcs}</p>
                ) : (
                  <ul>
                    {character.arcs.map((arc) => (
                      <li key={arc.id}>
                        <strong>{arc.title || WEAVE.characterWorldUntitledArc}</strong>
                        <span className="small"> — {WEAVE.characterWorldIntention}</span>
                        <span className="small muted">
                          {" "}
                          {arc.movement} · {WEAVE.characterWorldStoredApproval(arc.approval)}
                        </span>
                        {arc.description ? <div className="small">{arc.description}</div> : null}
                        {arc.milestones.length === 0 ? (
                          <p className="small muted">{WEAVE.characterWorldNoMilestones}</p>
                        ) : (
                          <ul>
                            {arc.milestones.map((milestone) => (
                              <li key={milestone.id} id={milestoneAnchor(milestone.id)}>
                                <strong>{milestone.title}</strong>
                                {milestone.intention ? (
                                  <span className="small"> — {WEAVE.characterWorldIntention}</span>
                                ) : (
                                  <span className="small muted"> — {milestone.status.replaceAll("_", " ")}</span>
                                )}
                                {milestone.summary ? <div className="small">{milestone.summary}</div> : null}
                                {milestone.beat ? (
                                  milestone.beat.unresolved ? (
                                    <p className="small muted">{WEAVE.characterWorldUnresolvedBeat(milestone.beat.weaveBeatId)}</p>
                                  ) : (
                                    <p className="small">
                                      <a href={milestone.beat.href}>
                                        {WEAVE.characterWorldOpenBeat(milestone.beat.beatTitle, milestone.beat.gridTitle)}
                                      </a>
                                    </p>
                                  )
                                ) : (
                                  <p className="small muted">{WEAVE.characterWorldNoBeatLink}</p>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <span className="small">{CHARACTER_DEVELOPMENT.bookPlan}</span>
                {character.bookStates.length === 0 ? (
                  <p className="small muted">{WEAVE.characterWorldNoBookPlan}</p>
                ) : (
                  <ul>
                    {character.bookStates.map((book) => (
                      <li key={book.projectId}>
                        <span className="small">
                          {book.title ?? book.projectId} — {WEAVE.characterWorldIntention}
                        </span>
                        {book.fields.length === 0 ? (
                          <p className="small muted">{WEAVE.characterWorldNoBookPlanFields}</p>
                        ) : (
                          <ul>
                            {book.fields.map((field) => (
                              <li key={field.key}>
                                <span className="small">{bookPlanLabel(field.key)}</span>
                                <div>{field.text}</div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <span className="small">{WEAVE.characterWorldPlannedStateHeading}</span>
                {character.plannedState.length === 0 ? (
                  <p className="small muted">{WEAVE.characterWorldNoPlannedState}</p>
                ) : (
                  <ul>
                    {character.plannedState.map((change) => (
                      <li key={change.id}>
                        <span>
                          {change.facet}
                          {change.text ? `: ${change.text}` : ""}
                        </span>
                        <span className="small"> — {WEAVE.characterWorldIntention}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {character.realizedState.length > 0 ? (
                <div>
                  <span className="small">{WEAVE.characterWorldRealizedStateHeading}</span>
                  <p className="small muted">{WEAVE.characterWorldRealizedStateNote}</p>
                  <ul>
                    {character.realizedState.map((change) => (
                      <li key={change.id}>
                        {change.facet}
                        {change.text ? `: ${change.text}` : ""}
                        <span className="small muted">
                          {" "}
                          {WEAVE.characterWorldStoredApproval(change.approval)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {character.otherUnplannedState.length > 0 ? (
                <div>
                  <span className="small">{WEAVE.characterWorldOtherUnplannedStateHeading}</span>
                  <p className="small muted">{WEAVE.characterWorldOtherUnplannedStateNote}</p>
                  <ul>
                    {character.otherUnplannedState.map((change) => (
                      <li key={change.id}>
                        {change.facet}
                        {change.text ? `: ${change.text}` : ""}
                        <span className="small muted">
                          {" "}
                          {WEAVE.characterWorldStoredApproval(change.approval)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <p>
                <ButtonLink href={character.href} variant="secondary" size="sm">
                  {CHARACTER_DEVELOPMENT.openDossier}
                </ButtonLink>
              </p>
            </li>
          ))}
        </ul>
      )}

      <h3>{WEAVE.characterWorldBeatsHeading}</h3>
      <p className="small muted">{WEAVE.characterWorldBeatsNote}</p>
      {inspection.beats.filter((beat) => beat.projectId === inspection.projectId).length === 0 ? (
        <EmptyState>{WEAVE.characterWorldNoBeats}</EmptyState>
      ) : (
        <ul>
          {inspection.beats
            .filter((beat) => beat.projectId === inspection.projectId)
            .map((beat) => (
              <li key={beat.id} id={`beat-${beat.id}`}>
                <strong>
                  <a href={beat.href}>{beat.title}</a>
                </strong>
                <span className="small muted"> — {beat.gridTitle}</span>
                {beat.milestones.length === 0 ? (
                  <p className="small muted">{WEAVE.characterWorldNoLinkedMilestones}</p>
                ) : (
                  <ul>
                    {beat.milestones.map((milestone) => (
                      <li key={`${milestone.characterId}:${milestone.milestoneId}`}>
                        <a href={`#${milestoneAnchor(milestone.milestoneId)}`}>
                          {milestone.characterTitle}: {milestone.milestoneTitle}
                        </a>
                        {milestone.intention ? (
                          <span className="small"> — {WEAVE.characterWorldIntention}</span>
                        ) : (
                          <span className="small muted"> — {milestone.status.replaceAll("_", " ")}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
        </ul>
      )}

      <h3>{WEAVE.characterWorldWorldHeading}</h3>
      <p className="small muted">{WEAVE.characterWorldWorldNote}</p>
      {inspection.worldRecords.length === 0 ? (
        <EmptyState>{WEAVE.characterWorldNoWorld}</EmptyState>
      ) : (
        <ul>
          {inspection.worldRecords.map((record) => (
            <li key={record.id}>
              <strong>
                <a href={record.href}>{record.title}</a>
              </strong>
              <span className="small muted"> {record.typeLabel}</span>
              {record.plannedHistory.length === 0 ? (
                <p className="small muted">{WEAVE.characterWorldNoPlannedHistory}</p>
              ) : (
                <ul>
                  {record.plannedHistory.map((change) => (
                    <li key={change.id}>
                      <span>{change.fieldPath}</span>
                      {change.valueText ? <span>: {change.valueText}</span> : null}
                      <span className="small"> — {WEAVE.characterWorldPlannedUntilRealized}</span>
                      {change.note ? <div className="small muted">{change.note}</div> : null}
                    </li>
                  ))}
                </ul>
              )}
              {record.realizedHistory.length > 0 ? (
                <ul>
                  {record.realizedHistory.map((change) => (
                    <li key={change.id}>
                      <span>{change.fieldPath}</span>
                      {change.valueText ? <span>: {change.valueText}</span> : null}
                      <span className="small muted"> — {WEAVE.characterWorldRealizedHistory}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <h3>{WEAVE.planInspectionPlannedHeading}</h3>
      <p className="small muted">{WEAVE.characterWorldPlannedEventsNote}</p>
      {inspection.plannedEvents.length === 0 ? (
        <EmptyState>{WEAVE.planInspectionNoPlanned}</EmptyState>
      ) : (
        <ul>
          {inspection.plannedEvents.map((event) => (
            <li key={event.id}>
              <strong>{event.title}</strong>
              <span className="small"> {WORLD.plannedEvent}</span>
              <span className="small"> — {WEAVE.characterWorldIntention}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
