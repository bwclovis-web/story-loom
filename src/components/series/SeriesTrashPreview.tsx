import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { EmptyState } from "@/components/ui/EmptyState";
import { HelpHint } from "@/components/HelpHint";
import type { SeriesTrashPreview as SeriesTrashPreviewModel } from "@/domain/seriesTrash";
import { SERIES_TRASH } from "@/ui/labels";

export function SeriesTrashPreview({
  preview,
  action,
  result = null,
}: {
  preview: SeriesTrashPreviewModel;
  action: (formData: FormData) => Promise<void>;
  result?: string | null;
}) {
  const trash = preview.operation === "trash";
  return (
    <div className="series-lifecycle">
      <ResultBanner result={result} />
      <HelpHint anchor="series-trash" topic="series Trash and restoration">
        Memberships stay. Member books stay. Stored scopes stay.
      </HelpHint>
      <p>{SERIES_TRASH.membersStay}</p>
      <p>{SERIES_TRASH.storedScope}</p>
      <p>{SERIES_TRASH.sharingRule}</p>
      <section aria-labelledby="series-trash-members">
        <h2 id="series-trash-members">{SERIES_TRASH.membersHeading}</h2>
        {preview.members.length === 0 ? (
          <EmptyState>{SERIES_TRASH.membersNone}</EmptyState>
        ) : (
          <ul>
            {preview.members.map((member) => (
              <li key={member.projectId}>
                {SERIES_TRASH.memberItem(member.title, member.trashed, member.seriesPosition)}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="series-trash-availability">
        <h2 id="series-trash-availability">{SERIES_TRASH.availabilityHeading}</h2>
        {preview.availabilityChanges.length === 0 ? (
          <EmptyState>{trash ? SERIES_TRASH.availabilityNoneTrash : SERIES_TRASH.availabilityNoneRestore}</EmptyState>
        ) : (
          <ul>
            {preview.availabilityChanges.map((change) => (
              <li key={`${change.recordId}:${change.viewingProjectId}`}>
                {trash
                  ? SERIES_TRASH.availabilityLost(change.title, change.homeTitle, change.viewingTitle)
                  : SERIES_TRASH.availabilityGained(change.title, change.homeTitle, change.viewingTitle)}
              </li>
            ))}
          </ul>
        )}
      </section>
      <form action={action}>
        <input type="hidden" name="operation" value={preview.operation} />
        <input type="hidden" name="workspaceId" value={preview.workspaceId} />
        <input type="hidden" name="seriesId" value={preview.seriesId} />
        <input type="hidden" name="previewToken" value={preview.previewToken} />
        <Checkbox name="confirm" value="yes" required label={SERIES_TRASH.confirmLabel} />
        <Button type="submit">{trash ? SERIES_TRASH.confirmTrash : SERIES_TRASH.confirmRestore}</Button>
      </form>
    </div>
  );
}

function ResultBanner({ result }: { result: string | null }) {
  if (!result) return null;
  if (result === "STALE_PREVIEW") return <Banner tone="warn">{SERIES_TRASH.resultStale}</Banner>;
  if (result === "confirm" || result === "APPROVAL_MISSING") return <Banner tone="warn">{SERIES_TRASH.resultConfirm}</Banner>;
  if (result === "DUPLICATE_TARGET") return <Banner tone="warn">{SERIES_TRASH.resultDuplicate}</Banner>;
  return <Banner tone="warn">{SERIES_TRASH.resultRejected}</Banner>;
}
