"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Atoms/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { WORLD } from "@/ui/labels";
import { ReferenceCollectionCard, type ReferenceCollectionCardModel } from "./ReferenceCollectionCard";
import { ReferenceCollectionTable, type ReferenceCollectionTableRow } from "./ReferenceCollectionTable";
import "./referenceWorkspace.css";

export function ReferenceCollection({
  cards,
  tableRows,
  view = "cards",
  emptyLabel = WORLD.emptyWorld,
  tableCaption,
  onViewChange,
}: {
  cards: readonly ReferenceCollectionCardModel[];
  tableRows: readonly ReferenceCollectionTableRow[];
  view?: "cards" | "list";
  emptyLabel?: string;
  tableCaption: string;
  onViewChange?: (view: "cards" | "list") => void;
}) {
  const [previewId, setPreviewId] = useState<string | null>(null);
  const preview = cards.find((card) => card.id === previewId) ?? null;

  if (!cards.length) {
    return <EmptyState>{emptyLabel}</EmptyState>;
  }

  return (
    <div className="rw-root rw-collection">
      <div className="rw-collection-toolbar" role="group" aria-label={WORLD.viewToggle}>
        <Button
          type="button"
          size="sm"
          variant={view === "cards" ? "primary" : "secondary"}
          aria-pressed={view === "cards"}
          onClick={() => onViewChange?.("cards")}
        >
          {WORLD.viewCards}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={view === "list" ? "primary" : "secondary"}
          aria-pressed={view === "list"}
          onClick={() => onViewChange?.("list")}
        >
          {WORLD.viewList}
        </Button>
        <p className="rw-muted">{WORLD.resultCount(cards.length)}</p>
      </div>
      {view === "list" ? (
        <ReferenceCollectionTable rows={tableRows} caption={tableCaption} />
      ) : (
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
      )}
      {preview && view === "cards" ? (
        <aside className="rw-profile" aria-label={WORLD.referencePreview}>
          <h2 className="rw-record-title">{preview.title}</h2>
          <p className="rw-profile-summary">{preview.excerpt}</p>
          <Button type="button" variant="secondary" onClick={() => setPreviewId(null)}>
            {WORLD.closePreview}
          </Button>
        </aside>
      ) : null}
    </div>
  );
}
