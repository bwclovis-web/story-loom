import { BookCover } from "@/components/library/BookCover";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  projectAssistantHref,
  projectUpgradeHref,
  projectWeaveHref,
  projectWorldHref,
  projectWriteHref,
  visibleDesignation,
} from "@/domain/seriesWorkspace";
import type { SeriesOrderMember } from "@/server/services/seriesOrderService";
import { SERIES_MAPPING, SERIES_ORDER, SERIES_WORKSPACE, SHELL } from "@/ui/labels";
import { formatWordCount } from "@/writing/wordCount";
import { SeriesOrderControls } from "./SeriesOrderControls";

export interface SeriesBookListMember extends SeriesOrderMember {
  chapterCount?: number | null;
  manuscriptWords?: number | null;
  coverHash?: string | null;
}

function positionText(member: SeriesOrderMember): string {
  if (member.kind === "unpositioned") return SERIES_MAPPING.positionUnset;
  if (member.kind === "valid" && member.seriesPosition != null) return SERIES_MAPPING.positionSet(member.seriesPosition);
  return SERIES_MAPPING.positionInvalid(member.seriesPosition ?? 0);
}

function coverSrc(member: SeriesBookListMember): string | null {
  if (!member.coverHash) return null;
  return `/projects/${encodeURIComponent(member.projectId)}/cover?v=${member.coverHash}`;
}

function metaText(member: SeriesBookListMember): string | null {
  const parts: string[] = [];
  if (member.chapterCount != null) parts.push(SHELL.chapters(member.chapterCount));
  if (member.manuscriptWords != null) parts.push(formatWordCount(member.manuscriptWords));
  return parts.length ? parts.join(" · ") : null;
}

export function SeriesBookList({
  workspaceId,
  seriesId,
  members,
}: {
  workspaceId: string;
  seriesId: string;
  members: SeriesBookListMember[];
}) {
  if (members.length === 0) return <EmptyState>{SERIES_ORDER.empty}</EmptyState>;

  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {members.map((member) => {
        const designation = visibleDesignation(member.title, member.bookName);
        const meta = metaText(member);
        return (
          <li
            key={member.projectId}
            tabIndex={-1}
            data-series-order-row={member.projectId}
            className="flex min-w-0 flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3"
          >
            <div className="flex min-w-0 items-start gap-3">
              <BookCover
                projectId={member.projectId}
                title={member.title}
                eyebrow={designation}
                size="mini"
                coverSrc={coverSrc(member)}
              />
              <div className="min-w-0 flex-1">
                <p className="m-0 font-medium text-[var(--color-text)]">{member.title}</p>
                {designation ? (
                  <p className="m-0 text-sm text-[var(--color-text-muted)]">
                    {SERIES_MAPPING.designation}: {designation}
                  </p>
                ) : member.bookName ? null : (
                  <p className="m-0 text-sm text-[var(--color-text-muted)]">{SERIES_MAPPING.designationUnset}</p>
                )}
                <p className="m-0 text-sm text-[var(--color-text)]">{positionText(member)}</p>
                {meta ? <p className="m-0 text-sm text-[var(--color-text-muted)]">{meta}</p> : null}
              </div>
            </div>
            <p className="m-0 flex flex-wrap gap-2">
              <ButtonLink href={projectWriteHref(member.projectId)} variant="secondary" size="sm" aria-label={SERIES_WORKSPACE.openWrite(member.title)}>
                {SERIES_WORKSPACE.write}
              </ButtonLink>
              <ButtonLink href={projectWeaveHref(member.projectId)} variant="secondary" size="sm" aria-label={SERIES_WORKSPACE.openWeave(member.title)}>
                {SERIES_WORKSPACE.weave}
              </ButtonLink>
              <ButtonLink href={projectWorldHref(member.projectId)} variant="secondary" size="sm" aria-label={SERIES_WORKSPACE.openWorld(member.title)}>
                {SERIES_WORKSPACE.world}
              </ButtonLink>
              <ButtonLink
                href={projectAssistantHref(member.projectId)}
                variant="secondary"
                size="sm"
                aria-label={SERIES_WORKSPACE.openAssistant(member.title)}
              >
                {SERIES_WORKSPACE.assistant}
              </ButtonLink>
            </p>
            <SeriesOrderControls
              workspaceId={workspaceId}
              seriesId={seriesId}
              projectId={member.projectId}
              title={member.title}
              seriesPosition={member.seriesPosition}
              kind={member.kind}
              canMoveEarlier={member.canMoveEarlier}
              canMoveLater={member.canMoveLater}
            />
            <p className="m-0">
              <ButtonLink
                href={projectUpgradeHref(member.projectId)}
                variant="secondary"
                size="sm"
                aria-label={SERIES_ORDER.designationLabel(member.title)}
              >
                {SERIES_ORDER.designation}
              </ButtonLink>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
