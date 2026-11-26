/**
 * Safe hrefs for manuscript scenes/chapters, pinned evidence revisions,
 * and story-timeline events. Prefer real links so Tab / Enter / open-in-new-tab work.
 */

export type ManuscriptKind = "manuscript_scene" | "manuscript_chapter";

export function manuscriptRecordPath(projectId: string, recordId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/records/${encodeURIComponent(recordId)}`;
}

export function storyEventPath(
  projectId: string,
  eventId: string,
  opts?: { draft?: string | null },
): string {
  const base = `/projects/${encodeURIComponent(projectId)}/world/events`;
  const query = new URLSearchParams();
  query.set("event", eventId);
  if (opts?.draft && opts.draft !== "all") query.set("draft", opts.draft);
  return `${base}?${query.toString()}`;
}

/** Live editor for the current tip — never a historical pinned revision. */
export function editCurrentManuscriptHref(
  projectId: string,
  recordId: string,
  opts?: { edit?: boolean; returnPath?: string | null; hash?: string },
): string {
  const url = new URL(manuscriptRecordPath(projectId, recordId), "http://local");
  if (opts?.edit) url.searchParams.set("edit", "1");
  if (opts?.returnPath) url.searchParams.set("canvas", opts.returnPath);
  const hash = opts?.hash?.startsWith("#") ? opts.hash : opts?.hash ? `#${opts.hash}` : "";
  return `${url.pathname}${url.search}${hash}`;
}

/**
 * Open the pinned source revision in History/Compare.
 * Does not open the live tip when the pin is historical — callers must offer
 * Edit current separately.
 */
export function pinnedEvidenceHref(
  projectId: string,
  sourceRecordId: string,
  revisionNumber: number,
  opts?: { returnPath?: string | null },
): string {
  const rev = Math.max(1, Math.floor(revisionNumber));
  const url = new URL(manuscriptRecordPath(projectId, sourceRecordId), "http://local");
  url.searchParams.set("from", String(Math.max(1, rev - 1)));
  url.searchParams.set("to", String(rev));
  if (opts?.returnPath) url.searchParams.set("canvas", opts.returnPath);
  return `${url.pathname}${url.search}#compare`;
}

export function isHistoricalPin(revisionNumber: number, currentRevision: number | null | undefined): boolean {
  if (currentRevision == null) return true;
  return revisionNumber < currentRevision;
}

export function openManuscriptLabel(kind: ManuscriptKind | string | null | undefined, openScene: string, openChapter: string): string {
  return kind === "manuscript_chapter" ? openChapter : openScene;
}
