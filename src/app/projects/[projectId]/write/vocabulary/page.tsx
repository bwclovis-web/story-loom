import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectPageHeader } from "@/components/library/ProjectPageHeader";
import { HelpHint } from "@/components/HelpHint";
import { Banner } from "@/components/ui/Banner";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { VisitDraftSwitcher } from "@/components/drafts/DraftControls";
import { getDb } from "@/server/db";
import { readWriteDraftCookie, resolveWriteDraftId } from "@/server/draftSelection";
import { listManuscriptDrafts } from "@/server/services/draftService";
import { runEditorialOccurrenceReport } from "@/server/services/editorialOccurrenceService";
import { listProjectEditorialVocabulary } from "@/server/services/editorialVocabularyService";
import { findProject } from "@/server/services/projectService";
import { EDITORIAL, SHELL } from "@/ui/labels";
import { DismissButton, ExceptionForm, PreferenceForm, RemovePreferenceButton, ThresholdForm } from "./VocabularyForms";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ projectId: string }> }): Promise<Metadata> {
  const { projectId } = await params;
  const project = await findProject(getDb(), projectId);
  return { title: project ? `${EDITORIAL.heading} · ${project.title}` : EDITORIAL.heading };
}

export default async function EditorialVocabularyPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ dialogue?: string }>;
}) {
  const { projectId } = await params;
  const query = await searchParams;
  const db = getDb();
  const project = await findProject(db, projectId);
  if (!project) notFound();
  const base = `/projects/${encodeURIComponent(projectId)}`;
  const drafts = await listManuscriptDrafts(db, projectId);
  const hasDrafts = drafts.length > 0;
  const draftId = resolveWriteDraftId(drafts, await readWriteDraftCookie());
  const lists = await listProjectEditorialVocabulary(db, projectId);
  const report = lists.available
    ? await runEditorialOccurrenceReport(db, { projectId, hasDrafts, draftId })
    : null;
  const dialogueFilter = query.dialogue;
  const hits = (report?.hits ?? []).filter((hit) => !dialogueFilter || hit.dialogue === dialogueFilter);

  return (
    <>
      <ProjectPageHeader
        projectId={projectId}
        title={EDITORIAL.heading}
        description={EDITORIAL.lead}
        crumbs={[
          { href: `${base}/write`, label: SHELL.write },
          { label: EDITORIAL.heading, current: true },
        ]}
      />
      <HelpHint anchor="editorial-vocabulary" topic="editorial vocabulary">
        {EDITORIAL.lead}
      </HelpHint>
      <div className="row" style={{ marginBottom: "1rem" }}>
        <ButtonLink href={`${base}/write`} variant="secondary" size="sm">
          {EDITORIAL.backToWrite}
        </ButtonLink>
      </div>
      {!lists.available ? <Banner tone="warn">{lists.unavailableReason ?? EDITORIAL.unavailable}</Banner> : null}
      {lists.available ? (
        <>
          {hasDrafts ? (
            <section className="panel">
              <VisitDraftSwitcher
                drafts={drafts.map((d) => ({
                  id: d.id,
                  kind: d.kind,
                  label: d.label,
                  completedAt: d.completedAt?.toISOString() ?? null,
                }))}
                selectedDraftId={draftId}
                basePath={`${base}/write/vocabulary`}
                label={EDITORIAL.heading}
              />
            </section>
          ) : null}
          <section className="panel">
            <h2>{EDITORIAL.projectLists}</h2>
            <PreferenceForm projectId={projectId} />
            {lists.projectPreferences.length === 0 ? <p className="muted">{EDITORIAL.empty}</p> : null}
            <ul>
              {lists.projectPreferences.map((row) => (
                <li key={row.id}>
                  {row.kind === "avoid" ? EDITORIAL.kindAvoid : EDITORIAL.kindPreferred}: {row.phrase}{" "}
                  <RemovePreferenceButton projectId={projectId} preferenceId={row.id} />
                </li>
              ))}
            </ul>
          </section>
          <section className="panel">
            <h2>{EDITORIAL.seriesLists}</h2>
            {lists.seriesRefusal ? <Banner tone="warn">{lists.seriesRefusal}</Banner> : null}
            {!lists.seriesAvailable && !lists.seriesRefusal ? (
              <p className="muted">{EDITORIAL.seriesUnavailable}</p>
            ) : null}
            <p className="small muted">{EDITORIAL.inherited}</p>
            <ul>
              {lists.seriesPreferences.map((row) => (
                <li key={row.id}>
                  {row.kind === "avoid" ? EDITORIAL.kindAvoid : EDITORIAL.kindPreferred}: {row.phrase}
                </li>
              ))}
            </ul>
          </section>
          <section className="panel">
            <h2>{EDITORIAL.exceptionHeading}</h2>
            <ExceptionForm
              projectId={projectId}
              preferences={[...lists.projectPreferences, ...lists.seriesPreferences].map((row) => ({
                id: row.id,
                phrase: row.phrase,
              }))}
            />
            <ul>
              {lists.exceptions.map((row) => (
                <li key={row.id}>
                  {row.contextKind}
                  {row.citationStatus === "unresolved" ? ` · ${EDITORIAL.unresolvedCitation}` : ""}
                </li>
              ))}
            </ul>
          </section>
          <section className="panel">
            <h2>{EDITORIAL.countsHeading}</h2>
            <ThresholdForm projectId={projectId} />
            <ul>
              {(report?.counts ?? []).map((row) => (
                <li key={row.preferenceId}>
                  {EDITORIAL.countLine(row.phrase, row.count)}
                  {row.threshold === null ? ` · ${EDITORIAL.thresholdUnset}` : ""}
                  {row.overuse ? ` · ${EDITORIAL.overuse}` : ""}
                </li>
              ))}
            </ul>
          </section>
          <section className="panel">
            <h2>{EDITORIAL.reportHeading}</h2>
            <p>{EDITORIAL.reportLead}</p>
            <p className="row">
              <Link href={`${base}/write/vocabulary`}>{EDITORIAL.filterAll}</Link>
              <Link href={`${base}/write/vocabulary?dialogue=dialogue`}>{EDITORIAL.dialogue}</Link>
              <Link href={`${base}/write/vocabulary?dialogue=narration`}>{EDITORIAL.narration}</Link>
              <Link href={`${base}/write/vocabulary?dialogue=unresolved`}>{EDITORIAL.unresolved}</Link>
            </p>
            {report && report.recordCount === 0 ? <p>{EDITORIAL.noManuscript}</p> : null}
            <ul>
              {hits.map((hit) => (
                <li key={`${hit.preferenceId}-${hit.recordId}-${hit.start}`}>
                  <Link href={hit.href}>{EDITORIAL.openPassage}</Link> {hit.recordTitle}: {hit.excerpt} ·{" "}
                  {hit.dialogue === "dialogue"
                    ? EDITORIAL.dialogue
                    : hit.dialogue === "narration"
                      ? EDITORIAL.narration
                      : EDITORIAL.unresolved}
                  {hit.exceptionState === "excepted" ? ` · ${EDITORIAL.excepted}` : ""}
                  {hit.dismissalState === "dismissed" ? ` · ${EDITORIAL.dismissed}` : ""}
                  {hit.stale ? ` · ${EDITORIAL.stale}` : ""}
                  {hit.suggestedPreferred[0] ? ` · ${EDITORIAL.suggestion(hit.suggestedPreferred[0])}` : ""}{" "}
                  <DismissButton
                    projectId={projectId}
                    preferenceId={hit.preferenceId}
                    draftId={hit.draftId}
                    recordId={hit.recordId}
                    revisionNumber={hit.revisionNumber}
                    startOffset={hit.start}
                    endOffset={hit.end}
                    excerpt={hit.excerpt}
                  />
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}
    </>
  );
}
