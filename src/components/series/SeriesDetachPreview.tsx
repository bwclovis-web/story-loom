import { Banner } from "@/components/ui/Banner";
import { Button, ButtonLink } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { EmptyState } from "@/components/ui/EmptyState";
import { HelpHint } from "@/components/HelpHint";
import { SeriesDetachResolveForm } from "@/components/series/SeriesDetachResolveForm";
import { SeriesDetachResultFocus } from "@/components/series/SeriesDetachResultFocus";
import { SeriesDetachUnshareForm } from "@/components/series/SeriesDetachUnshareForm";
import type { DedicatedUnsharePreview } from "@/domain/dedicatedUnshare";
import { seriesOrderPath } from "@/domain/seriesOrder";
import {
  groupSeriesDetachBlockingDecisions,
  isSeriesDetachBoardCardKind,
  type SeriesDetachClass,
  type SeriesDetachItem,
  type SeriesDetachPreview as SeriesDetachPreviewModel,
} from "@/domain/seriesDetachPreview";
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
  resolveAction,
  unshareAction,
  unsharePreview = null,
  result = null,
}: {
  preview: SeriesDetachPreviewModel;
  action?: (formData: FormData) => Promise<void>;
  resolveAction?: (formData: FormData) => Promise<void>;
  unshareAction?: (formData: FormData) => Promise<void>;
  unsharePreview?: DedicatedUnsharePreview | null;
  result?: string | null;
}) {
  const blocking = preview.items.some((item) => item.class === "blocking");
  return (
    <div className="series-detach">
      <SeriesDetachResultFocus result={result} />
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
            ) : section.className === "blocking" ? (
              <ul>
                {groupSeriesDetachBlockingDecisions(preview.items).map((decision) => (
                  <li key={decision.key}>
                    <BlockingDecision item={decision.primary} items={decision.items} />
                  </li>
                ))}
              </ul>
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
      {blocking && resolveAction ? (
        <SeriesDetachResolveForm
          items={preview.items}
          workspaceId={preview.workspaceId}
          seriesId={preview.seriesId}
          projectId={preview.leavingProjectId}
          previewToken={preview.previewToken}
          action={resolveAction}
        />
      ) : null}
      {unsharePreview && unshareAction ? (
        <SeriesDetachUnshareForm
          preview={unsharePreview}
          workspaceId={preview.workspaceId}
          seriesId={preview.seriesId}
          projectId={preview.leavingProjectId}
          action={unshareAction}
        />
      ) : null}
      <section aria-labelledby="series-detach-transfer">
        <h2 id="series-detach-transfer">{SERIES_DETACH.transferHeading}</h2>
        <p>{SERIES_DETACH.transferUnavailable}</p>
      </section>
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
          <div className="stack">
            <Checkbox name="confirm" value="yes" required label={SERIES_DETACH.confirmLabel} />
            <div className="row">
              <Button type="submit">{SERIES_DETACH.confirmApply}</Button>
            </div>
          </div>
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
  if (result === "removed") {
    return (
      <Banner tone="ok" id="series-detach-result" tabIndex={-1}>
        {SERIES_DETACH.resultRemoved}
      </Banner>
    );
  }
  if (result === "unshared") {
    return (
      <Banner tone="ok" id="series-detach-result" tabIndex={-1}>
        {SERIES_DETACH.unshareSuccess}
      </Banner>
    );
  }
  const message =
    result === "confirm" || result === "APPROVAL_MISSING"
      ? SERIES_DETACH.resultConfirm
      : result === "unshare-confirm"
        ? SERIES_DETACH.unshareConfirm
        : result === "unshare-rejected" || result.startsWith("unshare-")
          ? SERIES_DETACH.unshareRefused
          : result === "resolve-confirm"
            ? SERIES_DETACH.resultResolveConfirm
        : result === "STALE_PREVIEW"
          ? SERIES_DETACH.resultStale
          : result === "DELETE_BLOCKED"
            ? SERIES_DETACH.resultBlocked
            : result === "MAP_IMAGE"
              ? SERIES_DETACH.resultMapImage
              : result === "resolve-rejected"
                ? SERIES_DETACH.resultResolveRejected
                : SERIES_DETACH.resultRejected;
  return (
    <Banner tone="warn" id="series-detach-result" tabIndex={-1}>
      {message}
    </Banner>
  );
}

function BlockingDecision({ item, items }: { item: SeriesDetachItem; items: SeriesDetachItem[] }) {
  const groupedCard = items.length > 1 && items.every((row) => isSeriesDetachBoardCardKind(row.kind));
  const citedTitles = [...new Set(items.map((row) => row.recordTitle).filter(Boolean))].join(" / ");
  const citedTrashed = items.some((row) => row.trashed);
  return (
    <>
      <p>{SERIES_DETACH.itemTitle(citedTitles || item.recordTitle, groupedCard ? "board_card" : item.kind)}</p>
      <p>
        {SERIES_DETACH.itemFacts({
          viewingTitle: item.viewingTitle,
          containerTitle: item.containerTitle ?? null,
          kind: groupedCard ? "board_card" : item.kind,
          recordTitle: citedTitles || item.recordTitle,
        })}
      </p>
      <p>{SERIES_DETACH.dependentPresent(item.kind)}</p>
      <p>{SERIES_DETACH.citedTrashStatus(citedTrashed)}</p>
      {groupedCard ? <p>{SERIES_DETACH.groupedCardNote}</p> : null}
      <details>
        <summary>{SERIES_DETACH.technicalSummary}</summary>
        {items.map((row) => (
          <p key={row.id} className="muted">
            {SERIES_DETACH.technicalIds({
              itemId: row.id,
              dependentId: row.dependentId,
              recordId: row.recordId,
              kind: row.kind,
            })}
          </p>
        ))}
        <p className="muted">
          {SERIES_DETACH.itemMeta({
            homeTitle: item.homeTitle,
            viewingTitle: item.viewingTitle,
            storedScope: item.storedScope,
            currentAvailable: item.currentAvailable,
            hypotheticalAvailable: item.hypotheticalAvailable,
            direction: item.direction,
            trashed: citedTrashed,
          })}
        </p>
        {items.map((row) => (
          <p key={`${row.id}:explanation`}>{row.explanation}</p>
        ))}
      </details>
    </>
  );
}

function DetachItem({ item }: { item: SeriesDetachItem }) {
  return (
    <>
      <p>{SERIES_DETACH.itemTitle(item.recordTitle, item.kind)}</p>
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
