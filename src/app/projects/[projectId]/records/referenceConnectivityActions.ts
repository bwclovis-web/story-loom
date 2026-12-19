"use server";

import { revalidatePath } from "next/cache";
import { errorIssue, type Issue } from "@/domain/issues";
import type { ExplicitLinkStore, LinkingIneligibleCode, LinkingOperation } from "@/domain/referenceConnectivity";
import type { ReferencePickerEntry } from "@/domain/referencePicker";
import { isRecordType, type RecordType } from "@/domain/recordTypes";
import { getDb } from "@/server/db";
import { MutationRejectedError, NotFoundError } from "@/server/services/errors";
import { findProject } from "@/server/services/projectService";
import {
  addExplicitReferenceLink,
  listLinkingPickerEntries,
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

export type LinkingPickerLoad =
  | {
      status: "ready";
      entries: ReferencePickerEntry[];
      seriesMember: boolean;
      ineligibleReasons: Record<string, LinkingIneligibleCode>;
    }
  | { status: "error" };

const LINKING_OPERATIONS: readonly LinkingOperation[] = ["explicit-link", "record-relation", "place-relation"];

export async function loadLinkingPickerAction(
  projectId: string,
  sourceRecordId: string,
  operation: LinkingOperation,
  types?: readonly string[],
): Promise<LinkingPickerLoad> {
  try {
    if (!LINKING_OPERATIONS.includes(operation)) return { status: "error" };
    const db = getDb();
    const project = await findProject(db, projectId);
    if (!project) return { status: "error" };
    const allowed = types?.filter(isRecordType);
    const listed = await listLinkingPickerEntries(
      db,
      projectId,
      sourceRecordId,
      operation,
      allowed?.length ? (allowed as RecordType[]) : undefined,
    );
    return {
      status: "ready",
      entries: listed.entries,
      seriesMember: listed.seriesMember,
      ineligibleReasons: listed.ineligibleReasons,
    };
  } catch {
    return { status: "error" };
  }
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
  input: {
    store: ExplicitLinkStore;
    linkId: string;
    fromRecordId: string;
    toRecordId: string;
    actingRecordId: string;
  },
) {
  try {
    await removeExplicitReferenceLink(getDb(), projectId, input);
    revalidateRecords(projectId, [input.fromRecordId, input.toRecordId]);
    return { ok: true as const };
  } catch (error) {
    return failure(error);
  }
}
