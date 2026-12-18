"use server";

import { revalidatePath } from "next/cache";
import { seriesOrderPath, type SeriesOrderOperation } from "@/domain/seriesOrder";
import { getDb } from "@/server/db";
import { applySeriesOrder } from "@/server/services/seriesOrderService";
import { SERIES_ORDER } from "@/ui/labels";

export async function applySeriesOrderAction(input: {
  workspaceId: string;
  seriesId: string;
  projectId: string;
  operation: SeriesOrderOperation;
  expectedSeriesPosition: number | null;
}): Promise<{ ok: true; seriesPosition: number } | { ok: false; message: string }> {
  const result = await applySeriesOrder(getDb(), input);
  if (result.status !== "applied") {
    return { ok: false, message: result.issues[0]?.message ?? SERIES_ORDER.rejected };
  }
  revalidatePath(seriesOrderPath(input.workspaceId, input.seriesId));
  return { ok: true, seriesPosition: result.seriesPosition };
}
