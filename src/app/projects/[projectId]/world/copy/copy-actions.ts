"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { referenceCopyRenameKey } from "@/domain/referenceCopy";
import { getDb } from "@/server/db";
import { applyReferenceCopy } from "@/server/services/referenceCopyService";

function ids(formData: FormData, name: string): string[] {
  return formData.getAll(name).map((value) => String(value)).filter(Boolean);
}

function renamesFrom(formData: FormData, sourceIds: string[], destinationIds: string[]): Record<string, string> {
  const renames: Record<string, string> = {};
  for (const sourceId of sourceIds) {
    for (const destinationId of destinationIds) {
      const key = referenceCopyRenameKey(sourceId, destinationId);
      const value = String(formData.get(`rename:${key}`) ?? "").trim();
      if (value) renames[key] = value;
    }
  }
  return renames;
}

export async function applyReferenceCopyFormAction(projectId: string, formData: FormData): Promise<void> {
  const sourceRecordIds = ids(formData, "sourceRecordId");
  const destinationProjectIds = ids(formData, "destinationProjectId");
  const result = await applyReferenceCopy(getDb(), {
    viewingProjectId: projectId,
    sourceRecordIds,
    destinationProjectIds,
    renames: renamesFrom(formData, sourceRecordIds, destinationProjectIds),
    protectCopies: formData.get("protectCopies") === "1",
    previewToken: String(formData.get("previewToken") ?? ""),
    confirmed: formData.get("confirmed") === "1",
  });

  const next = new URLSearchParams();
  for (const id of sourceRecordIds) next.append("sourceId", id);
  for (const id of destinationProjectIds) next.append("destinationId", id);
  next.set("preview", "1");
  if (formData.get("protectCopies") === "1") next.set("protect", "1");
  for (const [key, value] of Object.entries(renamesFrom(formData, sourceRecordIds, destinationProjectIds))) {
    next.set(`rename:${key}`, value);
  }

  if (result.status !== "applied") {
    next.set("result", "refused");
    redirect(`/projects/${encodeURIComponent(projectId)}/world/copy?${next.toString()}`);
  }

  revalidatePath(`/projects/${projectId}/world`);
  redirect(`/projects/${encodeURIComponent(projectId)}/world/copy?result=copied`);
}
