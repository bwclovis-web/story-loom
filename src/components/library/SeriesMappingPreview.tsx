import Link from "next/link";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { EmptyState } from "@/components/ui/EmptyState";
import { HelpHint } from "@/components/HelpHint";
import type {
  LegacySeriesMappingPreview,
  MappingAmbiguityKind,
  MappingGroupView,
  MappingMemberView,
} from "@/domain/seriesMappingPreview";
import type { ConfirmedSeriesView } from "@/server/services/seriesMappingApplyService";
import { applySeriesMappingFormAction } from "@/app/(site)/workspaces/[workspaceId]/series-mapping/actions";
import { SERIES_MAPPING } from "@/ui/labels";

export function SeriesMappingPreview({
  preview,
  workspaceName,
  workspaceTrashed = false,
  schemaReady = false,
  confirmed = [],
  result = null,
}: {
  preview: LegacySeriesMappingPreview;
  workspaceName: string;
  workspaceTrashed?: boolean;
  schemaReady?: boolean;
  confirmed?: ConfirmedSeriesView[];
  result?: string | null;
}) {
  const memberCount = preview.proposedGroups.reduce((sum, group) => sum + group.proposedMembers.length, 0);
  const membershipSaved = confirmed.length > 0;
  return (
    <div className="series-mapping">
      <p className="muted">{SERIES_MAPPING.workspaceLine(workspaceName)}</p>
      {workspaceTrashed ? <Banner tone="warn">{SERIES_MAPPING.workspaceInTrash}</Banner> : null}
      <ResultBanner result={result} />
      {schemaReady ? (
        <Banner tone="info">{membershipSaved ? SERIES_MAPPING.confirmedStatus : SERIES_MAPPING.readyToConfirm}</Banner>
      ) : (
        <Banner tone="warn">{SERIES_MAPPING.applyUnavailable}</Banner>
      )}
      <p>{membershipSaved ? SERIES_MAPPING.leadConfirmed : SERIES_MAPPING.lead}</p>
      <HelpHint anchor="series-mapping-preview" topic="the series mapping preview">
        Similar names stay separate. Confirming a mapping creates series membership and does not change the stored series name.
      </HelpHint>

      <section className="panel" aria-labelledby="proposed-series">
        <h2 id="proposed-series">{SERIES_MAPPING.proposedHeading}</h2>
        {preview.proposedGroups.length === 0 ? (
          <EmptyState>{SERIES_MAPPING.proposedEmpty}</EmptyState>
        ) : (
          <ul className="series-mapping-groups">
            {preview.proposedGroups.map((group) => (
              <li key={group.seriesName}>
                <GroupHeading group={group} />
                <MemberList members={group.proposedMembers} />
                {group.inactiveMembers.length > 0 ? (
                  <p className="small">{SERIES_MAPPING.inactiveInGroup(group.inactiveMembers.length)}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel" aria-labelledby="standalone-projects">
        <h2 id="standalone-projects">{SERIES_MAPPING.standaloneHeading}</h2>
        <p className="small muted">{SERIES_MAPPING.standaloneNote}</p>
        {preview.standalone.length === 0 ? (
          <EmptyState>{SERIES_MAPPING.standaloneEmpty}</EmptyState>
        ) : (
          <MemberList members={preview.standalone} />
        )}
      </section>

      <section className="panel" aria-labelledby="ambiguous-names">
        <h2 id="ambiguous-names">{SERIES_MAPPING.ambiguousHeading}</h2>
        <p className="small muted">{SERIES_MAPPING.ambiguousNote}</p>
        {preview.ambiguities.length === 0 ? (
          <EmptyState>{SERIES_MAPPING.ambiguousEmpty}</EmptyState>
        ) : (
          <ul className="series-mapping-groups">
            {preview.ambiguities.map((ambiguity) => (
              <li key={ambiguity.id}>
                <p>{ambiguityLabel(ambiguity.kind)}</p>
                <ul>
                  {ambiguity.seriesNames.map((name) => (
                    <li key={name}>
                      <code className="series-mapping-name">{name}</code>
                    </li>
                  ))}
                </ul>
                <p className="small">
                  {ambiguity.projectIds.map((id) => SERIES_MAPPING.projectId(id)).join(", ")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <InactiveSection preview={preview} />

      <ConfirmedSection confirmed={confirmed} />

      {schemaReady && preview.proposedGroups.length > 0 ? (
        <form action={applySeriesMappingFormAction} className="series-mapping-apply">
          <p id="series-mapping-impact">
            {SERIES_MAPPING.impact(
              preview.proposedGroups.length,
              memberCount,
              preview.standalone.length,
              preview.ambiguities.length,
            )}
          </p>
          <input type="hidden" name="workspaceId" value={preview.workspaceId} />
          <input type="hidden" name="previewToken" value={preview.previewToken} />
          <Checkbox name="confirm" value="yes" required label={SERIES_MAPPING.confirmLabel} />
          <Button type="submit" aria-describedby="series-mapping-impact">
            {SERIES_MAPPING.confirmApply}
          </Button>
        </form>
      ) : (
        <div className="series-mapping-apply">
          <Button type="button" variant="secondary" disabled aria-describedby="series-mapping-apply-note">
            {SERIES_MAPPING.applyDisabled}
          </Button>
          <p id="series-mapping-apply-note" className="small muted">
            {schemaReady ? SERIES_MAPPING.proposedEmpty : SERIES_MAPPING.applyUnavailable}
          </p>
        </div>
      )}
    </div>
  );
}

function ResultBanner({ result }: { result: string | null }) {
  if (!result) return null;
  if (result === "applied") return <Banner tone="ok">{SERIES_MAPPING.resultApplied}</Banner>;
  if (result === "already") return <Banner tone="info">{SERIES_MAPPING.resultAlready}</Banner>;
  if (result === "STALE_PREVIEW") return <Banner tone="warn">{SERIES_MAPPING.resultStale}</Banner>;
  if (result === "SERIES_SCHEMA_REQUIRED") return <Banner tone="error">{SERIES_MAPPING.resultSchema}</Banner>;
  if (result === "DUPLICATE_TARGET") return <Banner tone="error">{SERIES_MAPPING.resultDuplicate}</Banner>;
  if (result === "SCOPE_VIOLATION") return <Banner tone="error">{SERIES_MAPPING.resultScope}</Banner>;
  return <Banner tone="error">{SERIES_MAPPING.resultRejected}</Banner>;
}

function ConfirmedSection({ confirmed }: { confirmed: ConfirmedSeriesView[] }) {
  if (confirmed.length === 0) return null;
  return (
    <section className="panel" aria-labelledby="confirmed-series">
      <h2 id="confirmed-series">{SERIES_MAPPING.confirmedHeading}</h2>
      <ul className="series-mapping-groups">
        {confirmed.map((series) => (
          <li key={series.id}>
            <h3 className="series-mapping-name">{series.name}</h3>
            <p className="small">{SERIES_MAPPING.seriesId(series.id)}</p>
            {series.memberships.length === 0 ? (
              <p className="small">{SERIES_MAPPING.proposedEmpty}</p>
            ) : (
              <ul>
                {series.memberships.map((membership) => (
                  <li key={membership.projectId}>
                    <span className="small">{SERIES_MAPPING.projectId(membership.projectId)}</span>
                    {" "}
                    <span className="small">
                      {membership.seriesPosition == null
                        ? SERIES_MAPPING.positionUnset
                        : membership.seriesPosition >= 1
                          ? SERIES_MAPPING.positionSet(membership.seriesPosition)
                          : SERIES_MAPPING.positionInvalid(membership.seriesPosition)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function InactiveSection({ preview }: { preview: LegacySeriesMappingPreview }) {
  const inactiveGroups = preview.inactiveGroups;
  const inactiveStandalone = preview.inactiveStandalone;
  const nestedInactive = preview.proposedGroups.some((group) => group.inactiveMembers.length > 0);
  const empty = !nestedInactive && inactiveGroups.length === 0 && inactiveStandalone.length === 0;

  return (
    <section className="panel" aria-labelledby="inactive-projects">
      <h2 id="inactive-projects">{SERIES_MAPPING.inactiveHeading}</h2>
      {empty ? <EmptyState>{SERIES_MAPPING.inactiveEmpty}</EmptyState> : null}
      {preview.proposedGroups
        .filter((group) => group.inactiveMembers.length > 0)
        .map((group) => (
          <div key={group.seriesName}>
            <h3 className="series-mapping-name">{group.seriesName}</h3>
            <MemberList members={group.inactiveMembers} />
          </div>
        ))}
      {inactiveGroups.length > 0 ? (
        <>
          <p className="small">{SERIES_MAPPING.inactiveGroupHeading}</p>
          <ul className="series-mapping-groups">
            {inactiveGroups.map((group) => (
              <li key={group.seriesName}>
                <GroupHeading group={group} />
                <MemberList members={group.inactiveMembers} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {inactiveStandalone.length > 0 ? (
        <>
          <p className="small">{SERIES_MAPPING.inactiveStandaloneHeading}</p>
          <MemberList members={inactiveStandalone} />
        </>
      ) : null}
    </section>
  );
}

function GroupHeading({ group }: { group: MappingGroupView }) {
  return (
    <>
      <h3 className="series-mapping-name">{group.seriesName}</h3>
      <p className="small muted">
        {SERIES_MAPPING.proposedCount(group.proposedMembers.length)}
        {". "}
        {SERIES_MAPPING.legacyOrder}
      </p>
    </>
  );
}

function MemberList({ members }: { members: MappingMemberView[] }) {
  return (
    <ul className="series-mapping-projects">
      {members.map((member) => (
        <li key={member.projectId} className="series-mapping-project">
          <MemberTitle member={member} />
          <span className="small">{SERIES_MAPPING.storedName}</span>
          {member.seriesName == null ? (
            <span>{SERIES_MAPPING.storedNameUnset}</span>
          ) : (
            <code className="series-mapping-name">{member.seriesName}</code>
          )}
          <span className="small">{SERIES_MAPPING.designation}</span>
          {member.bookName == null ? (
            <span>{SERIES_MAPPING.designationUnset}</span>
          ) : (
            <code className="series-mapping-name">{member.bookName}</code>
          )}
          <span className="small">{SERIES_MAPPING.revision(member.assignmentRevision)}</span>
          <span className="small series-mapping-name">{SERIES_MAPPING.projectId(member.projectId)}</span>
          {member.trashedAt ? <span className="series-mapping-status">{SERIES_MAPPING.inactiveMember}</span> : null}
        </li>
      ))}
    </ul>
  );
}

function MemberTitle({ member }: { member: MappingMemberView }) {
  if (member.trashedAt) {
    return (
      <>
        <span className="series-mapping-name">{member.title}</span>
        <Link href="/trash">
          {SERIES_MAPPING.viewInTrash}
          <span className="sr-only">, {member.title}</span>
        </Link>
      </>
    );
  }
  return (
    <Link href={`/projects/${encodeURIComponent(member.projectId)}`}>
      <span className="series-mapping-name">{member.title}</span>
      <span className="sr-only">
        , {SERIES_MAPPING.openProject}, {SERIES_MAPPING.projectId(member.projectId)}
      </span>
    </Link>
  );
}

function ambiguityLabel(kind: MappingAmbiguityKind): string {
  if (kind === "case") return SERIES_MAPPING.caseConflict;
  if (kind === "whitespace") return SERIES_MAPPING.whitespaceConflict;
  return SERIES_MAPPING.bothConflict;
}
