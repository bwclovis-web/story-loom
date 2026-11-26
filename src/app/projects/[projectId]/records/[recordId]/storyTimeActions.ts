"use server";

import { revalidatePath } from "next/cache";
import { errorIssue } from "@/domain/issues";
import { isStoryTimeRelation, type StoryTimeRelation } from "@/domain/storyTimeAnchor";
import { getDb } from "@/server/db";
import { MutationRejectedError } from "@/server/services/errors";
import {
  clearAnchor,
  listStoryEventsForAnchorPicker,
  setAnchor,
} from "@/server/services/storyTimeAnchorService";
import { loadWritingPointContext } from "@/server/services/writingPointContextService";

export async function loadWritingPointContextAction(
  projectId: string,
  focusRecordId: string,
  options?: {
    unsavedEditorText?: boolean;
    mode?: "drafting" | "editorial" | "planning";
    explicitCharacterIds?: string[];
  },
) {
  return loadWritingPointContext(getDb(), projectId, {
    focusRecordId,
    unsavedEditorText: options?.unsavedEditorText,
    mode: options?.mode ?? "drafting",
    explicitCharacterIds: options?.explicitCharacterIds,
  });
}

export async function listStoryEventsForAnchorAction(projectId: string) {
  return listStoryEventsForAnchorPicker(getDb(), projectId);
}

export async function setStoryTimeAnchorAction(
  projectId: string,
  manuscriptRecordId: string,
  input: {
    relation: string;
    storyEventId: string;
    expectedAnchorRevision: number | null;
    expectedRecordRevision: number;
  },
): Promise<{ ok: true } | { ok: false; message: string; code?: string }> {
  if (!isStoryTimeRelation(input.relation)) {
    return { ok: false, message: "Choose at, before, or after an event.", code: "INVALID_CHANGE" };
  }
  try {
    await setAnchor(getDb(), projectId, manuscriptRecordId, {
      relation: input.relation as StoryTimeRelation,
      storyEventId: input.storyEventId,
      expectedAnchorRevision: input.expectedAnchorRevision,
      expectedRecordRevision: input.expectedRecordRevision,
    });
    revalidatePath(`/projects/${projectId}/records/${manuscriptRecordId}`);
    return { ok: true };
  } catch (err) {
    if (err instanceof MutationRejectedError) {
      const issue = err.issues[0] ?? errorIssue("INVALID_CHANGE", err.message);
      return { ok: false, message: issue.message, code: issue.code };
    }
    throw err;
  }
}

export async function clearStoryTimeAnchorAction(
  projectId: string,
  manuscriptRecordId: string,
  input: { expectedAnchorRevision: number; expectedRecordRevision: number },
): Promise<{ ok: true } | { ok: false; message: string; code?: string }> {
  try {
    await clearAnchor(getDb(), projectId, manuscriptRecordId, input);
    revalidatePath(`/projects/${projectId}/records/${manuscriptRecordId}`);
    return { ok: true };
  } catch (err) {
    if (err instanceof MutationRejectedError) {
      const issue = err.issues[0] ?? errorIssue("INVALID_CHANGE", err.message);
      return { ok: false, message: issue.message, code: issue.code };
    }
    throw err;
  }
}
