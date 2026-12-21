import { sha256, stableStringify } from "@/domain/json";

export const DEDICATED_UNSHARE_KIND = "dedicated-unshare-preview" as const;

export interface DedicatedUnshareDependent {
  id: string;
  kind: string;
  dependentId: string;
  recordId: string;
  recordTitle: string;
  viewingProjectId: string;
  viewingTitle: string;
  trashed: boolean;
  blocking: boolean;
  explanation: string;
}

export interface DedicatedUnshareRecord {
  recordId: string;
  title: string;
  homeProjectId: string;
  storedScope: string | null;
  selected: boolean;
  dependents: DedicatedUnshareDependent[];
}

export interface DedicatedUnsharePreview {
  kind: typeof DEDICATED_UNSHARE_KIND;
  workspaceId: string;
  seriesId: string;
  projectId: string;
  assignmentRevision: number;
  records: DedicatedUnshareRecord[];
  canApply: boolean;
  blockers: string[];
  writesNothing: true;
  previewToken: string;
}

export function dedicatedUnshareToken(preview: Omit<DedicatedUnsharePreview, "previewToken">): string {
  return sha256(
    stableStringify({
      kind: preview.kind,
      workspaceId: preview.workspaceId,
      seriesId: preview.seriesId,
      projectId: preview.projectId,
      assignmentRevision: preview.assignmentRevision,
      records: preview.records.map((record) => ({
        recordId: record.recordId,
        title: record.title,
        homeProjectId: record.homeProjectId,
        storedScope: record.storedScope,
        dependents: record.dependents,
      })),
      writesNothing: preview.writesNothing,
    }),
  );
}

export function selectedUnshareRecordIdsFromForm(formData: FormData): string[] {
  const selected: string[] = [];
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("unshare:") || String(value) !== "unshare") continue;
    const recordId = key.slice("unshare:".length).trim();
    if (recordId) selected.push(recordId);
  }
  return [...new Set(selected)];
}
