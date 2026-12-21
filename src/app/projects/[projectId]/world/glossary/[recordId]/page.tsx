import { notFound } from "next/navigation";
import { GlossaryTermForm } from "@/components/world/GlossaryTermForm";
import { WorldToolHeader } from "@/components/world/WorldToolHeader";
import { getDb } from "@/server/db";
import { NotFoundError } from "@/server/services/errors";
import { getGlossaryTerm } from "@/server/services/glossaryService";
import { GLOSSARY } from "@/ui/labels";
import { worldSurfaceCrumbs } from "@/ui/worldDestinations";

export const dynamic = "force-dynamic";

export default async function GlossaryTermPage({
  params,
}: {
  params: Promise<{ projectId: string; recordId: string }>;
}) {
  const { projectId, recordId } = await params;
  const view = await getGlossaryTerm(getDb(), projectId, recordId).catch((error) => {
    if (error instanceof NotFoundError) return null;
    throw error;
  });
  if (!view) notFound();
  return (
    <>
      <WorldToolHeader
        projectId={projectId}
        items={worldSurfaceCrumbs(projectId, "glossary", view.record.title)}
        title={view.record.title}
        lead={GLOSSARY.lead}
      />
      <GlossaryTermForm
        projectId={projectId}
        recordId={view.record.id}
        home={view.home}
        citations={view.citations}
        values={{
          title: view.record.title,
          body: view.record.body,
          definition: view.term.definition,
          alternatives: view.term.alternatives.join("\n"),
          pronunciation: view.term.pronunciation,
          usageExamples: view.term.examples.filter((item) => item.kind === "usage").map((item) => item.text).join("\n"),
          dialogueExamples: view.term.examples.filter((item) => item.kind === "dialogue").map((item) => item.text).join("\n"),
          categories: view.term.categories.join(", "),
          associations: view.term.associations
            .map((item) => [item.kind, item.recordId ?? "", item.label ?? ""].join("|"))
            .join("\n"),
          citations: view.term.citations.join("\n"),
          visibility: view.term.visibility,
          authorityStatus: view.record.authorityStatus,
          worldScope: view.record.worldScope ?? "",
          expectedRevision: view.record.currentRevision,
        }}
      />
    </>
  );
}
