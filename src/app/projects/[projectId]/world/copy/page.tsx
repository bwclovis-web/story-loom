import { notFound } from "next/navigation";
import { ProjectPageHeader } from "@/components/library/ProjectPageHeader";
import { Banner } from "@/components/ui/Banner";
import { Button, ButtonLink } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { EmptyState } from "@/components/ui/EmptyState";
import { TextField } from "@/components/ui/TextField";
import { referenceCopyRenameKey } from "@/domain/referenceCopy";
import { getDb } from "@/server/db";
import { findProject } from "@/server/services/projectService";
import { previewReferenceCopy } from "@/server/services/referenceCopyService";
import { listAvailableReferences } from "@/server/services/seriesBibleService";
import { REFERENCE_COPY, WORLD } from "@/ui/labels";
import { worldSurfaceCrumbs } from "@/ui/worldDestinations";
import { ReferenceRemapForm } from "@/components/world/ReferenceRemapForm";
import { listLiveReferenceCopies, previewReferenceRemap } from "@/server/services/referenceRemapService";
import { applyReferenceCopyFormAction } from "./copy-actions";
import { applyReferenceRemapFormAction } from "./remap-actions";

export const dynamic = "force-dynamic";

function many(value: string | string[] | undefined): string[] {
  if (!value) return [];
  return (Array.isArray(value) ? value : [value]).map((item) => item.trim()).filter(Boolean);
}

export default async function CopyReferencesPage({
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

  const sources = (await listAvailableReferences(db, projectId, { worldOnly: true })).filter(
    (entry) => entry.record.projectId === projectId || entry.isShared,
  );
  const destinations = await db.project.findMany({
    where: { workspaceId: project.workspaceId, trashedAt: null },
    orderBy: [{ title: "asc" }, { id: "asc" }],
    select: { id: true, title: true },
  });

  const sourceIds = many(query.sourceId);
  const destinationIds = many(query.destinationId);
  const protectCopies = query.protect === "1";
  const showPreview = query.preview === "1";
  const renames: Record<string, string> = {};
  for (const [key, value] of Object.entries(query)) {
    if (!key.startsWith("rename:") || typeof value !== "string") continue;
    renames[key.slice("rename:".length)] = value;
  }

  const previewed =
    showPreview && sourceIds.length && destinationIds.length
      ? await previewReferenceCopy(db, {
          viewingProjectId: projectId,
          sourceRecordIds: sourceIds,
          destinationProjectIds: destinationIds,
          renames,
          protectCopies,
        })
      : null;

  const crumbs = worldSurfaceCrumbs(projectId, "references", REFERENCE_COPY.heading);
  const apply = applyReferenceCopyFormAction.bind(null, projectId);
  const remapApply = applyReferenceRemapFormAction.bind(null, projectId);
  const remapSourceId = many(query.remapSourceId)[0] ?? sourceIds[0] ?? "";
  const remapCopyId = many(query.remapCopyId)[0] ?? "";
  const remapCopies = remapSourceId ? await listLiveReferenceCopies(db, remapSourceId, project.workspaceId) : [];
  const remapPreviewed =
    query.remapPreview === "1" && remapSourceId && remapCopyId
      ? await previewReferenceRemap(db, {
          viewingProjectId: projectId,
          sourceRecordId: remapSourceId,
          copyRecordId: remapCopyId,
          dependentIds: [],
        })
      : null;

  return (
    <>
      <ProjectPageHeader
        projectId={projectId}
        title={REFERENCE_COPY.heading}
        crumbs={crumbs}
        description={REFERENCE_COPY.lead}
      />
      {query.result === "copied" ? <Banner tone="ok">{REFERENCE_COPY.success}</Banner> : null}
      {query.result === "refused" ? <Banner tone="error">{REFERENCE_COPY.refused}</Banner> : null}
      {query.result === "remapped" ? <Banner tone="ok">{REFERENCE_COPY.remapSuccess}</Banner> : null}
      {query.result === "remap-confirm" ? <Banner tone="warn">{REFERENCE_COPY.remapConfirm}</Banner> : null}
      {query.result === "remap-refused" ? <Banner tone="error">{REFERENCE_COPY.remapRefused}</Banner> : null}
      <p>{REFERENCE_COPY.writesNothing}</p>
      <p>{REFERENCE_COPY.draftNote}</p>
      <p>{REFERENCE_COPY.scopeNote}</p>
      <p>{REFERENCE_COPY.dependentsNote}</p>
      <p>{REFERENCE_COPY.remapNote}</p>

      {sources.length === 0 ? (
        <EmptyState>{REFERENCE_COPY.emptySources}</EmptyState>
      ) : (
        <form method="get" className="reference-copy-form">
          <fieldset>
            <legend>{REFERENCE_COPY.sourcesHeading}</legend>
            {sources.map((entry) => (
              <Checkbox
                key={entry.record.id}
                name="sourceId"
                value={entry.record.id}
                defaultChecked={sourceIds.includes(entry.record.id)}
                label={entry.record.title}
              />
            ))}
          </fieldset>
          <fieldset>
            <legend>{REFERENCE_COPY.destinationsHeading}</legend>
            {destinations.map((destination) => (
              <Checkbox
                key={destination.id}
                name="destinationId"
                value={destination.id}
                defaultChecked={destinationIds.includes(destination.id)}
                label={destination.title}
              />
            ))}
          </fieldset>
          <Checkbox name="protect" value="1" defaultChecked={protectCopies} label={REFERENCE_COPY.protectCopies} />
          <input type="hidden" name="preview" value="1" />
          <Button type="submit">{REFERENCE_COPY.previewAction}</Button>
        </form>
      )}

      {previewed?.status === "rejected" ? (
        <Banner tone="error">{previewed.issues.map((issue) => issue.message).join(" ")}</Banner>
      ) : null}

      {previewed?.status === "ready" ? (
        <section>
          <h2>{REFERENCE_COPY.previewAction}</h2>
          {previewed.preview.items.map((item) => (
            <article key={`${item.sourceRecordId}:${item.destinationProjectId}`}>
              <h3>
                {item.sourceTitle} → {item.destinationTitle}
              </h3>
              <p>{REFERENCE_COPY.sourceRevision(item.sourceRevision)}</p>
              <p>{REFERENCE_COPY.originalCanon(item.sourceAuthorityStatus)}</p>
              <p>{REFERENCE_COPY.images(item.imageCount)}</p>
              {item.aliases.length ? <p>Aliases: {item.aliases.join(", ")}</p> : null}
              {item.structuredRefs.length ? (
                <ul>
                  {item.structuredRefs.map((ref) => (
                    <li key={`${ref.kind}:${ref.id}`}>
                      {ref.kind === "relation" ? "Relationship" : "Structured reference"}: {ref.title ?? "Unresolved"}
                      {ref.eligible ? "" : " — not eligible in the destination"}
                    </li>
                  ))}
                </ul>
              ) : null}
              {item.dependents.length ? (
                <ul>
                  {item.dependents.map((dependent, index) => (
                    <li key={`${dependent.kind}:${index}`}>
                      {dependent.label} stays on the original reference.
                    </li>
                  ))}
                </ul>
              ) : null}
              {item.blockers.map((blocker) => (
                <Banner key={blocker} tone="error">
                  {blocker}
                </Banner>
              ))}
            </article>
          ))}

          {previewed.preview.canApply ? (
            <form action={apply} className="reference-copy-form">
              {sourceIds.map((id) => (
                <input key={id} type="hidden" name="sourceRecordId" value={id} />
              ))}
              {destinationIds.map((id) => (
                <input key={id} type="hidden" name="destinationProjectId" value={id} />
              ))}
              {previewed.preview.items.map((item) => {
                const key = referenceCopyRenameKey(item.sourceRecordId, item.destinationProjectId);
                return <input key={key} type="hidden" name={`rename:${key}`} value={item.proposedTitle} />;
              })}
              {protectCopies ? <input type="hidden" name="protectCopies" value="1" /> : null}
              <input type="hidden" name="previewToken" value={previewed.preview.previewToken} />
              <Checkbox name="confirmed" value="1" label={REFERENCE_COPY.confirmLabel} />
              <Button type="submit">{REFERENCE_COPY.confirmApply}</Button>
            </form>
          ) : (
            <form method="get" className="reference-copy-form">
              {sourceIds.map((id) => (
                <input key={id} type="hidden" name="sourceId" value={id} />
              ))}
              {destinationIds.map((id) => (
                <input key={id} type="hidden" name="destinationId" value={id} />
              ))}
              {previewed.preview.items.map((item) => {
                const key = referenceCopyRenameKey(item.sourceRecordId, item.destinationProjectId);
                return (
                  <TextField
                    key={key}
                    name={`rename:${key}`}
                    label={REFERENCE_COPY.renameLabel(item.sourceTitle, item.destinationTitle)}
                    defaultValue={renames[key] ?? item.proposedTitle}
                  />
                );
              })}
              {protectCopies ? <input type="hidden" name="protect" value="1" /> : null}
              <input type="hidden" name="preview" value="1" />
              <Button type="submit">{REFERENCE_COPY.previewAction}</Button>
            </form>
          )}
        </section>
      ) : null}
      <section aria-labelledby="copy-remap-host">
        <h2 id="copy-remap-host">{REFERENCE_COPY.remapHeading}</h2>
        <p>{REFERENCE_COPY.remapLead}</p>
        <form method="get" className="reference-copy-form">
          <fieldset>
            <legend>{REFERENCE_COPY.remapSourceLegend}</legend>
            {sources.map((entry) => (
              <Checkbox
                key={`remap-source-${entry.record.id}`}
                name="remapSourceId"
                value={entry.record.id}
                defaultChecked={remapSourceId === entry.record.id}
                label={entry.record.title}
              />
            ))}
          </fieldset>
          {remapCopies.length ? (
            <fieldset>
              <legend>{REFERENCE_COPY.remapCopyLegend}</legend>
              {remapCopies.map((copy) => (
                <Checkbox
                  key={copy.recordId}
                  name="remapCopyId"
                  value={copy.recordId}
                  defaultChecked={remapCopyId === copy.recordId}
                  label={copy.title}
                />
              ))}
            </fieldset>
          ) : (
            <EmptyState>{REFERENCE_COPY.remapNoCopy}</EmptyState>
          )}
          <input type="hidden" name="remapPreview" value="1" />
          <Button type="submit">{REFERENCE_COPY.remapPreviewAction}</Button>
        </form>
        {remapPreviewed?.status === "rejected" ? (
          <Banner tone="error">{remapPreviewed.issues.map((issue) => issue.message).join(" ")}</Banner>
        ) : null}
        {remapPreviewed?.status === "ready" ? <ReferenceRemapForm preview={remapPreviewed.preview} action={remapApply} /> : null}
      </section>
      <p>
        <ButtonLink variant="secondary" href={`/projects/${encodeURIComponent(projectId)}/world`}>
          {WORLD.references}
        </ButtonLink>
      </p>
    </>
  );
}
