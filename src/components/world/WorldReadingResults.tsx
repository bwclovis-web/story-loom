"use client";

import { useEffect, useId, useState } from "react";
import { ReferenceCollectionCard, type ReferenceCollectionCardModel } from "@/components/world/referenceWorkspaceUi";
import { WorldReferencePreview } from "@/components/world/WorldReferencePreview";
import { WORLD } from "@/ui/labels";
import { categoryLabel, taxonomyPlacementLabel } from "@/ui/world";
import type { WorldHubRecord } from "@/world/hubDiscovery";
import { seriesBookLabel } from "@/world/seriesHome";
import "@/components/world/referenceWorkspaceUi/referenceWorkspace.css";

function taxonomyPrimaryLabel(record: WorldHubRecord): string | null {
  if (!record.taxonomy.primaryCategory) return null;
  const primary = record.taxonomy.primarySubcategory
    ? { category: record.taxonomy.primaryCategory, subcategory: record.taxonomy.primarySubcategory }
    : { category: record.taxonomy.primaryCategory };
  return taxonomyPlacementLabel(primary);
}

function scopeLabel(record: WorldHubRecord): string | null {
  if (record.worldScope === "book") return WORLD.scopeBook;
  if (record.worldScope === "series") return WORLD.scopeSeries;
  return WORLD.scopeUnset;
}

function cardFromRecord(
  projectId: string,
  record: WorldHubRecord,
  imageSrc: string | null,
): ReferenceCollectionCardModel {
  const book = record.home ? seriesBookLabel(record.home) : null;
  return {
    id: record.id,
    href: `/projects/${encodeURIComponent(projectId)}/records/${encodeURIComponent(record.id)}`,
    title: record.title,
    excerpt: record.excerpt,
    typeLabel: categoryLabel(record.type),
    taxonomyLabel: taxonomyPrimaryLabel(record),
    scopeLabel: scopeLabel(record),
    homeLabel: book ? WORLD.seriesLine(book) : null,
    authorityStatus: record.authorityStatus,
    isProtected: record.protected,
    revision: record.currentRevision,
    imageSrc,
    imageAlt: record.title,
  };
}

export function WorldReadingResults({
  projectId,
  records,
  imageByRecordId,
  seriesName = null,
}: {
  projectId: string;
  records: WorldHubRecord[];
  imageByRecordId: Record<string, string>;
  seriesName?: string | null;
}) {
  const [previewId, setPreviewId] = useState<string | null>(null);
  const panelId = useId();
  const preview = previewId ? records.find((row) => row.id === previewId) ?? null : null;
  const cards = records.map((record) => cardFromRecord(projectId, record, imageByRecordId[record.id] ?? null));

  useEffect(() => {
    if (previewId && !records.some((row) => row.id === previewId)) {
      setPreviewId(null);
    }
  }, [previewId, records]);

  useEffect(() => {
    if (!preview) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreviewId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [preview]);

  return (
    <div className={`rw-root world-reading-results${preview ? " has-preview" : ""}`}>
      <ul className="rw-card-grid">
        {cards.map((card) => (
          <li key={card.id}>
            <ReferenceCollectionCard
              record={card}
              selected={previewId === card.id}
              onPreview={() => setPreviewId(card.id)}
            />
          </li>
        ))}
      </ul>
      {preview ? (
        <div className="world-reading-preview-slot" id={panelId}>
          <WorldReferencePreview
            projectId={projectId}
            record={preview}
            imageSrc={imageByRecordId[preview.id] ?? null}
            seriesName={seriesName}
            onClose={() => setPreviewId(null)}
          />
        </div>
      ) : null}
    </div>
  );
}
