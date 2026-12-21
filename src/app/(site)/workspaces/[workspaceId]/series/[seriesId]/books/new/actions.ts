"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { seriesBookCreatePath } from "@/domain/seriesBookCreate";
import { getDb } from "@/server/db";
import { applySeriesBookCreate } from "@/server/services/seriesBookCreateService";

export async function applySeriesBookCreateFormAction(formData: FormData): Promise<void> {
  const workspaceId = String(formData.get("workspaceId") ?? "");
  const seriesId = String(formData.get("seriesId") ?? "");
  const title = String(formData.get("title") ?? "");
  const bookName = String(formData.get("bookName") ?? "");
  const start = String(formData.get("start") ?? "");
  const template = String(formData.get("template") ?? "");
  const requestId = String(formData.get("requestId") ?? "");
  const previewToken = String(formData.get("previewToken") ?? "");
  const confirmed = formData.get("confirm") === "yes";
  const path = reviewPath(workspaceId, seriesId, { title, bookName, start, template, requestId });
  if (!confirmed) redirect(`${path}&result=confirm`);

  const result = await applySeriesBookCreate(getDb(), {
    workspaceId,
    seriesId,
    title,
    bookName,
    start,
    template,
    requestId,
    previewToken,
    confirmed,
  });

  revalidatePath("/");
  if (result.status === "applied" || result.status === "already_applied") {
    redirect(result.landingPath);
  }
  if (result.status === "created_designation_pending") {
    redirect(
      `${path}&result=DESIGNATION_PENDING&createdProjectId=${encodeURIComponent(result.projectId)}`,
    );
  }
  const code = result.status === "rejected" ? (result.issues[0]?.code ?? "rejected") : "rejected";
  redirect(`${path}&result=${encodeURIComponent(code)}`);
}

function reviewPath(
  workspaceId: string,
  seriesId: string,
  input: { title: string; bookName: string; start: string; template: string; requestId: string },
): string {
  const params = new URLSearchParams({
    title: input.title,
    bookName: input.bookName,
    start: input.start,
    template: input.template,
    requestId: input.requestId,
  });
  return `${seriesBookCreatePath(workspaceId, seriesId)}?${params.toString()}`;
}
