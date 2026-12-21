"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { RadioGroup } from "@/components/ui/RadioGroup";
import type { ReferenceRemapPreview } from "@/domain/referenceRemap";
import { REFERENCE_COPY } from "@/ui/labels";

export function ReferenceRemapForm({
  preview,
  action,
}: {
  preview: ReferenceRemapPreview;
  action: (formData: FormData) => Promise<void>;
}) {
  const [choices, setChoices] = useState<Record<string, "keep" | "remap">>(() =>
    Object.fromEntries(preview.dependents.map((dependent) => [dependent.id, "keep"])),
  );
  const selected = useMemo(
    () => preview.dependents.filter((dependent) => choices[dependent.id] === "remap"),
    [choices, preview.dependents],
  );

  return (
    <section aria-labelledby="reference-remap">
      <h2 id="reference-remap">{REFERENCE_COPY.remapReviewHeading}</h2>
      <p>{REFERENCE_COPY.remapReviewLead(preview.sourceTitle, preview.copyTitle)}</p>
      <form action={action}>
        <input type="hidden" name="sourceRecordId" value={preview.sourceRecordId} />
        <input type="hidden" name="copyRecordId" value={preview.copyRecordId} />
        <input type="hidden" name="previewToken" value={preview.previewToken} />
        <ul>
          {preview.dependents.map((dependent) => (
            <li key={dependent.id}>
              <p>{dependent.explanation}</p>
              {dependent.supported ? (
                <RadioGroup
                  legend={`Citation ${dependent.kind}`}
                  name={`remap:${dependent.id}`}
                  value={choices[dependent.id] ?? "keep"}
                  onValueChange={(value) =>
                    setChoices((current) => ({
                      ...current,
                      [dependent.id]: value === "remap" ? "remap" : "keep",
                    }))
                  }
                  options={[
                    { value: "keep", label: REFERENCE_COPY.remapKeep },
                    { value: "remap", label: REFERENCE_COPY.remapApplyChoice, disabled: !dependent.available },
                  ]}
                />
              ) : (
                <p>{REFERENCE_COPY.remapDeferred}</p>
              )}
            </li>
          ))}
        </ul>
        {selected.some((dependent) => dependent.blocking) ? (
          <p>{REFERENCE_COPY.remapBlocked}</p>
        ) : null}
        <Checkbox name="confirm" value="yes" label={REFERENCE_COPY.remapConfirmLabel} />
        <Button type="submit">{REFERENCE_COPY.remapApply}</Button>
      </form>
    </section>
  );
}
