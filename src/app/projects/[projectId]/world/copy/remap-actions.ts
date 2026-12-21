"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { selectedRemapDependentIdsFromForm } from "@/domain/referenceRemap";
import { getDb } from "@/server/db";
import { applyReferenceRemap } from "@/server/services/referenceRemapService";

export async function applyReferenceRemapFormAction(projectId: string, formData: FormData): Promise<void> {
  const sourceRecordId = String(formData.get("sourceRecordId") ?? "");
  const copyRecordId = String(formData.get("copyRecordId") ?? "");
  const previewToken = String(formData.get("previewToken") ?? "");
  const confirmed = formData.get("confirm") === "yes";
  const next = new URLSearchParams();
  next.set("remapSourceId", sourceRecordId);
  next.set("remapCopyId", copyRecordId);
  next.set("remapPreview", "1");
  if (!confirmed) {
    next.set("result", "remap-confirm");
    redirect(`/projects/${encodeURIComponent(projectId)}/world/copy?${next.toString()}`);
  }

  const result = await applyReferenceRemap(getDb(), {
    viewingProjectId: projectId,
    sourceRecordId,
    copyRecordId,
    dependentIds: selectedRemapDependentIdsFromForm(formData),
    previewToken,
    confirmed,
  });

  revalidatePath(`/projects/${projectId}/world`);
  if (result.status === "applied") {
    next.set("result", "remapped");
    redirect(`/projects/${encodeURIComponent(projectId)}/world/copy?${next.toString()}`);
  }
  next.set("result", "remap-refused");
  redirect(`/projects/${encodeURIComponent(projectId)}/world/copy?${next.toString()}`);
}
