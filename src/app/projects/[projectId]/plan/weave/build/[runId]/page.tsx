import Link from "next/link";
import { notFound } from "next/navigation";
import { getAssistantConfig } from "@/server/assistantConfig";
import { getDb } from "@/server/db";
import { listManuscriptDrafts } from "@/server/services/draftService";
import { NotFoundError } from "@/server/services/errors";
import { getWeaveBuildRun } from "@/server/services/weaveBuildFromDraftService";
import { listWeaveGrids } from "@/server/services/weaveService";
import { SHELL, WEAVE } from "@/ui/labels";
import { BuildGridFromDraftForm } from "../../BuildGridFromDraft";

export const dynamic = "force-dynamic";

export default async function WeaveBuildRunPage({
  params,
}: {
  params: Promise<{ projectId: string; runId: string }>;
}) {
  const { projectId, runId } = await params;
  const db = getDb();
  let run;
  try {
    run = await getWeaveBuildRun(db, projectId, runId);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
  const assistant = getAssistantConfig().status;
  const [drafts, grids, chapters, rewritePins] = await Promise.all([
    listManuscriptDrafts(db, projectId).catch(() => []),
    listWeaveGrids(db, projectId).catch(() => []),
    db.record.findMany({
      where: { projectId, trashedAt: null, type: "manuscript_chapter" },
      select: { id: true, title: true, draftId: true },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    }),
    db.rewriteSourceLink.findMany({
      where: { projectId, to: { trashedAt: null }, from: { trashedAt: null } },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      include: {
        from: { select: { id: true, title: true } },
        to: { select: { id: true, title: true } },
      },
      take: 200,
    }),
  ]);
  const base = `/projects/${encodeURIComponent(projectId)}`;

  return (
    <>
      <nav aria-label="Breadcrumb" className="breadcrumbs">
        <ol>
          <li>
            <Link href={`${base}/plan`}>{SHELL.plan}</Link>
          </li>
          <li>
            <Link href={`${base}/plan/weave`}>{WEAVE.heading}</Link>
          </li>
          <li>
            <Link href={`${base}/plan/weave/build`}>{WEAVE.buildFromDraft}</Link>
          </li>
          <li>
            <span aria-current="page">{WEAVE.buildOpenReview}</span>
          </li>
        </ol>
      </nav>
      <header className="page-header">
        <h1>{WEAVE.buildFromDraft}</h1>
      </header>
      <BuildGridFromDraftForm
        projectId={projectId}
        drafts={drafts.map((d) => ({ id: d.id, label: d.label, kind: d.kind }))}
        chapters={chapters.map((c) => ({ id: c.id, title: c.title, draftId: c.draftId }))}
        grids={grids.map((g) => ({ id: g.id, title: g.title, viewKind: g.viewKind }))}
        rewritePins={rewritePins.map((p) => ({
          fromRecordId: p.from.id,
          fromTitle: p.from.title,
          toRecordId: p.to.id,
          toRevisionNumber: p.toRevisionNumber,
          toTitle: p.to.title,
        }))}
        assistantConfigured={assistant.configured}
        initialRun={run}
      />
    </>
  );
}
