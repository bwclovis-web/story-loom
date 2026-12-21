"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { RadioGroup } from "@/components/ui/RadioGroup";
import {
  groupSeriesDetachBlockingDecisions,
  isSeriesDetachBoardCardKind,
  isSeriesDetachRemovableKind,
  SERIES_DETACH_MAP_IMAGE_KIND,
  type SeriesDetachDecision,
  type SeriesDetachItem,
} from "@/domain/seriesDetachPreview";
import { SERIES_DETACH } from "@/ui/labels";

export function SeriesDetachResolveForm({
  items,
  workspaceId,
  seriesId,
  projectId,
  previewToken,
  action,
}: {
  items: SeriesDetachItem[];
  workspaceId: string;
  seriesId: string;
  projectId: string;
  previewToken: string;
  action: (formData: FormData) => Promise<void>;
}) {
  const decisions = useMemo(() => groupSeriesDetachBlockingDecisions(items), [items]);
  const [choices, setChoices] = useState<Record<string, "keep" | "remove">>(() =>
    Object.fromEntries(decisions.map((decision) => [decision.key, "keep"])),
  );
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    setChoices(Object.fromEntries(decisions.map((decision) => [decision.key, "keep"])));
  }, [decisions]);

  if (decisions.length === 0) return null;

  const selectedCount = decisions.filter((decision) => choices[decision.key] === "remove").length;

  return (
    <section aria-labelledby="series-detach-resolve" className="series-detach-resolve">
      <h2 id="series-detach-resolve" ref={headingRef} tabIndex={-1}>
        {SERIES_DETACH.resolveHeading}
      </h2>
      <p>{SERIES_DETACH.resolveLead}</p>
      <form action={action}>
        <input type="hidden" name="workspaceId" value={workspaceId} />
        <input type="hidden" name="seriesId" value={seriesId} />
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="previewToken" value={previewToken} />
        <ul>
          {decisions.map((decision) => {
            const item = decision.primary;
            const removable = decision.items.every((row) => isSeriesDetachRemovableKind(row.kind));
            const mapImage = item.kind === SERIES_DETACH_MAP_IMAGE_KIND;
            const weaveCitation = item.kind === "weave_world_ref";
            const groupedCard = decision.items.length > 1 && decision.items.every((row) => isSeriesDetachBoardCardKind(row.kind));
            const citedTitles = [...new Set(decision.items.map((row) => row.recordTitle).filter(Boolean))].join(" / ");
            const citedTrashed = decision.items.some((row) => row.trashed);
            return (
              <li key={decision.key}>
                <p>{SERIES_DETACH.itemTitle(citedTitles || item.recordTitle, groupedCard ? "board_card" : item.kind)}</p>
                <p>
                  {SERIES_DETACH.itemFacts({
                    viewingTitle: item.viewingTitle,
                    containerTitle: item.containerTitle ?? null,
                    kind: groupedCard ? "board_card" : item.kind,
                    recordTitle: citedTitles || item.recordTitle,
                  })}
                </p>
                <p>{SERIES_DETACH.dependentPresent(item.kind)}</p>
                <p>{SERIES_DETACH.citedTrashStatus(citedTrashed)}</p>
                {citedTrashed ? <p>{SERIES_DETACH.trashedNote}</p> : null}
                <p>{consequenceFor(item.kind)}</p>
                {groupedCard ? <p>{SERIES_DETACH.groupedCardNote}</p> : null}
                {mapImage ? <p>{SERIES_DETACH.mapImageLimitation}</p> : null}
                {weaveCitation ? <p>{SERIES_DETACH.weaveCitationLimitation}</p> : null}
                <TechnicalDetails decision={decision} />
                {removable ? (
                  <>
                    <RadioGroup
                      legend={`${SERIES_DETACH.kindLabel(groupedCard ? "board_card" : item.kind)}: ${citedTitles || item.recordTitle || "Untitled reference"}`}
                      name={`choice:${decision.key}`}
                      value={choices[decision.key] ?? "keep"}
                      onValueChange={(value) =>
                        setChoices((current) => ({ ...current, [decision.key]: value === "remove" ? "remove" : "keep" }))
                      }
                      layout="cards"
                      options={[
                        { value: "keep", label: SERIES_DETACH.keepChoice, description: SERIES_DETACH.keepDescription },
                        {
                          value: "remove",
                          label: SERIES_DETACH.removeChoice,
                          description: SERIES_DETACH.removeDescription,
                        },
                      ]}
                    />
                    {choices[decision.key] === "remove"
                      ? decision.items.map((row) => (
                          <input key={row.id} type="hidden" name="selectedItemId" value={row.id} />
                        ))
                      : null}
                  </>
                ) : (
                  <p>
                    {SERIES_DETACH.keepChoice}.{" "}
                    {mapImage
                      ? SERIES_DETACH.mapImageLimitation
                      : weaveCitation
                        ? SERIES_DETACH.weaveCitationLimitation
                        : SERIES_DETACH.keepDescription}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        <div className="stack">
          <p>{SERIES_DETACH.resolveConfirmLead}</p>
          <Checkbox name="confirm" value="yes" required={selectedCount > 0} label={SERIES_DETACH.resolveConfirmLabel} />
          <div className="row">
            <Button type="submit" disabled={selectedCount === 0}>
              {SERIES_DETACH.resolveConfirmApply}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setChoices(Object.fromEntries(decisions.map((decision) => [decision.key, "keep"])));
                const keep = document.querySelector<HTMLInputElement>(
                  '.series-detach-resolve input[type="radio"][value="keep"]',
                );
                (keep ?? headingRef.current)?.focus();
              }}
            >
              {SERIES_DETACH.resolveCancel}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}

function TechnicalDetails({ decision }: { decision: SeriesDetachDecision }) {
  return (
    <details>
      <summary>{SERIES_DETACH.technicalSummary}</summary>
      {decision.items.map((item) => (
        <p key={item.id}>
          {SERIES_DETACH.technicalIds({
            itemId: item.id,
            dependentId: item.dependentId,
            recordId: item.recordId,
            kind: item.kind,
          })}
        </p>
      ))}
    </details>
  );
}

function consequenceFor(kind: string): string {
  if (kind === "world_map_pin") return SERIES_DETACH.consequencePin;
  if (kind === "board_card" || kind === "board_card_image") return SERIES_DETACH.consequenceCard;
  if (kind === "place_relation" || kind === "record_relation") return SERIES_DETACH.consequenceRelation;
  if (kind === SERIES_DETACH_MAP_IMAGE_KIND) return SERIES_DETACH.mapImageLimitation;
  if (kind === "weave_world_ref") return SERIES_DETACH.weaveCitationLimitation;
  return SERIES_DETACH.keepDescription;
}
