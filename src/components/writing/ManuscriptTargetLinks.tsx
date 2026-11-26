import Link from "next/link";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { WRITE, WORLD } from "@/ui/labels";
import {
  editCurrentManuscriptHref,
  openManuscriptLabel,
  pinnedEvidenceHref,
  storyEventPath,
  type ManuscriptKind,
} from "@/writing/manuscriptNav";
import { withCanvasReturn } from "@/world/canvasReturn";

/** Scene or chapter title as a real link, plus an explicit Open action when helpful. */
export function ManuscriptRecordLinks({
  projectId,
  recordId,
  title,
  kind = "manuscript_scene",
  unavailable = false,
  unavailableReason,
  returnPath = null,
  showOpenAction = true,
  className,
}: {
  projectId: string;
  recordId: string;
  title: string;
  kind?: ManuscriptKind | string;
  unavailable?: boolean;
  unavailableReason?: string;
  returnPath?: string | null;
  showOpenAction?: boolean;
  className?: string;
}) {
  if (unavailable) {
    return (
      <span className={className}>
        <span className="context-item-title">{title}</span>
        <span className="small muted"> — {unavailableReason ?? WORLD.pinUnavailable}</span>
      </span>
    );
  }
  const path = `/projects/${encodeURIComponent(projectId)}/records/${encodeURIComponent(recordId)}`;
  const href = returnPath ? withCanvasReturn(path, returnPath) : path;
  const openLabel = openManuscriptLabel(kind, WORLD.openSceneInWrite, WORLD.openChapterInWrite);
  return (
    <span className={className} style={{ display: "inline-flex", flexWrap: "wrap", gap: "0.35rem", alignItems: "baseline" }}>
      <Link href={href} className="context-item-title">
        {title}
      </Link>
      {showOpenAction ? (
        <ButtonLink href={href} variant="secondary" size="sm">
          {openLabel}
          <span className="sr-only"> {title}</span>
        </ButtonLink>
      ) : null}
    </span>
  );
}

/**
 * Pinned evidence: open the historical revision in Compare.
 * Edit current is separate and never substitutes live tip text for the pin.
 */
export function PinnedEvidenceLinks({
  projectId,
  sourceRecordId,
  sourceTitle,
  revisionNumber,
  currentRevision = null,
  kind = "manuscript_scene",
  unavailable = false,
  unavailableReason,
  returnPath = null,
  className,
}: {
  projectId: string;
  sourceRecordId: string;
  sourceTitle: string;
  revisionNumber: number;
  currentRevision?: number | null;
  kind?: ManuscriptKind | string;
  unavailable?: boolean;
  unavailableReason?: string;
  returnPath?: string | null;
  className?: string;
}) {
  if (unavailable) {
    return (
      <span className={className}>
        <span className="context-item-title">{sourceTitle}</span>
        <span className="small muted"> — {unavailableReason ?? WRITE.evidenceSourceUnavailable}</span>
      </span>
    );
  }
  const pinnedHref = pinnedEvidenceHref(projectId, sourceRecordId, revisionNumber, { returnPath });
  const currentHref = editCurrentManuscriptHref(projectId, sourceRecordId, {
    returnPath,
  });
  const historical = currentRevision == null || revisionNumber < currentRevision;
  const editLabel =
    kind === "manuscript_chapter" ? WRITE.editCurrentChapter : WRITE.editCurrentScene;
  return (
    <span className={className} style={{ display: "inline-flex", flexWrap: "wrap", gap: "0.35rem", alignItems: "baseline" }}>
      <Link href={pinnedHref} className="context-item-title">
        {sourceTitle}
      </Link>
      <span className="small muted">
        {WRITE.pinnedEvidenceRev(revisionNumber)}
        {historical ? ` · ${WRITE.historicalEvidence}` : ""}
      </span>
      <ButtonLink href={pinnedHref} variant="secondary" size="sm">
        {WRITE.openPinnedEvidence}
        <span className="sr-only"> {sourceTitle}</span>
      </ButtonLink>
      {historical ? (
        <ButtonLink href={currentHref} variant="secondary" size="sm">
          {editLabel}
          <span className="sr-only"> {sourceTitle}</span>
        </ButtonLink>
      ) : null}
    </span>
  );
}

/** Story-time event link plus a separate Edit time anchor action on the manuscript. */
export function StoryEventNavLinks({
  projectId,
  eventId,
  eventTitle,
  unavailable = false,
  unavailableReason,
  draft = null,
  manuscriptRecordId = null,
  returnPath = null,
  className,
}: {
  projectId: string;
  eventId: string | null;
  eventTitle: string;
  unavailable?: boolean;
  unavailableReason?: string;
  draft?: string | null;
  manuscriptRecordId?: string | null;
  returnPath?: string | null;
  className?: string;
}) {
  if (unavailable || !eventId) {
    return (
      <span className={className}>
        <span className="context-item-title">{eventTitle}</span>
        {unavailable || !eventId ? (
          <span className="small muted"> — {unavailableReason ?? WRITE.storyEventUnavailable}</span>
        ) : null}
      </span>
    );
  }
  const eventHref = storyEventPath(projectId, eventId, { draft });
  const anchorHref = manuscriptRecordId
    ? editCurrentManuscriptHref(projectId, manuscriptRecordId, {
        returnPath,
        hash: "story-time-set",
      })
    : null;
  return (
    <span className={className} style={{ display: "inline-flex", flexWrap: "wrap", gap: "0.35rem", alignItems: "baseline" }}>
      <Link href={eventHref}>{eventTitle}</Link>
      {anchorHref ? (
        <ButtonLink href={anchorHref} variant="secondary" size="sm">
          {WRITE.editTimeAnchor}
        </ButtonLink>
      ) : null}
    </span>
  );
}
