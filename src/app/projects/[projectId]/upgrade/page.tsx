import { ProjectPageHeader } from "@/components/library/ProjectPageHeader";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { HelpHint } from "@/components/HelpHint";
import { seriesConvertPath, seriesCreatePath } from "@/domain/seriesLifecycle";
import { seriesMappingPath } from "@/domain/seriesMappingPreview";
import { getDb } from "@/server/db";
import { getAssignmentSnapshot } from "@/server/services/assignmentService";
import { findProject } from "@/server/services/projectService";
import { readProjectSeriesContext } from "@/server/services/seriesWorkspaceService";
import { NAV, SERIES_LIFECYCLE, SERIES_MAPPING, UPGRADE } from "@/ui/labels";
import { UpgradeClient } from "./UpgradeClient";

export default async function UpgradeProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const db = getDb();
  const [initial, project] = await Promise.all([getAssignmentSnapshot(db, projectId), findProject(db, projectId)]);
  const seriesContext = project ? await readProjectSeriesContext(db, project) : null;
  return (
    <>
      <ProjectPageHeader projectId={projectId} title={NAV.upgradeProject} description={UPGRADE.lead} />
      <HelpHint anchor="upgrade-project" topic="upgrading a project">
        Assignments are optional metadata. A stored series name is a leftover label and does not join or leave a Series.
        Applying assignments does not change chapter text, revisions, images or links. Preview first; if the project
        changes, preview again before applying.
      </HelpHint>
      {project ? (
        <>
          <p className="hint">{UPGRADE.membershipManuscript}</p>
          <p className="hint">
            {seriesContext?.member && seriesContext.seriesName
              ? UPGRADE.membershipMember(seriesContext.seriesName)
              : UPGRADE.membershipStandalone}
          </p>
          <p className="hint">{SERIES_MAPPING.upgradeLead}</p>
          <p className="hint">{UPGRADE.unshareIntegrity}</p>
          <p className="row">
            <ButtonLink href={seriesMappingPath(project.workspaceId)} variant="secondary">
              {SERIES_MAPPING.open}
            </ButtonLink>
            {seriesContext?.member && seriesContext.seriesHref ? (
              <ButtonLink href={seriesContext.seriesHref} variant="secondary">
                {UPGRADE.openSeries}
              </ButtonLink>
            ) : (
              <>
                <ButtonLink href={seriesCreatePath(project.workspaceId)} variant="secondary">
                  {SERIES_LIFECYCLE.create}
                </ButtonLink>
                <ButtonLink href={seriesConvertPath(project.workspaceId, project.id)} variant="secondary">
                  {SERIES_LIFECYCLE.convert}
                </ButtonLink>
              </>
            )}
          </p>
        </>
      ) : null}
      <UpgradeClient projectId={projectId} initial={initial} />
    </>
  );
}
