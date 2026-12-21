import { GlossaryTermForm } from "@/components/world/GlossaryTermForm";
import { WorldToolHeader } from "@/components/world/WorldToolHeader";
import { GLOSSARY } from "@/ui/labels";
import { worldSurfaceCrumbs } from "@/ui/worldDestinations";

export const dynamic = "force-dynamic";

export default async function NewGlossaryTermPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  return (
    <>
      <WorldToolHeader
        projectId={projectId}
        items={worldSurfaceCrumbs(projectId, "glossary", GLOSSARY.newTerm)}
        title={GLOSSARY.newTerm}
        lead={GLOSSARY.lead}
      />
      <GlossaryTermForm
        projectId={projectId}
        home
        values={{
          title: "",
          body: "",
          definition: "",
          alternatives: "",
          pronunciation: "",
          usageExamples: "",
          dialogueExamples: "",
          categories: "",
          associations: "",
          citations: "",
          visibility: "author",
          authorityStatus: "draft",
          worldScope: "",
        }}
      />
    </>
  );
}
