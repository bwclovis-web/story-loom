import { Banner } from "@/components/ui/Banner";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { HelpHint } from "@/components/HelpHint";
import { seriesOrderPath } from "@/domain/seriesOrder";
import type { SeriesDetachClass, SeriesDetachItem, SeriesDetachPreview as SeriesDetachPreviewModel } from "@/domain/seriesDetachPreview";
import { SERIES_DETACH } from "@/ui/labels";

const SECTIONS: Array<{ className: SeriesDetachClass; headingId: string; heading: string; empty: string }> = [
  { className: "blocking", headingId: "series-detach-blocking", heading: SERIES_DETACH.blockingHeading, empty: SERIES_DETACH.blockingNone },
  {
    className: "author_decision",
    headingId: "series-detach-decision",
    heading: SERIES_DETACH.decisionHeading,
    empty: SERIES_DETACH.decisionNone,
  },
  {
    className: "remaining_valid",
    headingId: "series-detach-valid",
    heading: SERIES_DETACH.validHeading,
    empty: SERIES_DETACH.validNone,
  },
  {
    className: "informational",
    headingId: "series-detach-info",
    heading: SERIES_DETACH.infoHeading,
    empty: SERIES_DETACH.infoNone,
  },
];

export function SeriesDetachPreview({ preview }: { preview: SeriesDetachPreviewModel }) {
  return (
    <div className="series-detach">
      <HelpHint anchor="series-detach" topic="leaving a series">
        {SERIES_DETACH.lead}
      </HelpHint>
      <Banner tone="info">{SERIES_DETACH.writesNothing}</Banner>
      <p>{SERIES_DETACH.bookLine(preview.leavingTitle, preview.seriesName, preview.seriesPosition)}</p>
      <p>{SERIES_DETACH.scopeLine}</p>
      <section aria-labelledby="series-detach-availability">
        <h2 id="series-detach-availability">{SERIES_DETACH.availabilityHeading}</h2>
        {preview.availability.length === 0 ? (
          <EmptyState>{SERIES_DETACH.availabilityNone}</EmptyState>
        ) : (
          <ul>
            {preview.availability.map((row) => (
              <li key={`${row.recordId}:${row.viewingProjectId}`}>
                {SERIES_DETACH.availabilityItem(
                  row.recordTitle,
                  row.viewingTitle,
                  row.currentAvailable,
                  row.hypotheticalAvailable,
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      {SECTIONS.map((section) => {
        const rows = preview.items.filter((item) => item.class === section.className);
        return (
          <section key={section.className} aria-labelledby={section.headingId}>
            <h2 id={section.headingId}>{section.heading}</h2>
            {rows.length === 0 ? (
              <EmptyState>{section.empty}</EmptyState>
            ) : (
              <ul>
                {rows.map((row) => (
                  <li key={row.id}>
                    <DetachItem item={row} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
      <section aria-labelledby="series-detach-choices">
        <h2 id="series-detach-choices">{SERIES_DETACH.choicesHeading}</h2>
        <p>{SERIES_DETACH.choicesLead}</p>
        <ul>
          {preview.futureChoices.map((choice) => (
            <li key={choice.id}>
              <strong>{SERIES_DETACH.choiceLabel(choice.id, choice.available)}</strong>
              {` ${choice.explanation}`}
            </li>
          ))}
        </ul>
      </section>
      <p className="row">
        <ButtonLink href={seriesOrderPath(preview.workspaceId, preview.seriesId)} variant="secondary">
          {SERIES_DETACH.back}
        </ButtonLink>
      </p>
    </div>
  );
}

function DetachItem({ item }: { item: SeriesDetachItem }) {
  return (
    <>
      <p>{SERIES_DETACH.itemTitle(item.recordTitle, item.kind, item.dependentId)}</p>
      <p className="muted">
        {SERIES_DETACH.itemMeta({
          homeTitle: item.homeTitle,
          viewingTitle: item.viewingTitle,
          storedScope: item.storedScope,
          currentAvailable: item.currentAvailable,
          hypotheticalAvailable: item.hypotheticalAvailable,
          direction: item.direction,
          trashed: item.trashed,
        })}
      </p>
      <p>{item.explanation}</p>
    </>
  );
}
