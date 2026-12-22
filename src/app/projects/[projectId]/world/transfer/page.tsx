import { notFound } from "next/navigation";
import { ProjectPageHeader } from "@/components/library/ProjectPageHeader";
import { Banner } from "@/components/ui/Banner";
import { Button, ButtonLink } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { EmptyState } from "@/components/ui/EmptyState";
import { getDb } from "@/server/db";
import { previewOwnershipTransfer } from "@/server/services/ownershipTransferService";
import { findProject } from "@/server/services/projectService";
import { LIVE_RECORD } from "@/server/services/trashFilters";
import { isTransferableWorldReferenceType } from "@/domain/ownershipTransfer";
import { OWNERSHIP_TRANSFER, WORLD } from "@/ui/labels";
import { worldSurfaceCrumbs } from "@/ui/worldDestinations";
import { applyOwnershipTransferFormAction } from "./transfer-actions";

export const dynamic = "force-dynamic";

function many(value: string | string[] | undefined): string[] {
  if (!value) return [];
  return (Array.isArray(value) ? value : [value]).map((item) => item.trim()).filter(Boolean);
}

export default async function TransferReferencesPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { projectId } = await params;
  const query = await searchParams;
  const db = getDb();
  const project = await findProject(db, projectId);
  if (!project) notFound();

  const sources = (
    await db.record.findMany({
      where: { projectId, ...LIVE_RECORD },
      orderBy: [{ title: "asc" }, { id: "asc" }],
      select: { id: true, title: true, type: true },
    })
  ).filter((record) => isTransferableWorldReferenceType(record.type));
  const ownedIds = new Set(sources.map((record) => record.id));
  const destinations = await db.project.findMany({
    where: { workspaceId: project.workspaceId, trashedAt: null, id: { not: projectId } },
    orderBy: [{ title: "asc" }, { id: "asc" }],
    select: { id: true, title: true },
  });

  const recordIds = many(query.recordId).filter((id) => ownedIds.has(id));
  const destinationId = many(query.destinationId)[0] ?? "";
  const showPreview = query.preview === "1";
  const previewed =
    showPreview && recordIds.length && destinationId
      ? await previewOwnershipTransfer(db, {
          viewingProjectId: projectId,
          destinationProjectId: destinationId,
          recordIds,
        })
      : null;

  const crumbs = worldSurfaceCrumbs(projectId, "references", OWNERSHIP_TRANSFER.heading);
  const apply = applyOwnershipTransferFormAction.bind(null, projectId);

  return (
    <>
      <ProjectPageHeader
        projectId={projectId}
        title={OWNERSHIP_TRANSFER.heading}
        crumbs={crumbs}
        description={OWNERSHIP_TRANSFER.lead}
      />
      {query.result === "transferred" ? <Banner tone="ok">{OWNERSHIP_TRANSFER.success}</Banner> : null}
      {query.result === "refused" ? <Banner tone="error">{OWNERSHIP_TRANSFER.refused}</Banner> : null}
      <p>{OWNERSHIP_TRANSFER.writesNothing}</p>
      <p>{OWNERSHIP_TRANSFER.keepDefault}</p>
      <p>{OWNERSHIP_TRANSFER.identityNote}</p>
      <p>{OWNERSHIP_TRANSFER.dependentsNote}</p>

      {sources.length === 0 || destinations.length === 0 ? (
        <EmptyState>{sources.length === 0 ? OWNERSHIP_TRANSFER.emptySources : OWNERSHIP_TRANSFER.emptyDestinations}</EmptyState>
      ) : (
        <form method="get" className="reference-copy-form">
          <fieldset>
            <legend>{OWNERSHIP_TRANSFER.sourcesHeading}</legend>
            {sources.map((record) => (
              <Checkbox
                key={record.id}
                name="recordId"
                value={record.id}
                defaultChecked={recordIds.includes(record.id)}
                label={record.title}
              />
            ))}
          </fieldset>
          <fieldset>
            <legend>{OWNERSHIP_TRANSFER.destinationHeading}</legend>
            {destinations.map((destination) => (
              <label key={destination.id}>
                <input
                  type="radio"
                  name="destinationId"
                  value={destination.id}
                  defaultChecked={destinationId === destination.id}
                />{" "}
                {destination.title}
              </label>
            ))}
          </fieldset>
          <input type="hidden" name="preview" value="1" />
          <Button type="submit">{OWNERSHIP_TRANSFER.previewAction}</Button>
        </form>
      )}

      {previewed?.status === "rejected" ? (
        <Banner tone="error">{previewed.issues.map((issue) => issue.message).join(" ")}</Banner>
      ) : null}

      {previewed?.status === "ready" ? (
        <section>
          <h2>{OWNERSHIP_TRANSFER.previewAction}</h2>
          {previewed.preview.items.map((item) => (
            <article key={item.recordId}>
              <h3>
                {item.title}: {item.fromTitle} → {item.toTitle}
              </h3>
              <p>{OWNERSHIP_TRANSFER.revision(item.currentRevision)}</p>
              <p>{OWNERSHIP_TRANSFER.scope(item.storedScope)}</p>
              <p>{OWNERSHIP_TRANSFER.images(item.imageIds.length)}</p>
              {item.dependents.length ? (
                <ul>
                  {item.dependents.map((dependent) => (
                    <li key={dependent.id}>{dependent.explanation}</li>
                  ))}
                </ul>
              ) : (
                <p>{OWNERSHIP_TRANSFER.noDependents}</p>
              )}
              {item.blockers.length ? (
                <Banner tone="warn">{item.blockers.join(" ")}</Banner>
              ) : null}
            </article>
          ))}
          {previewed.preview.availability.length ? (
            <ul>
              {previewed.preview.availability.map((row) => (
                <li key={`${row.recordId}:${row.viewingProjectId}`}>
                  {OWNERSHIP_TRANSFER.availabilityItem(
                    row.recordTitle,
                    row.viewingTitle,
                    row.currentAvailable,
                    row.hypotheticalAvailable,
                  )}
                </li>
              ))}
            </ul>
          ) : null}
          {previewed.preview.canApply ? (
            <form action={apply}>
              {previewed.preview.recordIds.map((id) => (
                <input key={id} type="hidden" name="recordId" value={id} />
              ))}
              <input type="hidden" name="destinationProjectId" value={previewed.preview.destinationProjectId} />
              <input type="hidden" name="previewToken" value={previewed.preview.previewToken} />
              <Checkbox name="confirmed" value="1" label={OWNERSHIP_TRANSFER.confirmLabel} />
              <Button type="submit">{OWNERSHIP_TRANSFER.confirmApply}</Button>
            </form>
          ) : (
            <Banner tone="warn">{OWNERSHIP_TRANSFER.blocked}</Banner>
          )}
        </section>
      ) : null}

      <p>
        <ButtonLink variant="secondary" href={`/projects/${encodeURIComponent(projectId)}/world`}>
          {WORLD.references}
        </ButtonLink>
      </p>
    </>
  );
}
