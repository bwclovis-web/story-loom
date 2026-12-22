import { notFound } from "next/navigation";
import { ProjectPageHeader } from "@/components/library/ProjectPageHeader";
import { getDb } from "@/server/db";
import { findProject } from "@/server/services/projectService";
import { inspectCharacterWorldPlanning } from "@/server/services/characterWorldPlanningInspectionService";
import { SHELL, WEAVE } from "@/ui/labels";
import { CharacterWorldPlanningInspection } from "./CharacterWorldPlanningInspection";

export const dynamic = "force-dynamic";

export default async function CharacterWorldPlanningPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const db = getDb();
  const project = await findProject(db, projectId);
  if (!project) notFound();
  const inspection = await inspectCharacterWorldPlanning(db, projectId);
  const base = `/projects/${encodeURIComponent(projectId)}`;

  return (
    <>
      <ProjectPageHeader
        projectId={projectId}
        title={WEAVE.characterWorldInspectionHeading}
        crumbs={[
          { href: `${base}/plan`, label: SHELL.plan },
          { label: WEAVE.characterWorldInspectionHeading, current: true },
        ]}
      />
      <CharacterWorldPlanningInspection inspection={inspection} />
    </>
  );
}
