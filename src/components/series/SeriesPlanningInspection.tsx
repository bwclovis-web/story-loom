import { HelpHint } from "@/components/HelpHint";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  projectWeaveGridHref,
  projectWeaveHref,
  visibleDesignation,
} from "@/domain/seriesWorkspace";
import { classifySeriesPosition } from "@/domain/seriesOrder";
import type { Db } from "@/server/db";
import {
  readSeriesPlanningInspection,
  type SeriesMemberPlanInspection,
} from "@/server/services/seriesPlanningInspectionService";
import type { SeriesOrderMember } from "@/server/services/seriesOrderService";
import { SERIES_MAPPING, SERIES_PLANNING } from "@/ui/labels";

function positionText(member: Pick<SeriesOrderMember, "seriesPosition" | "kind">): string {
  const kind = member.kind ?? classifySeriesPosition(member.seriesPosition);
  if (kind === "unpositioned") return SERIES_MAPPING.positionUnset;
  if (kind === "valid" && member.seriesPosition != null) {
    return SERIES_MAPPING.positionSet(member.seriesPosition);
  }
  return SERIES_MAPPING.positionInvalid(member.seriesPosition ?? 0);
}

function MemberGrids({ member }: { member: SeriesMemberPlanInspection }) {
  if (member.grids.length === 0) {
    return (
      <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-3">
        <EmptyState>{SERIES_PLANNING.emptyBook}</EmptyState>
        <p className="m-0">
          <ButtonLink
            href={projectWeaveHref(member.projectId)}
            variant="secondary"
            size="sm"
            aria-label={SERIES_PLANNING.openWeaveLabel(member.title)}
          >
            {SERIES_PLANNING.openWeave}
          </ButtonLink>
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-sm text-[var(--color-text-muted)]">
        {SERIES_PLANNING.beatCount(member.listedBeatCount)}
      </p>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {member.grids.map((grid) => (
          <li
            key={grid.id}
            className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2"
          >
            <div className="min-w-0">
              <p className="m-0 font-medium text-[var(--color-text)]">{grid.title}</p>
              <p className="m-0 text-sm text-[var(--color-text-muted)]">
                {grid.viewLabel}
                {grid.beatCount > 0 ? ` · ${SERIES_PLANNING.beatCount(grid.beatCount)}` : null}
              </p>
            </div>
            <ButtonLink
              href={projectWeaveGridHref(member.projectId, grid.id)}
              variant="secondary"
              size="sm"
              aria-label={SERIES_PLANNING.openGridLabel(member.title, grid.title)}
            >
              {SERIES_PLANNING.openGrid}
            </ButtonLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function SeriesPlanningInspection({
  db,
  members,
}: {
  db: Db;
  members: Pick<SeriesOrderMember, "projectId" | "title" | "bookName" | "seriesPosition" | "kind">[];
}) {
  const books = await readSeriesPlanningInspection(db, members);

  return (
    <section aria-labelledby="series-plan-inspection">
      <h2 id="series-plan-inspection">{SERIES_PLANNING.heading}</h2>
      <p className="muted">{SERIES_PLANNING.lead}</p>
      <HelpHint anchor="series-plan-inspection" topic="series plan inspection">
        {SERIES_PLANNING.lead}
      </HelpHint>
      {books.length === 0 ? (
        <EmptyState>{SERIES_PLANNING.emptySeries}</EmptyState>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-4 p-0">
          {books.map((member) => {
            const designation = visibleDesignation(member.title, member.bookName);
            return (
              <li
                key={member.projectId}
                className="flex min-w-0 flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3"
              >
                <div className="min-w-0">
                  <p className="m-0 font-medium text-[var(--color-text)]">{member.title}</p>
                  {designation ? (
                    <p className="m-0 text-sm text-[var(--color-text-muted)]">
                      {SERIES_MAPPING.designation}: {designation}
                    </p>
                  ) : member.bookName ? null : (
                    <p className="m-0 text-sm text-[var(--color-text-muted)]">
                      {SERIES_MAPPING.designationUnset}
                    </p>
                  )}
                  <p className="m-0 text-sm text-[var(--color-text)]">{positionText(member)}</p>
                </div>
                <div>
                  <h3 className="m-0 text-sm font-medium text-[var(--color-text)]">{SERIES_PLANNING.gridsHeading}</h3>
                  <MemberGrids member={member} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}