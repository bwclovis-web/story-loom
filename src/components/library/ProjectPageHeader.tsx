import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { DesignationLine } from "@/components/series/DesignationLine";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/ui/Breadcrumbs";
import { getDb } from "@/server/db";
import { listProjectCoverHashes } from "@/server/services/coverService";
import { findProject } from "@/server/services/projectService";
import { readProjectSeriesContext } from "@/server/services/seriesWorkspaceService";
import { WORLD } from "@/ui/labels";
import { LandingHeader } from "./LandingHeader";

/**
 * Server header for any project page. Loads the book cover and series line,
 * then renders `LandingHeader`. Change `title`. Pass `crumbs` on nested pages.
 */
export async function ProjectPageHeader({
  projectId,
  title,
  description,
  gettingStarted,
  actions,
  crumbs,
}: {
  projectId: string;
  title: ReactNode;
  description?: ReactNode;
  gettingStarted?: ReactNode;
  actions?: ReactNode;
  crumbs?: BreadcrumbItem[];
}) {
  const db = getDb();
  const project = await findProject(db, projectId);
  if (!project) notFound();
  const [coverHash, context] = await Promise.all([
    listProjectCoverHashes(db, [projectId]).then((hashes) => hashes.get(projectId) ?? null),
    readProjectSeriesContext(db, project),
  ]);
  const base = `/projects/${encodeURIComponent(projectId)}`;
  const trail =
    crumbs?.length && context.seriesHref && context.seriesName
      ? [{ href: context.seriesHref, label: context.seriesName }, ...crumbs]
      : crumbs;
  return (
    <LandingHeader
      projectId={projectId}
      title={title}
      coverTitle={project.title}
      eyebrow={context.eyebrow}
      eyebrowHref={context.seriesHref}
      contextLine={
        <DesignationLine
          title={project.title}
          bookName={project.bookName}
          seriesPosition={context.seriesPosition}
          member={context.member}
        />
      }
      coverSrc={coverHash ? `${base}/cover?v=${coverHash}` : null}
      description={description}
      gettingStarted={gettingStarted}
      actions={actions}
      breadcrumbs={trail?.length ? <Breadcrumbs label={WORLD.breadcrumb} items={trail} /> : null}
    />
  );
}
