"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { applyOwnershipTransfer } from "@/server/services/ownershipTransferService";

function ids(formData: FormData, name: string): string[] {
  return formData.getAll(name).map((value) => String(value)).filter(Boolean);
}

export async function applyOwnershipTransferFormAction(projectId: string, formData: FormData): Promise<void> {
  const recordIds = ids(formData, "recordId");
  const destinationProjectId = String(formData.get("destinationProjectId") ?? "");
  const result = await applyOwnershipTransfer(getDb(), {
    viewingProjectId: projectId,
    destinationProjectId,
    recordIds,
    previewToken: String(formData.get("previewToken") ?? ""),
    confirmed: formData.get("confirmed") === "1",
  });

  const next = new URLSearchParams();
  for (const id of recordIds) next.append("recordId", id);
  if (destinationProjectId) next.set("destinationId", destinationProjectId);
  next.set("preview", "1");

  if (result.status !== "applied") {
    next.set("result", "refused");
    redirect(`/projects/${encodeURIComponent(projectId)}/world/transfer?${next.toString()}`);
  }

  revalidatePath(`/projects/${projectId}/world`);
  redirect(`/projects/${encodeURIComponent(projectId)}/world/transfer?result=transferred`);
}
