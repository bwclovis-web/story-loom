import { ProjectPageHeader } from "@/components/library/ProjectPageHeader";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VisitDraftSwitcher } from "@/components/drafts/DraftControls";
import { HelpHint } from "@/components/HelpHint";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { RECORD_TYPE_LABELS } from "@/domain/recordTypes";
import { DRAFT, MANUSCRIPT_REVIEW, NAV, SHELL } from "@/ui/labels";
import { getDb } from "@/server/db";
import { readWriteDraftCookie, resolveWriteDraftId } from "@/server/draftSelection";
import { listManuscriptDrafts } from "@/server/services/draftService";
import { runManuscriptReviewAnalysis } from "@/server/services/manuscriptAnalysisService";
import { findProject } from "@/server/services/projectService";
import type { ManuscriptFindingKind, SentenceRhythmStats } from "@/writing/manuscriptAnalysis";

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<ManuscriptFindingKind, string> = {
  echo: MANUSCRIPT_REVIEW.kindEcho,
  near_echo: MANUSCRIPT_REVIEW.kindNearEcho,
  repeated_phrase: MANUSCRIPT_REVIEW.kindRepeatedPhrase,
  repeated_opening: MANUSCRIPT_REVIEW.kindRepeatedOpening,
  long_sentence: MANUSCRIPT_REVIEW.kindLongSentence,
};

function RhythmRow({ label, rhythm }: { label: string; rhythm: SentenceRhythmStats }) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>{MANUSCRIPT_REVIEW.wordValue(rhythm.sentenceCount)}</td>
      <td>{MANUSCRIPT_REVIEW.meanValue(rhythm.meanWords)}</td>
      <td>{MANUSCRIPT_REVIEW.meanValue(rhythm.medianWords)}</td>
      <td>{MANUSCRIPT_REVIEW.wordValue(rhythm.shortSentences)}</td>
      <td>{MANUSCRIPT_REVIEW.wordValue(rhythm.mediumSentences)}</td>
      <td>{MANUSCRIPT_REVIEW.wordValue(rhythm.longSentences)}</td>
      <td>{MANUSCRIPT_REVIEW.wordValue(rhythm.veryLongSentences)}</td>
    </tr>
  );
}

function findingGroups(kind: ManuscriptFindingKind, findings: { kind: ManuscriptFindingKind }[]): number {
  return findings.filter((row) => row.kind === kind).length;
}

export async function generateMetadata({ params }: { params: Promise<{ projectId: string }> }): Promise<Metadata> {
  const { projectId } = await params;
  const db = getDb();
  const project = await findProject(db, projectId);
  return { title: project ? `${MANUSCRIPT_REVIEW.heading} · ${project.title}` : NAV.brand };
}

export default async function ManuscriptReviewPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const db = getDb();
  const project = await findProject(db, projectId);
  if (!project) notFound();
  const base = `/projects/${encodeURIComponent(projectId)}`;
  const drafts = await listManuscriptDrafts(db, projectId);
  const hasDrafts = drafts.length > 0;
  const draftId = resolveWriteDraftId(drafts, await readWriteDraftCookie());
  const result = await runManuscriptReviewAnalysis(db, { projectId, hasDrafts, draftId });

  return (
    <>
      <ProjectPageHeader
        projectId={projectId}
        title={MANUSCRIPT_REVIEW.heading}
        description={MANUSCRIPT_REVIEW.lead}
        crumbs={[
          { href: `${base}/write`, label: SHELL.write },
          { label: MANUSCRIPT_REVIEW.heading, current: true },
        ]}
      />
      <HelpHint anchor="manuscript-review" topic="manuscript review">
        {MANUSCRIPT_REVIEW.limitation}
      </HelpHint>

      <div className="row" style={{ marginBottom: "1rem" }}>
        <ButtonLink href={`${base}/write`} variant="secondary" size="sm">
          {MANUSCRIPT_REVIEW.backToWrite}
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
            basePath={`${base}/write/review`}
            label={DRAFT.draftLabel}
          />
        </section>
      ) : null}

      <section className="panel" aria-labelledby="review-statistics">
        <h2 id="review-statistics" style={{ marginTop: 0 }}>
          {MANUSCRIPT_REVIEW.statisticsHeading}
        </h2>
        <p className="small muted">{MANUSCRIPT_REVIEW.statisticsLead}</p>
        <p className="small muted">{MANUSCRIPT_REVIEW.manuscriptLead(result.manuscript.words)}</p>

        <h3 id="review-dialogue">{MANUSCRIPT_REVIEW.dialogueHeading}</h3>
        <p className="small muted">{MANUSCRIPT_REVIEW.dialogueLead}</p>
        <div style={{ overflowX: "auto" }}>
          <table aria-labelledby="review-dialogue">
            <thead>
              <tr>
                <th scope="col">{MANUSCRIPT_REVIEW.chapter}</th>
                <th scope="col">{MANUSCRIPT_REVIEW.words}</th>
                <th scope="col">{MANUSCRIPT_REVIEW.dialogueWords}</th>
                <th scope="col">{MANUSCRIPT_REVIEW.narrationWords}</th>
                <th scope="col">{MANUSCRIPT_REVIEW.dialogueShare}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">{MANUSCRIPT_REVIEW.manuscriptHeading}</th>
                <td>{result.manuscript.words}</td>
                <td>{result.manuscript.dialogue.dialogueWords}</td>
                <td>{result.manuscript.dialogue.narrationWords}</td>
                <td>{MANUSCRIPT_REVIEW.dialogueShareValue(result.manuscript.dialogue.dialogueShare)}</td>
              </tr>
              {result.chapters.map((chapter) => (
                <tr key={chapter.id}>
                  <th scope="row">
                    <Link href={`${base}/records/${encodeURIComponent(chapter.id)}`}>{chapter.title}</Link>
                  </th>
                  <td>{chapter.words}</td>
                  <td>{chapter.dialogue.dialogueWords}</td>
                  <td>{chapter.dialogue.narrationWords}</td>
                  <td>{MANUSCRIPT_REVIEW.dialogueShareValue(chapter.dialogue.dialogueShare)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 id="review-rhythm">{MANUSCRIPT_REVIEW.rhythmHeading}</h3>
        <p className="small muted">{MANUSCRIPT_REVIEW.rhythmLead}</p>
        <div style={{ overflowX: "auto" }}>
          <table aria-labelledby="review-rhythm">
            <thead>
              <tr>
                <th scope="col">{MANUSCRIPT_REVIEW.chapter}</th>
                <th scope="col">{MANUSCRIPT_REVIEW.sentenceCount}</th>
                <th scope="col">{MANUSCRIPT_REVIEW.meanWords}</th>
                <th scope="col">{MANUSCRIPT_REVIEW.medianWords}</th>
                <th scope="col">{MANUSCRIPT_REVIEW.shortSentences}</th>
                <th scope="col">{MANUSCRIPT_REVIEW.mediumSentences}</th>
                <th scope="col">{MANUSCRIPT_REVIEW.longSentences}</th>
                <th scope="col">{MANUSCRIPT_REVIEW.veryLongSentences}</th>
              </tr>
            </thead>
            <tbody>
              <RhythmRow label={MANUSCRIPT_REVIEW.manuscriptHeading} rhythm={result.manuscript.rhythm} />
              {result.chapters.map((chapter) => (
                <RhythmRow key={chapter.id} label={chapter.title} rhythm={chapter.rhythm} />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" aria-labelledby="review-findings">
        <h2 id="review-findings" style={{ marginTop: 0 }}>
          {MANUSCRIPT_REVIEW.findingsHeading}
        </h2>
        <p className="small muted">{MANUSCRIPT_REVIEW.findingsLead}</p>
        <h3 id="review-echo">{MANUSCRIPT_REVIEW.echoHeading}</h3>
        <p className="small muted">{MANUSCRIPT_REVIEW.echoLead}</p>
        <h3 id="review-repetition">{MANUSCRIPT_REVIEW.repetitionHeading}</h3>
        <p className="small muted">{MANUSCRIPT_REVIEW.repetitionLead}</p>
        {result.records.length === 0 ? (
          <p className="muted">{MANUSCRIPT_REVIEW.noManuscript}</p>
        ) : (
          <ul className="search-hits">
            {result.records.map((row) => {
              const echoCount = findingGroups("echo", row.findings) + findingGroups("near_echo", row.findings);
              const repetitionCount =
                findingGroups("repeated_phrase", row.findings) + findingGroups("repeated_opening", row.findings);
              const rhythmFindings = row.findings.filter((f) => f.kind === "long_sentence");
              if (!row.findings.length) return null;
              return (
                <li key={row.id} className="search-hit">
                  <div className="search-hit-head">
                    <span className="search-hit-title">
                      <Link href={`${base}/records/${encodeURIComponent(row.id)}`}>{row.title}</Link>
                    </span>
                    <span className="small muted">
                      {RECORD_TYPE_LABELS[row.type]}
                      {row.parentTitle ? ` · ${MANUSCRIPT_REVIEW.inParent(row.parentTitle)}` : null}
                      {` · ${MANUSCRIPT_REVIEW.revisionPin(row.currentRevision)}`}
                    </span>
                  </div>
                  <p className="small muted">
                    {MANUSCRIPT_REVIEW.recordLead(row.words)}
                    {MANUSCRIPT_REVIEW.recordHitEcho(echoCount)}
                    {MANUSCRIPT_REVIEW.recordHitRepetition(repetitionCount)}
                    {MANUSCRIPT_REVIEW.recordHitLongSentences(rhythmFindings.length)}
                  </p>
                  <ul className="style-check-list compact">
                    {row.findings.slice(0, 12).map((finding, i) => (
                      <li key={`${row.id}-${finding.start}-${finding.kind}-${i}`}>
                        <span className="badge subtle">{KIND_LABEL[finding.kind]}</span>{" "}
                        <Link
                          href={`${base}/records/${encodeURIComponent(row.id)}?${new URLSearchParams({
                            mraStart: String(finding.start),
                            mraEnd: String(finding.end),
                            mraRevision: String(row.currentRevision),
                            mraBody: row.savedBodyIdentity,
                          })}`}
                        >
                          {MANUSCRIPT_REVIEW.openFinding}
                        </Link>
                        <span className="small muted"> {finding.detail}</span>
                      </li>
                    ))}
                    {row.findings.length > 12 ? (
                      <li className="muted small">…and {row.findings.length - 12} more</li>
                    ) : null}
                  </ul>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}