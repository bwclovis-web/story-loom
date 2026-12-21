"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { selectedUnshareRecordIdsFromForm } from "@/domain/dedicatedUnshare";
import { selectedSeriesDetachItemIdsFromForm, seriesDetachPath } from "@/domain/seriesDetachPreview";
import { seriesOrderPath } from "@/domain/seriesOrder";
import { getDb } from "@/server/db";
import { applyDedicatedUnshare } from "@/server/services/assignmentService";
import { applyDetachFromSeries } from "@/server/services/seriesDetachApplyService";
import {
  applyReviewedDependentRemoval,
  SERIES_DETACH_MAP_IMAGE_LIMITATION,
} from "@/server/services/seriesDetachResolveService";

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

export async function applySeriesDetachResolveFormAction(formData: FormData): Promise<void> {
  const workspaceId = String(formData.get("workspaceId") ?? "");
  const seriesId = String(formData.get("seriesId") ?? "");
  const projectId = String(formData.get("projectId") ?? "");
  const previewToken = String(formData.get("previewToken") ?? "");
  const confirmed = formData.get("confirm") === "yes";
  const path = seriesDetachPath(workspaceId, seriesId, projectId);
  if (!confirmed) redirect(`${path}?result=resolve-confirm`);

  const selectedItemIds = selectedSeriesDetachItemIdsFromForm(formData);
  const result = await applyReviewedDependentRemoval(getDb(), {
    workspaceId,
    seriesId,
    projectId,
    previewToken,
    confirmed,
    selectedItemIds,
  });

  revalidatePath(path);
  if (result.status === "applied") {
    redirect(`${path}?result=removed`);
  }
  const issue = result.issues[0];
  if (issue?.message === SERIES_DETACH_MAP_IMAGE_LIMITATION) {
    redirect(`${path}?result=MAP_IMAGE`);
  }
  const code = issue?.code ?? "resolve-rejected";
  redirect(`${path}?result=${encodeURIComponent(code)}`);
}

export async function applySeriesUnshareFormAction(formData: FormData): Promise<void> {
  const workspaceId = String(formData.get("workspaceId") ?? "");
  const seriesId = String(formData.get("seriesId") ?? "");
  const projectId = String(formData.get("projectId") ?? "");
  const previewToken = String(formData.get("previewToken") ?? "");
  const confirmed = formData.get("confirm") === "yes";
  const path = seriesDetachPath(workspaceId, seriesId, projectId);
  if (!confirmed) redirect(`${path}?result=unshare-confirm`);

  const result = await applyDedicatedUnshare(getDb(), {
    workspaceId,
    seriesId,
    projectId,
    recordIds: selectedUnshareRecordIdsFromForm(formData),
    previewToken,
    confirmed,
  });

  revalidatePath(path);
  if (result.status === "applied") {
    redirect(`${path}?result=unshared`);
  }
  const code = result.issues[0]?.code ?? "unshare-rejected";
  redirect(`${path}?result=${encodeURIComponent(`unshare-${code}`)}`);
}
