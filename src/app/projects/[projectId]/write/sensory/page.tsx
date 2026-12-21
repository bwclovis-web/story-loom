import { ProjectPageHeader } from "@/components/library/ProjectPageHeader";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VisitDraftSwitcher } from "@/components/drafts/DraftControls";
import { HelpHint } from "@/components/HelpHint";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { RECORD_TYPE_LABELS } from "@/domain/recordTypes";
import { DRAFT, NAV, SENSORY_ANALYSIS, SHELL } from "@/ui/labels";
import { getDb } from "@/server/db";
import { readWriteDraftCookie, resolveWriteDraftId } from "@/server/draftSelection";
import { listManuscriptDrafts } from "@/server/services/draftService";
import { findProject } from "@/server/services/projectService";
import { runManuscriptSensoryAnalysis } from "@/server/services/sensoryAnalysisService";
import { SENSORY_CATEGORIES, type SensoryCategory, type SensoryCounts, type SensoryDensity } from "@/writing/sensoryAnalysis";

export const dynamic = "force-dynamic";

const CATEGORY_LABEL: Record<SensoryCategory, string> = {
  sight: SENSORY_ANALYSIS.sight,
  sound: SENSORY_ANALYSIS.sound,
  smell: SENSORY_ANALYSIS.smell,
  taste: SENSORY_ANALYSIS.taste,
  touch: SENSORY_ANALYSIS.touch,
  temperature: SENSORY_ANALYSIS.temperature,
  internal: SENSORY_ANALYSIS.internal,
  proprioception: SENSORY_ANALYSIS.proprioception,
};

function CountTable({
  label,
  counts,
  density,
  words,
}: {
  label: string;
  counts: SensoryCounts;
  density: SensoryDensity;
  words: number;
}) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table aria-label={label}>
        <thead>
          <tr>
            <th scope="col">{SENSORY_ANALYSIS.category}</th>
            <th scope="col">{SENSORY_ANALYSIS.count}</th>
            <th scope="col">{SENSORY_ANALYSIS.density}</th>
          </tr>
        </thead>
        <tbody>
          {SENSORY_CATEGORIES.map((category) => (
            <tr key={category}>
              <th scope="row">{CATEGORY_LABEL[category]}</th>
              <td>{counts[category]}</td>
              <td>{SENSORY_ANALYSIS.densityValue(density[category], words)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ projectId: string }> }): Promise<Metadata> {
  const { projectId } = await params;
  const db = getDb();
  const project = await findProject(db, projectId);
  return { title: project ? `${SENSORY_ANALYSIS.heading} · ${project.title}` : NAV.brand };
}

export default async function ManuscriptSensoryPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const db = getDb();
  const project = await findProject(db, projectId);
  if (!project) notFound();
  const base = `/projects/${encodeURIComponent(projectId)}`;
  const drafts = await listManuscriptDrafts(db, projectId);
  const hasDrafts = drafts.length > 0;
  const draftId = resolveWriteDraftId(drafts, await readWriteDraftCookie());
  const result = await runManuscriptSensoryAnalysis(db, { projectId, hasDrafts, draftId });

  return (
    <>
      <ProjectPageHeader
        projectId={projectId}
        title={SENSORY_ANALYSIS.heading}
        description={SENSORY_ANALYSIS.lead}
        crumbs={[
          { href: `${base}/write`, label: SHELL.write },
          { label: SENSORY_ANALYSIS.heading, current: true },
        ]}
      />
      <HelpHint anchor="manuscript-sensory" topic="sensory analysis">
        {SENSORY_ANALYSIS.limitation} {SENSORY_ANALYSIS.noQuota}
      </HelpHint>

      <div className="row" style={{ marginBottom: "1rem" }}>
        <ButtonLink href={`${base}/write`} variant="secondary" size="sm">
          {SENSORY_ANALYSIS.backToWrite}
        </ButtonLink>
      </div>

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
            basePath={`${base}/write/sensory`}
            label={DRAFT.draftLabel}
          />
        </section>
      ) : null}

      <section className="panel" aria-labelledby="sensory-manuscript">
        <h2 id="sensory-manuscript" style={{ marginTop: 0 }}>
          {SENSORY_ANALYSIS.manuscriptHeading}
        </h2>
        <p className="small muted">{SENSORY_ANALYSIS.manuscriptLead(result.manuscript.words)}</p>
        <CountTable
          label={SENSORY_ANALYSIS.manuscriptHeading}
          counts={result.manuscript.counts}
          density={result.manuscript.density}
          words={result.manuscript.words}
        />
      </section>

      <section className="panel" aria-labelledby="sensory-chapters">
        <h2 id="sensory-chapters" style={{ marginTop: 0 }}>
          {SENSORY_ANALYSIS.chapterHeading}
        </h2>
        {result.chapters.length === 0 ? (
          <p className="muted">{SENSORY_ANALYSIS.noManuscript}</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table aria-labelledby="sensory-chapters">
              <thead>
                <tr>
                  <th scope="col">{SENSORY_ANALYSIS.chapter}</th>
                  <th scope="col">{SENSORY_ANALYSIS.words}</th>
                  {SENSORY_CATEGORIES.map((category) => (
                    <th key={category} scope="col">
                      {CATEGORY_LABEL[category]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.chapters.map((chapter) => (
                  <tr key={chapter.id}>
                    <th scope="row">
                      <Link href={`${base}/records/${encodeURIComponent(chapter.id)}`}>{chapter.title}</Link>
                    </th>
                    <td>{chapter.words}</td>
                    {SENSORY_CATEGORIES.map((category) => (
                      <td key={`${chapter.id}-${category}`}>
                        {chapter.counts[category]}
                        <div className="small muted">
                          {SENSORY_ANALYSIS.densityValue(chapter.density[category], chapter.words)}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="sensory-scenes">
        <h2 id="sensory-scenes" style={{ marginTop: 0 }}>
          {SENSORY_ANALYSIS.sceneHeading}
        </h2>
        {result.records.length === 0 ? (
          <p className="muted">{SENSORY_ANALYSIS.noManuscript}</p>
        ) : (
          <ul className="search-hits">
            {result.records.map((row) => (
              <li key={row.id} className="search-hit">
                <div className="search-hit-head">
                  <span className="search-hit-title">
                    <Link href={`${base}/records/${encodeURIComponent(row.id)}`}>{row.title}</Link>
                  </span>
                  <span className="small muted">
                    {RECORD_TYPE_LABELS[row.type]}
                    {row.parentTitle ? ` · ${SENSORY_ANALYSIS.inParent(row.parentTitle)}` : null}
                    {` · ${SENSORY_ANALYSIS.revisionPin(row.currentRevision)}`}
                  </span>
                </div>
                <p className="small muted">{SENSORY_ANALYSIS.recordLead(row.words)}</p>
                <CountTable
                  label={`${SENSORY_ANALYSIS.heading}: ${row.title}`}
                  counts={row.counts}
                  density={row.density}
                  words={row.words}
                />
                {row.occurrences.length === 0 ? (
                  <p className="muted">{SENSORY_ANALYSIS.noOccurrences}</p>
                ) : (
                  <ul className="style-check-list compact">
                    {row.occurrences.map((occurrence, i) => (
                      <li key={`${row.id}-${occurrence.start}-${i}`}>
                        <span className="badge subtle">{CATEGORY_LABEL[occurrence.category]}</span>{" "}
                        <Link
                          href={`${base}/records/${encodeURIComponent(row.id)}?${new URLSearchParams({
                            sensoryStart: String(occurrence.start),
                            sensoryEnd: String(occurrence.end),
                            sensoryRevision: String(row.currentRevision),
                            sensoryBody: row.savedBodyIdentity,
                          })}`}
                        >
                          {SENSORY_ANALYSIS.openOccurrence(occurrence.term)}
                        </Link>
                        <span className="small muted"> {occurrence.sentence}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
