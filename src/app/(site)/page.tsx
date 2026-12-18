import { cookies } from "next/headers";
import { LibraryHome, type LibraryWorkspace } from "@/components/library/LibraryHome";
import { PROJECT_COOKIE } from "@/components/shell/preferences";
import { resolveWriteDraftId } from "@/server/draftSelection";
import { getDb } from "@/server/db";
import { WRITE_DRAFT_COOKIE } from "@/components/shell/preferences";
import { listProjectCoverHashes } from "@/server/services/coverService";
import { listManuscriptDrafts } from "@/server/services/draftService";
import { listProjectSummaries, listWorkspacesWithProjects } from "@/server/services/projectService";
import { readLibrarySeries, readProjectSeriesContext } from "@/server/services/seriesWorkspaceService";
import { countTrashedWorkspaces } from "@/server/services/trashService";
import { buildWritingProgress } from "@/server/services/writingProgressService";
import { manuscriptEyebrow, pickFeaturedProject } from "@/ui/library";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = getDb();
  const cookieStore = await cookies();
  const selectedId = cookieStore.get(PROJECT_COOKIE)?.value ?? null;
  const [workspaces, summaries, trashedWorkspaces, seriesRead] = await Promise.all([
    listWorkspacesWithProjects(db),
    listProjectSummaries(db),
    countTrashedWorkspaces(db),
    readLibrarySeries(db),
  ]);
  const counts = new Map(summaries.map((summary) => [summary.id, summary]));
  const coverHashes = await listProjectCoverHashes(
    db,
    workspaces.flatMap((workspace) => workspace.projects.map((project) => project.id)),
  );
  const seriesByWorkspace = new Map(
    seriesRead.status === "ready" ? seriesRead.workspaces.map((workspace) => [workspace.workspaceId, workspace]) : [],
  );
  const library: LibraryWorkspace[] = [];
  for (const workspace of workspaces) {
    const grouped = seriesByWorkspace.get(workspace.id);
    const memberMeta = new Map(
      grouped?.series.flatMap((series) => series.members.map((member) => [member.id, member] as const)) ?? [],
    );
    const projects = [];
    for (const project of workspace.projects) {
      const summary = counts.get(project.id);
      const member = memberMeta.get(project.id);
      const context =
        seriesRead.status === "ready"
          ? await readProjectSeriesContext(db, { ...project, workspace: { name: workspace.name } })
          : null;
      projects.push({
        id: project.id,
        title: project.title,
        seriesName: project.seriesName,
        bookName: project.bookName,
        seriesPosition: member?.seriesPosition ?? null,
        member: Boolean(member),
        eyebrow: context?.eyebrow ?? manuscriptEyebrow(project.seriesName, workspace.name),
        chapterCount: summary ? summary.chapterCount : null,
        manuscriptWords: summary ? summary.manuscriptWords : null,
        coverHash: coverHashes.get(project.id) ?? null,
      });
    }
    library.push({
      id: workspace.id,
      name: workspace.name,
      projects,
      series:
        grouped?.series.map((series) => ({
          id: series.id,
          name: series.name,
          href: series.href,
          memberIds: series.members.map((member) => member.id),
        })) ?? [],
      standaloneIds: grouped?.standaloneIds ?? workspace.projects.map((project) => project.id),
      seriesUnavailable: seriesRead.status === "unavailable",
      seriesReady: seriesRead.status === "ready",
    });
  }

  const featured = pickFeaturedProject(
    library.flatMap((workspace) =>
      workspace.projects.map((project) => ({
        ...project,
        workspaceId: workspace.id,
        workspaceName: workspace.name,
      })),
    ),
    selectedId,
  );
  let featuredProgress = null;
  if (featured) {
    const drafts = await listManuscriptDrafts(db, featured.id);
    const draftId = resolveWriteDraftId(drafts, cookieStore.get(WRITE_DRAFT_COOKIE)?.value);
    featuredProgress = await buildWritingProgress(db, {
      projectId: featured.id,
      hasDrafts: drafts.length > 0,
      draftId,
      sessionSince: null,
    });
  }

  return (
    <LibraryHome
      workspaces={library}
      selectedId={selectedId}
      trashedWorkspaces={trashedWorkspaces}
      featuredProgress={featuredProgress}
    />
  );
}
