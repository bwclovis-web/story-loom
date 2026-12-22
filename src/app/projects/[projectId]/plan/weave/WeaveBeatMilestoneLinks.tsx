import { EmptyState } from "@/components/ui/EmptyState";
import { WEAVE } from "@/ui/labels";
import { milestoneAnchor, type BeatInspection } from "@/weave/characterWorldPlanningInspection";

/**
 * Read-only beat-to-milestone links for one Weave grid. Uses stored weaveBeatId values.
 */
export function WeaveBeatMilestoneLinks({
  projectId,
  beats,
}: {
  projectId: string;
  beats: BeatInspection[];
}) {
  const headingId = "weave-beat-milestones";
  const href = `/projects/${encodeURIComponent(projectId)}/plan/character-world`;
  return (
    <section className="panel" aria-labelledby={headingId} style={{ margin: "0 0 1rem" }}>
      <h2 id={headingId}>{WEAVE.characterWorldBeatMilestonesHeading}</h2>
      <p className="small muted">{WEAVE.characterWorldBeatMilestonesNote}</p>
      {beats.length === 0 ? (
        <EmptyState>{WEAVE.characterWorldNoLinkedMilestones}</EmptyState>
      ) : (
        <ul>
          {beats.map((beat) => (
            <li key={beat.id} id={`beat-${beat.id}`}>
              <strong>{beat.title}</strong>
              <ul>
                {beat.milestones.map((milestone) => (
                  <li key={`${milestone.characterId}:${milestone.milestoneId}`}>
                    <a href={`${href}#${milestoneAnchor(milestone.milestoneId)}`}>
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
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
