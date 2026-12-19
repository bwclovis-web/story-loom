"use server";

import type { ReferencePickerEntry } from "@/domain/referencePicker";
import { isRecordType, type RecordType } from "@/domain/recordTypes";
import { getDb } from "@/server/db";
import { findProject } from "@/server/services/projectService";
import {
  listReferencePickerEntries,
  previewReferencePickerEntry,
} from "@/server/services/referencePickerService";

export type ReferencePickerLoad =
  | { status: "ready"; entries: ReferencePickerEntry[]; seriesMember: boolean }
  | { status: "error" };

export type ReferencePickerPreview =
  | { status: "ready"; entry: ReferencePickerEntry }
  | { status: "unavailable" }
  | { status: "error" };

export async function loadReferencePickerAction(
  projectId: string,
  types?: readonly string[],
): Promise<ReferencePickerLoad> {
  try {
    const db = getDb();
    const project = await findProject(db, projectId);
    if (!project) return { status: "error" };
    const allowed = types?.filter(isRecordType);
    const listed = await listReferencePickerEntries(
      db,
      projectId,
      allowed?.length ? (allowed as RecordType[]) : undefined,
    );
    return { status: "ready", entries: listed.entries, seriesMember: listed.seriesMember };
  } catch {
    return { status: "error" };
  }
}

export async function previewReferencePickerAction(
  projectId: string,
  recordId: string,
): Promise<ReferencePickerPreview> {
  try {
    const db = getDb();
    const project = await findProject(db, projectId);
    if (!project) return { status: "error" };
    const entry = await previewReferencePickerEntry(db, projectId, recordId);
    return entry ? { status: "ready", entry } : { status: "unavailable" };
  } catch {
    return { status: "error" };
  }
}
