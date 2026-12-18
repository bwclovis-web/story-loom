import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { EmptyState } from "@/components/ui/EmptyState";
import { HelpHint } from "@/components/HelpHint";
import type { SeriesLifecyclePreview as SeriesLifecyclePreviewModel } from "@/domain/seriesLifecycle";
import { SERIES_LIFECYCLE } from "@/ui/labels";

export function SeriesLifecyclePreview({
  preview,
  action,
  result = null,
}: {
  preview: SeriesLifecyclePreviewModel;
  action: (formData: FormData) => Promise<void>;
  result?: string | null;
}) {
  return (
    <div className="series-lifecycle">
      <ResultBanner result={result} />
      <HelpHint anchor="series-lifecycle" topic="series create, rename, join, and convert">
        Membership is confirmed explicitly. A stored series name does not join a book.
      </HelpHint>
      <p>{SERIES_LIFECYCLE.labelsUnchanged}</p>
      <p>{SERIES_LIFECYCLE.storedScope}</p>
      {preview.operation === "join" || preview.operation === "convert" ? <p>{SERIES_LIFECYCLE.positionUnset}</p> : null}
      {preview.operation === "join" || preview.operation === "convert" ? (
        <section aria-labelledby="series-lifecycle-availability">
          <h2 id="series-lifecycle-availability">{SERIES_LIFECYCLE.availabilityHeading}</h2>
          {preview.newlyAvailable.length === 0 ? (
            <EmptyState>{SERIES_LIFECYCLE.availabilityNone}</EmptyState>
          ) : (
            <ul>
              {preview.newlyAvailable.map((change) => (
                <li key={`${change.recordId}:${change.viewingProjectId}`}>
                  {SERIES_LIFECYCLE.availabilityItem(change.title, change.homeTitle, change.viewingTitle)}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
      <form action={action}>
        <input type="hidden" name="operation" value={preview.operation} />
        <input type="hidden" name="workspaceId" value={preview.workspaceId} />
        <input type="hidden" name="seriesId" value={preview.seriesId ?? ""} />
        <input type="hidden" name="projectId" value={preview.projectId ?? ""} />
        <input type="hidden" name="name" value={preview.proposedName ?? ""} />
        <input type="hidden" name="previewToken" value={preview.previewToken} />
        <Checkbox name="confirm" value="yes" required label={SERIES_LIFECYCLE.confirmLabel} />
        <Button type="submit">{SERIES_LIFECYCLE.confirmApply}</Button>
      </form>
    </div>
  );
}

export function SeriesLifecycleNameForm({
  actionPath,
  defaultName = "",
  extraFields = {},
}: {
  actionPath: string;
  defaultName?: string;
  extraFields?: Record<string, string>;
}) {
  return (
    <form action={actionPath} method="get">
      {Object.entries(extraFields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <label>
        {SERIES_LIFECYCLE.nameLabel}
        <input name="name" defaultValue={defaultName} required maxLength={200} />
      </label>
      <Button type="submit">{SERIES_LIFECYCLE.preview}</Button>
    </form>
  );
}

function ResultBanner({ result }: { result: string | null }) {
  if (!result) return null;
  if (result === "applied") return <Banner tone="ok">{SERIES_LIFECYCLE.resultApplied}</Banner>;
  if (result === "STALE_PREVIEW") return <Banner tone="warn">{SERIES_LIFECYCLE.resultStale}</Banner>;
  if (result === "confirm" || result === "APPROVAL_MISSING") return <Banner tone="warn">{SERIES_LIFECYCLE.resultConfirm}</Banner>;
  if (result === "DUPLICATE_TARGET") return <Banner tone="warn">{SERIES_LIFECYCLE.resultDuplicate}</Banner>;
  return <Banner tone="warn">{SERIES_LIFECYCLE.resultRejected}</Banner>;
}
