import { ButtonLink } from "@/components/ui/Atoms/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import type { SeriesOrderMember } from "@/server/services/seriesOrderService";
import { SERIES_MAPPING, SERIES_ORDER } from "@/ui/labels";
import { SeriesOrderControls } from "./SeriesOrderControls";

function positionText(member: SeriesOrderMember): string {
  if (member.kind === "unpositioned") return SERIES_MAPPING.positionUnset;
  if (member.kind === "valid" && member.seriesPosition != null) return SERIES_MAPPING.positionSet(member.seriesPosition);
  return SERIES_MAPPING.positionInvalid(member.seriesPosition ?? 0);
}

export function SeriesBookList({
  workspaceId,
  seriesId,
  members,
}: {
  workspaceId: string;
  seriesId: string;
  members: SeriesOrderMember[];
}) {
  if (members.length === 0) return <EmptyState>{SERIES_ORDER.empty}</EmptyState>;

  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {members.map((member) => (
        <li
          key={member.projectId}
          tabIndex={-1}
          data-series-order-row={member.projectId}
          className="flex min-w-0 flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3"
        >
          <p className="m-0 font-medium text-[var(--color-text)]">{member.title}</p>
          {member.bookName ? (
            <p className="m-0 text-sm text-[var(--color-text-muted)]">
              {SERIES_MAPPING.designation}: {member.bookName}
            </p>
          ) : (
            <p className="m-0 text-sm text-[var(--color-text-muted)]">{SERIES_MAPPING.designationUnset}</p>
          )}
          <p className="m-0 text-sm text-[var(--color-text)]">{positionText(member)}</p>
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
              href={`/projects/${encodeURIComponent(member.projectId)}/upgrade`}
              variant="secondary"
              size="sm"
              aria-label={SERIES_ORDER.designationLabel(member.title)}
            >
              {SERIES_ORDER.designation}
            </ButtonLink>
          </p>
        </li>
      ))}
    </ul>
  );
}
