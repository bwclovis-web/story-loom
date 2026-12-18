import { Banner } from "@/components/ui/Banner";
import { Button, ButtonLink } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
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

export function SeriesDetachPreview({
  preview,
  action,
  result = null,
}: {
  preview: SeriesDetachPreviewModel;
  action?: (formData: FormData) => Promise<void>;
  result?: string | null;
}) {
  const blocking = preview.items.some((item) => item.class === "blocking");
  return (
    <div className="series-detach">
      <ResultBanner result={result} />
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
      {blocking ? <Banner tone="warn">{SERIES_DETACH.blocked}</Banner> : null}
      {!blocking && action ? (
        <form action={action}>
          <input type="hidden" name="workspaceId" value={preview.workspaceId} />
          <input type="hidden" name="seriesId" value={preview.seriesId} />
          <input type="hidden" name="projectId" value={preview.leavingProjectId} />
          <input type="hidden" name="previewToken" value={preview.previewToken} />
          <p>{SERIES_DETACH.confirmLead}</p>
          <Checkbox name="confirm" value="yes" required label={SERIES_DETACH.confirmLabel} />
          <Button type="submit">{SERIES_DETACH.confirmApply}</Button>
        </form>
      ) : null}
      <p className="row">
        <ButtonLink href={seriesOrderPath(preview.workspaceId, preview.seriesId)} variant="secondary">
          {SERIES_DETACH.back}
        </ButtonLink>
      </p>
    </div>
  );
}

function ResultBanner({ result }: { result: string | null }) {
  if (!result) return null;
  if (result === "confirm" || result === "APPROVAL_MISSING") return <Banner tone="warn">{SERIES_DETACH.resultConfirm}</Banner>;
  if (result === "STALE_PREVIEW") return <Banner tone="warn">{SERIES_DETACH.resultStale}</Banner>;
  if (result === "DELETE_BLOCKED") return <Banner tone="warn">{SERIES_DETACH.resultBlocked}</Banner>;
  return <Banner tone="warn">{SERIES_DETACH.resultRejected}</Banner>;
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
