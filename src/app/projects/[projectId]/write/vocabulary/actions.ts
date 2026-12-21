"use server";

import { revalidatePath } from "next/cache";
import {
  addEditorialDismissal,
  addEditorialException,
  addEditorialPreference,
  EditorialVocabularyError,
  promoteDismissalToException,
  removeEditorialPreference,
  setEditorialThreshold,
} from "@/server/services/editorialVocabularyService";
import { getDb } from "@/server/db";

export type EditorialActionResult = { ok: true } | { ok: false; message: string };

function fail(error: unknown): EditorialActionResult {
  if (error instanceof EditorialVocabularyError) return { ok: false, message: error.message };
  throw error;
}

function refresh(projectId: string) {
  revalidatePath(`/projects/${projectId}/write/vocabulary`);
}

export async function addProjectPreferenceAction(projectId: string, formData: FormData): Promise<EditorialActionResult> {
  try {
    await addEditorialPreference(getDb(), {
      projectId,
      kind: String(formData.get("kind") ?? ""),
      phrase: String(formData.get("phrase") ?? ""),
      matchMode: String(formData.get("matchMode") ?? "whole"),
      note: String(formData.get("note") ?? ""),
    });
    refresh(projectId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function removePreferenceAction(projectId: string, preferenceId: string): Promise<EditorialActionResult> {
  try {
    await removeEditorialPreference(getDb(), preferenceId);
    refresh(projectId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function addExceptionAction(projectId: string, formData: FormData): Promise<EditorialActionResult> {
  try {
    await addEditorialException(getDb(), {
      projectId,
      preferenceId: String(formData.get("preferenceId") ?? ""),
      contextKind: String(formData.get("contextKind") ?? "note"),
      note: String(formData.get("note") ?? ""),
    });
    refresh(projectId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function dismissHitAction(
  projectId: string,
  input: {
    preferenceId: string;
    draftId: string | null;
    recordId: string;
    revisionNumber: number;
    startOffset: number;
    endOffset: number;
    excerpt: string;
    reason?: string;
  },
): Promise<EditorialActionResult> {
  try {
    await addEditorialDismissal(getDb(), { projectId, ...input });
    refresh(projectId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function promoteDismissalAction(projectId: string, dismissalId: string): Promise<EditorialActionResult> {
  try {
    await promoteDismissalToException(getDb(), { projectId, dismissalId, confirmed: true });
    refresh(projectId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function setProjectThresholdAction(projectId: string, formData: FormData): Promise<EditorialActionResult> {
  try {
    const raw = String(formData.get("threshold") ?? "").trim();
    await setEditorialThreshold(getDb(), {
      projectId,
      scopeKind: String(formData.get("scopeKind") ?? "global") === "term" ? "term" : "global",
      preferenceId: String(formData.get("preferenceId") ?? "") || null,
      threshold: raw ? Number(raw) : null,
    });
    refresh(projectId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function addSeriesPreferenceAction(
  workspaceId: string,
  seriesId: string,
  formData: FormData,
): Promise<EditorialActionResult> {
  try {
    await addEditorialPreference(getDb(), {
      workspaceId,
      seriesId,
      kind: String(formData.get("kind") ?? ""),
      phrase: String(formData.get("phrase") ?? ""),
      matchMode: String(formData.get("matchMode") ?? "whole"),
      note: String(formData.get("note") ?? ""),
    });
    revalidatePath(`/workspaces/${workspaceId}/series/${seriesId}`);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function removeSeriesPreferenceAction(
  workspaceId: string,
  seriesId: string,
  preferenceId: string,
): Promise<EditorialActionResult> {
  try {
    await removeEditorialPreference(getDb(), preferenceId);
    revalidatePath(`/workspaces/${workspaceId}/series/${seriesId}`);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}
