"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { RadioGroup } from "@/components/ui/RadioGroup";
import type { DedicatedUnsharePreview } from "@/domain/dedicatedUnshare";
import { SERIES_DETACH } from "@/ui/labels";

export function SeriesDetachUnshareForm({
  preview,
  workspaceId,
  seriesId,
  projectId,
  action,
}: {
  preview: DedicatedUnsharePreview;
  workspaceId: string;
  seriesId: string;
  projectId: string;
  action: (formData: FormData) => Promise<void>;
}) {
  const records = preview.records;
  const [choices, setChoices] = useState<Record<string, "keep" | "unshare">>(() =>
    Object.fromEntries(records.map((record) => [record.recordId, "keep"])),
  );
  const selected = useMemo(
    () => records.filter((record) => choices[record.recordId] === "unshare"),
    [choices, records],
  );

  if (records.length === 0) return null;

  return (
    <section aria-labelledby="series-detach-unshare" className="series-detach-unshare">
      <h2 id="series-detach-unshare">{SERIES_DETACH.unshareHeading}</h2>
      <p>{SERIES_DETACH.unshareLead}</p>
      <form action={action}>
        <input type="hidden" name="workspaceId" value={workspaceId} />
        <input type="hidden" name="seriesId" value={seriesId} />
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="previewToken" value={preview.previewToken} />
        <ul>
          {records.map((record) => (
            <li key={record.recordId}>
              <p>{record.title}</p>
              <RadioGroup
                legend={`Availability for ${record.title}`}
                name={`unshare:${record.recordId}`}
                value={choices[record.recordId] ?? "keep"}
                onValueChange={(value) =>
                  setChoices((current) => ({
                    ...current,
                    [record.recordId]: value === "unshare" ? "unshare" : "keep",
                  }))
                }
                options={[
                  { value: "keep", label: SERIES_DETACH.unshareKeep },
                  { value: "unshare", label: SERIES_DETACH.unshareApplyChoice },
                ]}
              />
              {record.dependents.length ? (
                <ul>
                  {record.dependents.map((dependent) => (
                    <li key={dependent.id}>{dependent.explanation}</li>
                  ))}
                </ul>
              ) : (
                <p>{SERIES_DETACH.unshareNone}</p>
              )}
            </li>
          ))}
        </ul>
        {selected.some((record) => record.dependents.some((dependent) => dependent.blocking)) ? (
          <p>{SERIES_DETACH.unshareBlocked}</p>
        ) : null}
        <Checkbox name="confirm" value="yes" label={SERIES_DETACH.unshareConfirmLabel} />
        <Button type="submit">{SERIES_DETACH.unshareApply}</Button>
      </form>
    </section>
  );
}
