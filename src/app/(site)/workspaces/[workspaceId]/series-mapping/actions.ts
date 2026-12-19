"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { seriesMappingPath } from "@/domain/seriesMappingPreview";
import { getDb } from "@/server/db";
import { applyConfirmedSeriesMapping } from "@/server/services/seriesMappingApplyService";
import { NotFoundError } from "@/server/services/errors";

export async function applySeriesMappingFormAction(formData: FormData): Promise<void> {
  const workspaceId = String(formData.get("workspaceId") ?? "");
  const previewToken = String(formData.get("previewToken") ?? "");
  const confirmed = formData.get("confirm") === "yes";
  const path = seriesMappingPath(workspaceId);
  if (!confirmed) redirect(`${path}?result=confirm`);

  let result: Awaited<ReturnType<typeof applyConfirmedSeriesMapping>>;
  try {
    result = await applyConfirmedSeriesMapping(getDb(), { workspaceId, previewToken });
  } catch (error) {
    if (error instanceof NotFoundError) redirect(`${path}?result=rejected`);
    throw error;
  }

  revalidatePath(path);
  revalidatePath(path, "page");
  if (result.status === "applied") redirect(`${path}?result=applied`);
  if (result.status === "already_applied") redirect(`${path}?result=already`);
  const code = result.status === "rejected" ? (result.issues[0]?.code ?? "rejected") : "rejected";
  redirect(`${path}?result=${encodeURIComponent(code)}`);
}
