"use client";

import { useRef, useState } from "react";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import {
  landingPathForSeriesBook,
  upgradePathForSeriesBook,
  type SeriesBookCreatePreview,
} from "@/domain/seriesBookCreate";
import { SERIES_BOOK_CREATE, UPGRADE } from "@/ui/labels";

export function SeriesBookCreateReview({
  preview,
  action,
  result = null,
  createdProjectId = null,
}: {
  preview: SeriesBookCreatePreview;
  action: (formData: FormData) => Promise<void>;
  result?: string | null;
  createdProjectId?: string | null;
}) {
  const submittingRef = useRef(false);
  const [pending, setPending] = useState(false);

  return (
    <div className="series-book-create-review">
      <ResultBanner result={result} createdProjectId={createdProjectId} start={preview.start} />
      <h2>{SERIES_BOOK_CREATE.reviewHeading}</h2>
      <p>
        {SERIES_BOOK_CREATE.seriesLabel}: {preview.seriesName}
      </p>
      <p>
        {SERIES_BOOK_CREATE.titleLabel}: {preview.title}
      </p>
      <p>
        {SERIES_BOOK_CREATE.designationLabel}: {preview.bookName ?? "None"}
      </p>
      <p>
        {SERIES_BOOK_CREATE.startLegend}: {startLabel(preview.start)}
      </p>
      {preview.templateId ? (
        <p>
          {SERIES_BOOK_CREATE.templateLegend}: {templateLabel(preview.templateId)}
        </p>
      ) : null}
      <p>{SERIES_BOOK_CREATE.membership(preview.seriesName)}</p>
      <p>{SERIES_BOOK_CREATE.positionUnset}</p>
      <section aria-labelledby="series-book-create-availability">
        <h3 id="series-book-create-availability">{SERIES_BOOK_CREATE.availabilityHeading}</h3>
        {preview.newlyAvailable.length === 0 ? (
          <EmptyState>{SERIES_BOOK_CREATE.availabilityNone}</EmptyState>
        ) : (
          <ul>
            {preview.newlyAvailable.map((change) => (
              <li key={`${change.recordId}:${change.viewingProjectId}`}>
                {SERIES_BOOK_CREATE.availabilityItem(change.title, change.homeTitle)}
              </li>
            ))}
          </ul>
        )}
      </section>
      <form
        action={async (formData) => {
          if (submittingRef.current) return;
          submittingRef.current = true;
          setPending(true);
          try {
            await action(formData);
          } catch (error) {
            submittingRef.current = false;
            setPending(false);
            throw error;
          }
        }}
        aria-busy={pending}
      >
        <input type="hidden" name="workspaceId" value={preview.workspaceId} />
        <input type="hidden" name="seriesId" value={preview.seriesId} />
        <input type="hidden" name="title" value={preview.title} />
        <input type="hidden" name="bookName" value={preview.bookName ?? ""} />
        <input type="hidden" name="start" value={preview.start} />
        <input type="hidden" name="template" value={preview.templateId ?? ""} />
        <input type="hidden" name="requestId" value={preview.requestId} />
        <input type="hidden" name="previewToken" value={preview.previewToken} />
        <Checkbox name="confirm" value="yes" required label={SERIES_BOOK_CREATE.confirmLabel} />
        <p className="row">
          <Button type="submit" disabled={pending}>
            {result === "DESIGNATION_PENDING" ? SERIES_BOOK_CREATE.retryDesignation : SERIES_BOOK_CREATE.confirmApply}
          </Button>
        </p>
      </form>
    </div>
  );
}

function startLabel(start: SeriesBookCreatePreview["start"]): string {
  if (start === "world") return SERIES_BOOK_CREATE.startWorld;
  if (start === "plan") return SERIES_BOOK_CREATE.startPlan;
  return SERIES_BOOK_CREATE.startManuscript;
}

function templateLabel(templateId: NonNullable<SeriesBookCreatePreview["templateId"]>): string {
  if (templateId === "fantasy") return SERIES_BOOK_CREATE.templateFantasy;
  if (templateId === "science_fiction") return SERIES_BOOK_CREATE.templateScienceFiction;
  if (templateId === "mystery") return SERIES_BOOK_CREATE.templateMystery;
  if (templateId === "romance") return SERIES_BOOK_CREATE.templateRomance;
  if (templateId === "screenplay") return SERIES_BOOK_CREATE.templateScreenplay;
  return SERIES_BOOK_CREATE.templateNovel;
}

function ResultBanner({
  result,
  createdProjectId,
  start,
}: {
  result: string | null;
  createdProjectId: string | null;
  start: SeriesBookCreatePreview["start"];
}) {
  if (!result) return null;
  if (result === "DESIGNATION_PENDING") {
    return (
      <Banner tone="warn">
        <p>{SERIES_BOOK_CREATE.resultDesignationPending}</p>
        {createdProjectId ? (
          <p className="row">
            <ButtonLink href={landingPathForSeriesBook(createdProjectId, start)}>
              {SERIES_BOOK_CREATE.openCreatedBook}
            </ButtonLink>
            <ButtonLink href={upgradePathForSeriesBook(createdProjectId)} variant="secondary">
              {UPGRADE.heading}
            </ButtonLink>
          </p>
        ) : null}
      </Banner>
    );
  }
  if (result === "STALE_PREVIEW") return <Banner tone="warn">{SERIES_BOOK_CREATE.resultStale}</Banner>;
  if (result === "confirm" || result === "APPROVAL_MISSING") {
    return <Banner tone="warn">{SERIES_BOOK_CREATE.resultConfirm}</Banner>;
  }
  if (result === "SERIES_SCHEMA_REQUIRED") return <Banner tone="warn">{SERIES_BOOK_CREATE.resultReaderOff}</Banner>;
  if (result === "IN_TRASH") return <Banner tone="warn">{SERIES_BOOK_CREATE.trash}</Banner>;
  if (result === "BACKUP_INTEGRITY") return <Banner tone="warn">{SERIES_BOOK_CREATE.resultBackup}</Banner>;
  return <Banner tone="warn">{SERIES_BOOK_CREATE.resultRejected}</Banner>;
}
