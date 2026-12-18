import { classifySeriesPosition, compareSeriesOrderFallback, seriesOrderPath } from "@/domain/seriesOrder";
import { manuscriptEyebrow } from "@/ui/library";
import type { Db } from "../db";
import { listProjectCoverHashes } from "./coverService";
import { listProjectSummaries } from "./projectService";
import { seriesSchemaStatus } from "./seriesMappingApplyService";
import { readSeriesOrder, type SeriesOrderMember, type SeriesOrderReadResult } from "./seriesOrderService";
import { LIVE_PROJECT } from "./trashFilters";

/**
 * Read-only Series workspace presentation.
 *
 * Library grouping and project context follow confirmed live membership.
 * This module does not write positions, membership, or manuscript content.
 */

export interface LibrarySeriesMember {
  id: string;
  title: string;
  bookName: string | null;
  seriesPosition: number | null;
  chapterCount: number | null;
  manuscriptWords: number | null;
  coverHash: string | null;
}

export interface LibrarySeriesGroup {
  id: string;
  name: string;
  href: string;
  members: LibrarySeriesMember[];
}

export interface LibraryWorkspaceSeries {
  workspaceId: string;
  series: LibrarySeriesGroup[];
  standaloneIds: string[];
}

export type LibrarySeriesRead =
  | { status: "ready"; workspaces: LibraryWorkspaceSeries[] }
  | { status: "absent" }
  | { status: "unavailable"; message: string };

export interface ProjectSeriesContext {
  projectId: string;
  title: string;
  bookName: string | null;
  workspaceId: string;
  workspaceName: string;
  eyebrow: string;
  seriesId: string | null;
  seriesName: string | null;
  seriesHref: string | null;
  seriesPosition: number | null;
  member: boolean;
}

export interface SeriesWorkspaceMember extends SeriesOrderMember {
  chapterCount: number | null;
  manuscriptWords: number | null;
  coverHash: string | null;
}

export type SeriesWorkspaceRead =
  | {
      status: "ready";
      view: {
        workspaceId: string;
        workspaceName: string;
        seriesId: string;
        seriesName: string;
        members: SeriesWorkspaceMember[];
        omittedMemberships: number;
      };
    }
  | { status: "schema"; message: string };

function sortMembers<T extends { seriesPosition: number | null; bookName: string | null; title: string; id: string }>(
  members: T[],
): T[] {
  return [...members].sort((a, b) => {
    const rank = (value: number | null) => {
      const kind = classifySeriesPosition(value);
      return kind === "valid" ? 0 : kind === "unpositioned" ? 1 : 2;
    };
    const group = rank(a.seriesPosition) - rank(b.seriesPosition);
    if (group !== 0) return group;
    if (classifySeriesPosition(a.seriesPosition) === "valid" && classifySeriesPosition(b.seriesPosition) === "valid") {
      return (a.seriesPosition ?? 0) - (b.seriesPosition ?? 0);
    }
    return compareSeriesOrderFallback(
      { bookName: a.bookName, title: a.title, projectId: a.id },
      { bookName: b.bookName, title: b.title, projectId: b.id },
    );
  });
}

export async function readLibrarySeries(db: Db): Promise<LibrarySeriesRead> {
  const schema = await seriesSchemaStatus(db);
  if (schema.status === "absent") return { status: "absent" };
  if (schema.status !== "ready") return { status: "unavailable", message: schema.message };

  try {
    const [workspaces, summaries] = await Promise.all([
      db.workspace.findMany({
        where: { trashedAt: null },
        orderBy: { createdAt: "asc" },
        include: {
          projects: { where: { trashedAt: null }, orderBy: { createdAt: "asc" } },
        },
      }),
      listProjectSummaries(db),
    ]);
    const counts = new Map(summaries.map((summary) => [summary.id, summary]));
    const projectIds = workspaces.flatMap((workspace) => workspace.projects.map((project) => project.id));
    const covers = await listProjectCoverHashes(db, projectIds);
    const seriesRows = await db.series.findMany({
      where: { trashedAt: null, workspace: { trashedAt: null } },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      include: {
        memberships: {
          include: {
            project: { select: { id: true, title: true, bookName: true, trashedAt: true, workspaceId: true } },
          },
        },
      },
    });

    const result: LibraryWorkspaceSeries[] = workspaces.map((workspace) => {
      const liveProjects = new Map(workspace.projects.map((project) => [project.id, project]));
      const groups: LibrarySeriesGroup[] = [];
      const memberIds = new Set<string>();

      for (const series of seriesRows.filter((row) => row.workspaceId === workspace.id)) {
        const members: LibrarySeriesMember[] = [];
        for (const membership of series.memberships) {
          const project = membership.project;
          if (!project || project.trashedAt || project.workspaceId !== workspace.id) continue;
          if (!liveProjects.has(project.id)) continue;
          const summary = counts.get(project.id);
          members.push({
            id: project.id,
            title: project.title,
            bookName: project.bookName,
            seriesPosition: membership.seriesPosition,
            chapterCount: summary ? summary.chapterCount : null,
            manuscriptWords: summary ? summary.manuscriptWords : null,
            coverHash: covers.get(project.id) ?? null,
          });
          memberIds.add(project.id);
        }
        groups.push({
          id: series.id,
          name: series.name,
          href: seriesOrderPath(workspace.id, series.id),
          members: sortMembers(members),
        });
      }

      return {
        workspaceId: workspace.id,
        series: groups,
        standaloneIds: workspace.projects.filter((project) => !memberIds.has(project.id)).map((project) => project.id),
      };
    });

    return { status: "ready", workspaces: result };
  } catch (error) {
    return {
      status: "unavailable",
      message: error instanceof Error ? error.message : "Series selection is unavailable.",
    };
  }
}

export async function readProjectSeriesContext(
  db: Db,
  project: {
    id: string;
    title: string;
    bookName: string | null;
    seriesName: string | null;
    workspaceId: string;
    workspace: { name: string };
  },
): Promise<ProjectSeriesContext> {
  const fallback: ProjectSeriesContext = {
    projectId: project.id,
    title: project.title,
    bookName: project.bookName,
    workspaceId: project.workspaceId,
    workspaceName: project.workspace.name,
    eyebrow: manuscriptEyebrow(project.seriesName, project.workspace.name),
    seriesId: null,
    seriesName: null,
    seriesHref: null,
    seriesPosition: null,
    member: false,
  };

  const schema = await seriesSchemaStatus(db);
  if (schema.status !== "ready") return fallback;

  const membership = await db.seriesMembership.findUnique({
    where: { projectId: project.id },
    select: {
      seriesId: true,
      workspaceId: true,
      seriesPosition: true,
      series: { select: { id: true, name: true, workspaceId: true, trashedAt: true } },
    },
  });

  if (
    !membership ||
    membership.workspaceId !== project.workspaceId ||
    membership.series.workspaceId !== project.workspaceId ||
    membership.series.trashedAt
  ) {
    return {
      ...fallback,
      eyebrow: project.workspace.name,
    };
  }

  return {
    projectId: project.id,
    title: project.title,
    bookName: project.bookName,
    workspaceId: project.workspaceId,
    workspaceName: project.workspace.name,
    eyebrow: membership.series.name,
    seriesId: membership.series.id,
    seriesName: membership.series.name,
    seriesHref: seriesOrderPath(project.workspaceId, membership.series.id),
    seriesPosition: membership.seriesPosition,
    member: true,
  };
}

export async function readProjectSeriesContextById(db: Db, projectId: string): Promise<ProjectSeriesContext | null> {
  const project = await db.project.findFirst({
    where: { id: projectId, ...LIVE_PROJECT },
    include: { workspace: true },
  });
  if (!project) return null;
  return readProjectSeriesContext(db, project);
}

export async function readSeriesWorkspace(db: Db, workspaceId: string, seriesId: string): Promise<SeriesWorkspaceRead> {
  const listed: SeriesOrderReadResult = await readSeriesOrder(db, workspaceId, seriesId);
  if (listed.status !== "ready") return listed;

  const ids = listed.view.members.map((member) => member.projectId);
  const [summaries, covers] = await Promise.all([listProjectSummaries(db), listProjectCoverHashes(db, ids)]);
  const counts = new Map(summaries.map((summary) => [summary.id, summary]));

  return {
    status: "ready",
    view: {
      ...listed.view,
      members: listed.view.members.map((member) => {
        const summary = counts.get(member.projectId);
        return {
          ...member,
          chapterCount: summary ? summary.chapterCount : null,
          manuscriptWords: summary ? summary.manuscriptWords : null,
          coverHash: covers.get(member.projectId) ?? null,
        };
      }),
    },
  };
}
