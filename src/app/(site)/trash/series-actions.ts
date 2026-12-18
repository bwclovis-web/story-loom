"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { seriesRestorePath, seriesTrashPath, type SeriesTrashOperation } from "@/domain/seriesTrash";
import { getDb } from "@/server/db";
import { applySeriesTrash } from "@/server/services/seriesTrashService";

export async function applySeriesTrashFormAction(formData: FormData): Promise<void> {
  const operation = String(formData.get("operation") ?? "") as SeriesTrashOperation;
  const workspaceId = String(formData.get("workspaceId") ?? "");
  const seriesId = String(formData.get("seriesId") ?? "");
  const previewToken = String(formData.get("previewToken") ?? "");
  const confirmed = formData.get("confirm") === "yes";
  const path = operation === "restore" ? seriesRestorePath(seriesId) : seriesTrashPath(workspaceId, seriesId);
  if (!confirmed) redirect(`${path}?result=confirm`);

  const result = await applySeriesTrash(getDb(), {
    operation,
    workspaceId,
    seriesId,
    previewToken,
    confirmed,
  });

  revalidatePath("/");
  if (result.status === "applied") {
    if (result.operation === "trash") redirect("/trash");
    redirect("/");
  }
  const code = result.issues[0]?.code ?? "rejected";
  redirect(`${path}?result=${encodeURIComponent(code)}`);
}
