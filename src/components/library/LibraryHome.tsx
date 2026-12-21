import Link from "next/link";
import { BookCover } from "@/components/library/BookCover";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { Banner } from "@/components/ui/Banner";
import { NewManuscriptButton, NewWorkspaceButton } from "@/components/library/LibraryDialogs";
import { ManuscriptActions, WorkspaceActions } from "@/components/library/LibraryMenus";
import { helpHref } from "@/help/outline";
import { clearCoverAction, renameProjectAction, renameWorkspaceAction, setCoverAction, trashWorkspaceAction } from "@/app/(site)/actions";
import { trashProjectAction } from "@/app/projects/[projectId]/actions";
import { seriesBookCreatePath } from "@/domain/seriesBookCreate";
import { seriesConvertPath, seriesCreatePath } from "@/domain/seriesLifecycle";
import { SERIES_BOOK_CREATE } from "@/ui/labels";
import { seriesMappingPath } from "@/domain/seriesMappingPreview";
import { seriesPositionLabel, visibleDesignation } from "@/domain/seriesWorkspace";
import { HOME, SERIES_LIFECYCLE, SERIES_MAPPING, SERIES_WORKSPACE, SHELL, TRASH } from "@/ui/labels";
import { isExampleWorkspace, pickFeaturedProject } from "@/ui/library";
import { WritingProgressStrip } from "@/components/writing/WritingProgressStrip";
import type { WritingProgressSnapshot } from "@/server/services/writingProgressService";
import { formatWordCount } from "@/writing/wordCount";

export interface LibraryProject {
  id: string;
  title: string;
  seriesName: string | null;
  bookName: string | null;
  seriesPosition: number | null;
  member: boolean;
  eyebrow: string;
  /** Null when the count could not be read. Zero is a real count. */
  chapterCount: number | null;
  manuscriptWords: number | null;
  /** sha256 of a stored cover. Null uses the drawn cover. */
  coverHash: string | null;
}

export interface LibrarySeriesGroup {
  id: string;
  name: string;
  href: string;
  memberIds: string[];
}

export interface LibraryWorkspace {
  id: string;
  name: string;
  projects: LibraryProject[];
  series: LibrarySeriesGroup[];
  standaloneIds: string[];
  seriesUnavailable?: boolean;
  seriesReady?: boolean;
}

export function LibraryHome({
  workspaces,
  selectedId,
  trashedWorkspaces,
  featuredProgress = null,
}: {
  workspaces: LibraryWorkspace[];
  selectedId: string | null;
  trashedWorkspaces: number;
  featuredProgress?: WritingProgressSnapshot | null;
}) {
  const ordered = workspaces.flatMap((workspace) =>
    workspace.projects.map((project) => ({
      ...project,
      workspaceId: workspace.id,
      workspaceName: workspace.name,
    })),
  );
  const featured = pickFeaturedProject(ordered, selectedId);
  const own = workspaces.filter((workspace) => !isExampleWorkspace(workspace.id));
  const examples = workspaces.filter((workspace) => isExampleWorkspace(workspace.id));

  return (
    <div className="library">
      <header className="library-header">
        <h1>{HOME.heading}</h1>
        <NewWorkspaceButton />
      </header>

      {workspaces.length === 0 ? (
        <EmptyLibrary trashedWorkspaces={trashedWorkspaces} />
      ) : (
        <>
          {featured ? (
            <FeaturedManuscript project={featured} eyebrow={featured.eyebrow} progress={featuredProgress} />
          ) : null}

          <hr className="library-rule" />

          <section className="library-section" aria-labelledby="your-workspaces">
            <h2 id="your-workspaces">{HOME.yourWorkspaces}</h2>
            {own.length === 0 ? <p className="library-empty">{HOME.noWorkspaces}</p> : null}
            {own.map((workspace) => (
              <WorkspaceBlock key={workspace.id} workspace={workspace} />
            ))}
          </section>
        </>
      )}

      {examples.length > 0 ? (
        <>
          <hr className="library-rule" />
          <details className="library-examples" open>
            <summary>
              <span className="library-examples-title">{HOME.examples}</span>
            </summary>
            <p className="small muted library-examples-lead">{HOME.exampleLead}</p>
            {examples.map((workspace) => (
              <WorkspaceBlock key={workspace.id} workspace={workspace} example />
            ))}
          </details>
        </>
      ) : null}

      <p className="library-quick">
        <Link href={helpHref("quick-start")}>{HOME.quickStart}</Link>
      </p>
    </div>
  );
}

function EmptyLibrary({ trashedWorkspaces }: { trashedWorkspaces: number }) {
  if (trashedWorkspaces > 0) {
    return (
      <p className="library-empty library-empty-lead">
        {HOME.noWorkspaces} {TRASH.workspacesInTrash(trashedWorkspaces)} <Link href="/trash">{TRASH.goToTrash}</Link> to
        restore.
      </p>
    );
  }
  return (
    <p className="library-empty library-empty-lead">
      {HOME.noWorkspaces} Create one with {HOME.newWorkspaceHeading}, or run <code>pnpm db:seed</code> for a demo project.
    </p>
  );
}

function FeaturedManuscript({
  project,
  eyebrow,
  progress,
}: {
  project: LibraryProject & { workspaceName: string };
  eyebrow: string;
  progress: WritingProgressSnapshot | null;
}) {
  return (
    <section className="library-feature" aria-labelledby="featured-manuscript">
      <BookCover projectId={project.id} title={project.title} eyebrow={eyebrow} size="featured" coverSrc={coverSrc(project)} />
      <div className="library-feature-copy">
        {eyebrow ? <p className="library-kicker">{eyebrow}</p> : null}
        <h2 id="featured-manuscript">{project.title}</h2>
        <ManuscriptMeta chapterCount={project.chapterCount} manuscriptWords={project.manuscriptWords} />
        {progress ? <WritingProgressStrip projectId={project.id} progress={progress} compact /> : null}
        <Link className="library-open-manuscript" href={manuscriptHref(project.id)}>
          {HOME.openManuscript}
          <span className="sr-only">: {project.title}</span>
        </Link>
      </div>
    </section>
  );
}

function WorkspaceBlock({ workspace, example = false }: { workspace: LibraryWorkspace; example?: boolean }) {
  const projects = new Map(workspace.projects.map((project) => [project.id, project]));
  const grouped = workspace.series.length > 0;
  return (
    <section className="library-workspace" aria-labelledby={`workspace-${workspace.id}`}>
      <div className="library-workspace-head">
        <h3 id={`workspace-${workspace.id}`}>{workspace.name}</h3>
        <WorkspaceActions
          name={workspace.name}
          projectCount={workspace.projects.length}
          action={trashWorkspaceAction.bind(null, workspace.id)}
          rename={renameWorkspaceAction.bind(null, workspace.id)}
        />
      </div>
      <p className="library-mapping-link">
        <ButtonLink href={seriesMappingPath(workspace.id)} variant="secondary" size="sm">
          {SERIES_MAPPING.open}
          <span className="sr-only">, {workspace.name}</span>
        </ButtonLink>
        {workspace.seriesReady ? (
          <>
            {" "}
            <ButtonLink href={seriesCreatePath(workspace.id)} variant="secondary" size="sm">
              {SERIES_LIFECYCLE.create}
              <span className="sr-only">, {workspace.name}</span>
            </ButtonLink>
          </>
        ) : null}
      </p>
      {workspace.seriesUnavailable ? <Banner tone="warn">{SERIES_WORKSPACE.unavailable}</Banner> : null}
      {workspace.projects.length === 0 && workspace.series.length === 0 ? (
        <p className="library-empty">{HOME.noManuscripts}</p>
      ) : null}
      {grouped ? (
        <>
          {workspace.series.map((series) => (
            <SeriesGroup
              key={series.id}
              series={series}
              workspaceId={workspace.id}
              workspaceName={workspace.name}
              projects={projects}
              example={example}
              seriesReady={workspace.seriesReady === true}
            />
          ))}
          {workspace.standaloneIds.length > 0 ? (
            <div className="mt-3">
              <h4 className="m-0 text-sm font-semibold text-[var(--color-text)]">{SERIES_WORKSPACE.standalone}</h4>
              <ul className="manuscript-list">
                {workspace.standaloneIds.map((id) => {
                  const project = projects.get(id);
                  if (!project) return null;
                  return (
                    <li key={project.id}>
                      <ManuscriptEntry
                        project={project}
                        example={example}
                        convertHref={workspace.seriesReady ? seriesConvertPath(workspace.id, project.id) : null}
                      />
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </>
      ) : (
        <ul className="manuscript-list">
          {workspace.projects.map((project) => (
            <li key={project.id}>
              <ManuscriptEntry
                project={project}
                example={example}
                convertHref={workspace.seriesReady ? seriesConvertPath(workspace.id, project.id) : null}
              />
            </li>
          ))}
        </ul>
      )}
      <NewManuscriptButton workspaceId={workspace.id} />
    </section>
  );
}

function SeriesGroup({
  series,
  workspaceId,
  workspaceName,
  projects,
  example,
  seriesReady,
}: {
  series: LibrarySeriesGroup;
  workspaceId: string;
  workspaceName: string;
  projects: Map<string, LibraryProject>;
  example: boolean;
  seriesReady: boolean;
}) {
  return (
    <div className="mt-3">
      <h4 className="m-0 text-sm font-semibold text-[var(--color-text)]">
        <Link href={series.href} aria-label={SERIES_WORKSPACE.seriesLink(series.name, workspaceName)}>
          {series.name}
        </Link>
      </h4>
      {seriesReady ? (
        <p className="row">
          <ButtonLink href={seriesBookCreatePath(workspaceId, series.id)}>
            {SERIES_BOOK_CREATE.action}
            <span className="sr-only">, {series.name}</span>
          </ButtonLink>
        </p>
      ) : null}
      {series.memberIds.length === 0 ? <p className="library-empty">{SERIES_WORKSPACE.empty}</p> : null}
      <ul className="manuscript-list">
        {series.memberIds.map((id) => {
          const project = projects.get(id);
          if (!project) return null;
          return (
            <li key={project.id}>
              <ManuscriptEntry project={project} example={example} showSeriesMeta />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ManuscriptEntry({
  project,
  example = false,
  showSeriesMeta = false,
  convertHref = null,
}: {
  project: LibraryProject;
  example?: boolean;
  showSeriesMeta?: boolean;
  convertHref?: string | null;
}) {
  const designation = visibleDesignation(project.title, project.bookName);
  const position = seriesPositionLabel(project.seriesPosition, {
    positionSet: SERIES_MAPPING.positionSet,
    positionUnset: SERIES_MAPPING.positionUnset,
    positionInvalid: SERIES_MAPPING.positionInvalid,
  });
  return (
    <div className="manuscript-row">
      <BookCover projectId={project.id} title={project.title} eyebrow={project.eyebrow} size="mini" coverSrc={coverSrc(project)} />
      <div className="manuscript-copy">
        <p className="manuscript-title">{project.title}</p>
        {showSeriesMeta ? (
          <p className="manuscript-meta">
            {[designation ? `${SERIES_MAPPING.designation}: ${designation}` : null, position].filter(Boolean).join(" · ")}
          </p>
        ) : null}
        {example ? (
          <p className="manuscript-meta">{HOME.exampleManuscript}</p>
        ) : (
          <ManuscriptMeta chapterCount={project.chapterCount} manuscriptWords={project.manuscriptWords} />
        )}
      </div>
      <Link className="library-open" href={manuscriptHref(project.id)}>
        {HOME.open}
        <span className="sr-only"> {project.title}</span>
      </Link>
      {convertHref ? (
        <ButtonLink href={convertHref} variant="secondary" size="sm">
          {SERIES_LIFECYCLE.convert}
          <span className="sr-only"> {project.title}</span>
        </ButtonLink>
      ) : null}
      <ManuscriptActions
        title={project.title}
        action={trashProjectAction.bind(null, project.id)}
        hasCover={project.coverHash !== null}
        setCover={setCoverAction.bind(null, project.id)}
        clearCover={clearCoverAction.bind(null, project.id)}
        rename={renameProjectAction.bind(null, project.id)}
      />
    </div>
  );
}

function ManuscriptMeta({
  chapterCount,
  manuscriptWords,
}: {
  chapterCount: number | null;
  manuscriptWords: number | null;
}) {
  const parts: string[] = [];
  if (chapterCount !== null) parts.push(SHELL.chapters(chapterCount));
  if (manuscriptWords !== null) parts.push(formatWordCount(manuscriptWords));
  if (parts.length === 0) return null;
  return <p className="manuscript-meta">{parts.join(" · ")}</p>;
}

function manuscriptHref(projectId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/write`;
}

function coverSrc(project: LibraryProject): string | null {
  if (!project.coverHash) return null;
  return `/projects/${encodeURIComponent(project.id)}/cover?v=${project.coverHash}`;
}
