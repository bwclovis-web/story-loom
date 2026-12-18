"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  seriesConvertPath,
  seriesCreatePath,
  seriesJoinPath,
  seriesRenamePath,
  type SeriesLifecycleOperation,
} from "@/domain/seriesLifecycle";
import { seriesOrderPath } from "@/domain/seriesOrder";
import { getDb } from "@/server/db";
import { applySeriesLifecycle } from "@/server/services/seriesLifecycleService";

export async function applySeriesLifecycleFormAction(formData: FormData): Promise<void> {
  const operation = String(formData.get("operation") ?? "") as SeriesLifecycleOperation;
  const workspaceId = String(formData.get("workspaceId") ?? "");
  const seriesId = String(formData.get("seriesId") ?? "");
  const projectId = String(formData.get("projectId") ?? "");
  const name = String(formData.get("name") ?? "");
  const previewToken = String(formData.get("previewToken") ?? "");
  const confirmed = formData.get("confirm") === "yes";
  const path = previewPath(operation, workspaceId, seriesId, projectId, name);
  if (!confirmed) redirect(`${path}${path.includes("?") ? "&" : "?"}result=confirm`);

  const result = await applySeriesLifecycle(getDb(), {
    operation,
    workspaceId,
    seriesId: seriesId || null,
    projectId: projectId || null,
    name: name || null,
    previewToken,
    confirmed,
  });

  revalidatePath("/");
  if (result.status === "applied") {
    revalidatePath(seriesOrderPath(workspaceId, result.seriesId));
    redirect(`${seriesOrderPath(workspaceId, result.seriesId)}?result=applied`);
  }
  const code = result.issues[0]?.code ?? "rejected";
  redirect(`${path}${path.includes("?") ? "&" : "?"}result=${encodeURIComponent(code)}`);
}

function previewPath(
  operation: SeriesLifecycleOperation,
  workspaceId: string,
  seriesId: string,
  projectId: string,
  name: string,
): string {
  if (operation === "create") return `${seriesCreatePath(workspaceId)}?name=${encodeURIComponent(name)}`;
  if (operation === "rename") return `${seriesRenamePath(workspaceId, seriesId)}?name=${encodeURIComponent(name)}`;
  if (operation === "join") return `${seriesJoinPath(workspaceId, seriesId)}?projectId=${encodeURIComponent(projectId)}`;
  return `${seriesConvertPath(workspaceId, projectId)}&name=${encodeURIComponent(name)}`;
}
