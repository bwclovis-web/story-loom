"use server";

import { revalidatePath } from "next/cache";
import { errorIssue, type Issue } from "@/domain/issues";
import type { ExplicitLinkStore } from "@/domain/referenceConnectivity";
import { getDb } from "@/server/db";
import { MutationRejectedError, NotFoundError } from "@/server/services/errors";
import {
  addExplicitReferenceLink,
  removeExplicitReferenceLink,
} from "@/server/services/referenceConnectivityService";

function failure(error: unknown): { ok: false; issues: Issue[] } {
  if (error instanceof MutationRejectedError) return { ok: false, issues: error.issues };
  if (error instanceof NotFoundError) return { ok: false, issues: [errorIssue("RECORD_NOT_FOUND", error.message)] };
  return { ok: false, issues: [errorIssue("INVALID_CHANGE", (error as Error).message)] };
}

function revalidateRecords(projectId: string, recordIds: string[]) {
  for (const id of recordIds) revalidatePath(`/projects/${projectId}/records/${id}`);
  revalidatePath(`/projects/${projectId}`, "layout");
}

export async function addExplicitReferenceLinkAction(projectId: string, fromRecordId: string, toRecordId: string) {
  try {
    await addExplicitReferenceLink(getDb(), projectId, fromRecordId, toRecordId);
    revalidateRecords(projectId, [fromRecordId, toRecordId]);
    return { ok: true as const };
  } catch (error) {
    return failure(error);
  }
}

export async function removeExplicitReferenceLinkAction(
  projectId: string,
  input: { store: ExplicitLinkStore; linkId: string; fromRecordId: string; toRecordId: string },
) {
  try {
    await removeExplicitReferenceLink(getDb(), projectId, input);
    revalidateRecords(projectId, [input.fromRecordId, input.toRecordId]);
    return { ok: true as const };
  } catch (error) {
    return failure(error);
  }
}
