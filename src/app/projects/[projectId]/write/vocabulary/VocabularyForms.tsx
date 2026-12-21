"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Atoms/Button";
import { RadioGroup } from "@/components/ui/RadioGroup";
import { EDITORIAL } from "@/ui/labels";
import {
  addExceptionAction,
  addProjectPreferenceAction,
  addSeriesPreferenceAction,
  dismissHitAction,
  removePreferenceAction,
  removeSeriesPreferenceAction,
  setProjectThresholdAction,
} from "./actions";

export function PreferenceForm({
  projectId,
  workspaceId,
  seriesId,
}: {
  projectId?: string;
  workspaceId?: string;
  seriesId?: string;
}) {
  const [kind, setKind] = useState("avoid");
  const [matchMode, setMatchMode] = useState("whole");
  const [message, setMessage] = useState<string | null>(null);

  return (
    <form
      className="stack"
      action={async (formData) => {
        formData.set("kind", kind);
        formData.set("matchMode", matchMode);
        const result = projectId
          ? await addProjectPreferenceAction(projectId, formData)
          : await addSeriesPreferenceAction(workspaceId!, seriesId!, formData);
        setMessage(result.ok ? null : result.message);
      }}
    >
      <label>
        {EDITORIAL.phrase}
        <input name="phrase" required maxLength={200} />
      </label>
      <RadioGroup
        legend={EDITORIAL.kind}
        name="kind"
        value={kind}
        onValueChange={setKind}
        options={[
          { value: "avoid", label: EDITORIAL.kindAvoid },
          { value: "preferred", label: EDITORIAL.kindPreferred },
        ]}
      />
      <RadioGroup
        legend={EDITORIAL.matchMode}
        name="matchMode"
        value={matchMode}
        onValueChange={setMatchMode}
        options={[
          { value: "whole", label: EDITORIAL.matchWhole },
          { value: "partial", label: EDITORIAL.matchPartial },
        ]}
      />
      <label>
        {EDITORIAL.note}
        <input name="note" maxLength={500} />
      </label>
      <Button type="submit">{EDITORIAL.add}</Button>
      {message ? <p className="small">{message}</p> : null}
    </form>
  );
}

export function RemovePreferenceButton({
  projectId,
  workspaceId,
  seriesId,
  preferenceId,
}: {
  projectId?: string;
  workspaceId?: string;
  seriesId?: string;
  preferenceId: string;
}) {
  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      onClick={async () => {
        if (projectId) await removePreferenceAction(projectId, preferenceId);
        else await removeSeriesPreferenceAction(workspaceId!, seriesId!, preferenceId);
      }}
    >
      {EDITORIAL.remove}
    </Button>
  );
}

export function ExceptionForm({
  projectId,
  preferences,
}: {
  projectId: string;
  preferences: Array<{ id: string; phrase: string }>;
}) {
  const [contextKind, setContextKind] = useState("dialogue");
  return (
    <form
      className="stack"
      action={async (formData) => {
        formData.set("contextKind", contextKind);
        await addExceptionAction(projectId, formData);
      }}
    >
      <label>
        {EDITORIAL.phrase}
        <select name="preferenceId" required>
          {preferences.map((row) => (
            <option key={row.id} value={row.id}>
              {row.phrase}
            </option>
          ))}
        </select>
      </label>
      <RadioGroup
        legend={EDITORIAL.context}
        name="contextKind"
        value={contextKind}
        onValueChange={setContextKind}
        options={[
          { value: "dialogue", label: EDITORIAL.dialogue },
          { value: "project", label: EDITORIAL.projectLists },
          { value: "note", label: EDITORIAL.note },
        ]}
      />
      <label>
        {EDITORIAL.note}
        <input name="note" maxLength={500} />
      </label>
      <Button type="submit">{EDITORIAL.addException}</Button>
    </form>
  );
}

export function ThresholdForm({ projectId }: { projectId: string }) {
  return (
    <form
      className="stack"
      action={async (formData) => {
        formData.set("scopeKind", "global");
        await setProjectThresholdAction(projectId, formData);
      }}
    >
      <label>
        {EDITORIAL.globalThreshold}
        <input name="threshold" type="number" min={1} />
      </label>
      <Button type="submit">{EDITORIAL.saveThreshold}</Button>
    </form>
  );
}

export function DismissButton({
  projectId,
  preferenceId,
  draftId,
  recordId,
  revisionNumber,
  startOffset,
  endOffset,
  excerpt,
}: {
  projectId: string;
  preferenceId: string;
  draftId: string | null;
  recordId: string;
  revisionNumber: number;
  startOffset: number;
  endOffset: number;
  excerpt: string;
}) {
  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      onClick={async () => {
        await dismissHitAction(projectId, {
          preferenceId,
          draftId,
          recordId,
          revisionNumber,
          startOffset,
          endOffset,
          excerpt,
        });
      }}
    >
      {EDITORIAL.dismiss}
    </Button>
  );
}
