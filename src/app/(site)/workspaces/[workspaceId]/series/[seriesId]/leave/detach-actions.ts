"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { seriesDetachPath } from "@/domain/seriesDetachPreview";
import { seriesOrderPath } from "@/domain/seriesOrder";
import { getDb } from "@/server/db";
import { applyDetachFromSeries } from "@/server/services/seriesDetachApplyService";

export async function applySeriesDetachFormAction(formData: FormData): Promise<void> {
  const workspaceId = String(formData.get("workspaceId") ?? "");
  const seriesId = String(formData.get("seriesId") ?? "");
  const projectId = String(formData.get("projectId") ?? "");
  const previewToken = String(formData.get("previewToken") ?? "");
  const confirmed = formData.get("confirm") === "yes";
  const path = seriesDetachPath(workspaceId, seriesId, projectId);
  if (!confirmed) redirect(`${path}?result=confirm`);

  const result = await applyDetachFromSeries(getDb(), {
    workspaceId,
    seriesId,
    projectId,
    previewToken,
    confirmed,
  });

  revalidatePath("/");
  if (result.status === "applied") {
    revalidatePath(seriesOrderPath(workspaceId, seriesId));
    revalidatePath(`/projects/${projectId}`);
    redirect(`/projects/${projectId}`);
  }
  const code = result.issues[0]?.code ?? "rejected";
  redirect(`${path}?result=${encodeURIComponent(code)}`);
}
