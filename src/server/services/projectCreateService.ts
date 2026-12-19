import {
  landingPathForStart,
  resolveProjectStart,
  type ProjectStartId,
} from "@/domain/projectStarts";
import type { Db } from "@/server/db";
import { createProject } from "@/server/services/projectService";
import {
  applyProjectTemplate,
  type AppliedProjectTemplate,
} from "@/server/services/projectTemplateService";

export type CreatedProjectFromStart = {
  projectId: string;
  start: ProjectStartId;
  landingPath: string;
  template: AppliedProjectTemplate | null;
};

/**
 * Library create. World-first and planning-first write only the Project row.
 * Manuscript-first keeps the existing template scaffolds and Write landing.
 */
export async function createProjectFromStart(
  db: Db,
  input: {
    workspaceId: string;
    title: string;
    start?: string | null;
    template?: string | null;
  },
): Promise<CreatedProjectFromStart> {
  const start = resolveProjectStart(input.start);
  const project = await createProject(db, {
    workspaceId: input.workspaceId,
    title: input.title,
  });

  const template =
    start === "manuscript" ? await applyProjectTemplate(db, project.id, input.template) : null;

  return {
    projectId: project.id,
    start,
    landingPath: landingPathForStart(project.id, start),
    template,
  };
}
