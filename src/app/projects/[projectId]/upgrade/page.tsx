import { ProjectPageHeader } from "@/components/library/ProjectPageHeader";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { HelpHint } from "@/components/HelpHint";
import { seriesMappingPath } from "@/domain/seriesMappingPreview";
import { getDb } from "@/server/db";
import { getAssignmentSnapshot } from "@/server/services/assignmentService";
import { findProject } from "@/server/services/projectService";
import { NAV, SERIES_MAPPING, UPGRADE } from "@/ui/labels";
import { UpgradeClient } from "./UpgradeClient";

export default async function UpgradeProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const db = getDb();
  const [initial, project] = await Promise.all([getAssignmentSnapshot(db, projectId), findProject(db, projectId)]);
  return (
    <>
      <ProjectPageHeader projectId={projectId} title={NAV.upgradeProject} description={UPGRADE.lead} />
      <HelpHint anchor="upgrade-project" topic="upgrading a project">
        Assignments are optional metadata. Applying them does not change chapter text, revisions, images or links.
        Preview first; if the project changes, preview again before applying.
      </HelpHint>
      {project ? (
        <>
          <p className="hint">{SERIES_MAPPING.upgradeLead}</p>
          <p>
            <ButtonLink href={seriesMappingPath(project.workspaceId)} variant="secondary">
              {SERIES_MAPPING.open}
            </ButtonLink>
          </p>
        </>
      ) : null}
      <UpgradeClient projectId={projectId} initial={initial} />
    </>
  );
}
