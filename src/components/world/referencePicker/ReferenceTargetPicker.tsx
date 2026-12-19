"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Atoms/Button";
import { ReferencePicker } from "@/components/world/referencePicker";
import type { LinkingIneligibleCode, LinkingOperation } from "@/domain/referenceConnectivity";
import type { ReferencePickerEntry } from "@/domain/referencePicker";
import { REFERENCE_PICKER } from "@/ui/labels";
import { previewReferencePickerAction } from "@/app/projects/[projectId]/world/reference-picker-actions";
import { loadLinkingPickerAction } from "@/app/projects/[projectId]/records/referenceConnectivityActions";

export function ReferenceTargetPicker({
  projectId,
  sourceRecordId,
  linkedIds,
  allowedTypes,
  operation,
  disabled,
  onChoose,
}: {
  projectId: string;
  sourceRecordId: string;
  linkedIds: readonly string[];
  allowedTypes?: readonly string[];
  operation: LinkingOperation;
  disabled?: boolean;
  onChoose: (entry: ReferencePickerEntry) => void;
}) {
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [entries, setEntries] = useState<ReferencePickerEntry[]>([]);
  const [ineligibleReasons, setIneligibleReasons] = useState<Record<string, LinkingIneligibleCode>>({});
  const [seriesMember, setSeriesMember] = useState(false);
  const [preview, setPreview] = useState<ReferencePickerEntry | null>(null);
  const [previewState, setPreviewState] = useState<"idle" | "loading" | "ready" | "unavailable" | "error">("idle");

  async function loadEntries() {
    setLoading(true);
    setError(false);
    const result = await loadLinkingPickerAction(projectId, sourceRecordId, operation, allowedTypes);
    if (result.status === "error") {
      setError(true);
      setEntries([]);
      setIneligibleReasons({});
    } else {
      setEntries(result.entries);
      setIneligibleReasons(result.ineligibleReasons);
      setSeriesMember(result.seriesMember);
    }
    setLoading(false);
  }

  async function openPicker() {
    setOpen(true);
    setPreview(null);
    setPreviewState("idle");
    await loadEntries();
  }

  function closePicker() {
    setOpen(false);
    setPreview(null);
    setPreviewState("idle");
    opener.current?.focus();
  }

  async function previewEntry(entry: ReferencePickerEntry) {
    if (preview?.id === entry.id && previewState === "ready") {
      setPreview(null);
      setPreviewState("idle");
      return;
    }
    setPreviewState("loading");
    setPreview(null);
    const result = await previewReferencePickerAction(projectId, entry.id);
    if (result.status === "ready") {
      setPreview(result.entry);
      setPreviewState("ready");
    } else if (result.status === "unavailable") {
      setPreviewState("unavailable");
    } else {
      setPreviewState("error");
    }
  }

  return (
    <>
      <Button ref={opener} type="button" variant="secondary" size="sm" disabled={disabled} onClick={() => void openPicker()}>
        {REFERENCE_PICKER.open}
      </Button>
      <ReferencePicker
        open={open}
        projectId={projectId}
        entries={entries}
        loading={loading}
        error={error}
        seriesMember={seriesMember}
        linkedIds={linkedIds}
        allowedTypes={allowedTypes}
        sourceRecordId={sourceRecordId}
        ineligibleReasons={ineligibleReasons}
        onClose={closePicker}
        onRetry={() => void loadEntries()}
        onSelect={(entry) => {
          onChoose(entry);
          closePicker();
        }}
        onPreview={(entry) => void previewEntry(entry)}
        preview={preview}
        previewState={previewState}
      />
    </>
  );
}
