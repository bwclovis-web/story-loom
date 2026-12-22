"use client";

import { EditorView } from "@codemirror/view";
import { useEffect, useMemo, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Atoms/Button";
import { Banner } from "@/components/ui/Banner";
import { MenuPopover } from "@/components/ui/MenuPopover";
import { SENSORY_ANALYSIS } from "@/ui/labels";
import {
  SENSORY_CATEGORIES,
  type SensoryCategory,
  type SensoryOccurrence,
} from "@/writing/sensoryAnalysis";
import {
  resolveSensoryWritePanelState,
  sensoryBookReportHref,
  sensoryWriteManuscriptBodyUnsaved,
  sensoryWriteOccurrenceHref,
  sensoryWritePanelPin,
  type SensoryWritePanelLive,
} from "@/writing/sensoryWritePanel";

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

function readLiveEditor(): SensoryWritePanelLive | null {
  if (typeof document === "undefined") return null;
  const form = document.querySelector("form.write-form");
  if (!(form instanceof HTMLFormElement)) return null;
  const body = form.querySelector('input[name="body"]');
  const revision = form.querySelector('input[name="expectedRevision"]');
  const savedBody = form.querySelector("input[data-saved-manuscript-body]");
  if (
    !(body instanceof HTMLInputElement) ||
    !(revision instanceof HTMLInputElement) ||
    !(savedBody instanceof HTMLInputElement)
  ) {
    return null;
  }
  const revisionNumber = Number(revision.value);
  if (!Number.isInteger(revisionNumber) || revisionNumber < 1) return null;
  return {
    revision: revisionNumber,
    body: body.value,
    unsaved: sensoryWriteManuscriptBodyUnsaved(body.value, savedBody.value),
  };
}

function jumpInEditor(start: number, end: number): boolean {
  const form = document.querySelector("form.write-form");
  const host = form?.querySelector(".markdown-editor.manuscript-text");
  const editor = host?.querySelector(".cm-editor");
  if (!(editor instanceof HTMLElement)) return false;
  const view = EditorView.findFromDOM(editor);
  if (!view) return false;
  const liveBody = form?.querySelector('input[name="body"]');
  if (!(liveBody instanceof HTMLInputElement)) return false;
  // Nested scenes make the composed document longer than the saved chapter.
  // In that case the existing query-pin path maps offsets correctly.
  if (view.state.doc.toString() !== liveBody.value) return false;
  const safeEnd = Math.min(end, view.state.doc.length);
  const safeStart = Math.min(start, safeEnd);
  view.dispatch({
    selection: { anchor: safeStart, head: safeEnd },
    scrollIntoView: true,
  });
  view.focus();
  return true;
}

export function SensoryWritePanel({
  projectId,
  recordId,
  revision,
  body,
}: {
  projectId: string;
  recordId: string;
  revision: number;
  body: string;
}) {
  const initialPin = useMemo(() => sensoryWritePanelPin(revision, body), [revision, body]);
  const [live, setLive] = useState<SensoryWritePanelLive | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const sync = () => setLive(readLiveEditor());
    sync();
    const form = document.querySelector("form.write-form");
    form?.addEventListener("input", sync);
    const timer = window.setInterval(sync, 400);
    return () => {
      form?.removeEventListener("input", sync);
      window.clearInterval(timer);
    };
  }, [recordId]);

  const state = resolveSensoryWritePanelState(initialPin, live);
  const occurrencesByCategory = useMemo(() => {
    const map = new Map<SensoryCategory, SensoryOccurrence[]>();
    for (const category of SENSORY_CATEGORIES) map.set(category, []);
    for (const occurrence of state.report.occurrences) {
      map.get(occurrence.category)?.push(occurrence);
    }
    return map;
  }, [state.report.occurrences]);

  const jump = (occurrence: SensoryOccurrence) => {
    if (!state.canJump) return;
    if (jumpInEditor(occurrence.start, occurrence.end)) {
      setOpen(false);
      return;
    }
    window.location.assign(sensoryWriteOccurrenceHref(projectId, recordId, state.pin, occurrence));
  };

  return (
    <MenuPopover
      label={SENSORY_ANALYSIS.heading}
      role="dialog"
      align="end"
      open={open}
      onOpenChange={setOpen}
      className="sensory-write-launch"
      menuClassName="sensory-write-panel"
      trigger={
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={SENSORY_ANALYSIS.heading}
          onMouseDown={(event) => event.preventDefault()}
        >
          {SENSORY_ANALYSIS.writePanelToggle}
        </Button>
      }
    >
      <div className="sensory-write-panel-body stack small">
        <p className="sensory-write-panel-title">{SENSORY_ANALYSIS.heading}</p>
        <p className="muted" style={{ margin: 0 }}>
          {SENSORY_ANALYSIS.writePanelLead}
        </p>
        <p className="small muted" style={{ margin: 0 }}>
          {SENSORY_ANALYSIS.revisionPin(state.pin.revision)} · {SENSORY_ANALYSIS.recordLead(state.report.words)}{" "}
          {SENSORY_ANALYSIS.noQuota}
        </p>
        {state.stale ? (
          <Banner tone="warn">
            {SENSORY_ANALYSIS.writePanelStale}{" "}
            <ButtonLink href={sensoryBookReportHref(projectId)} variant="secondary" size="sm">
              {SENSORY_ANALYSIS.writePanelBookReport}
            </ButtonLink>
          </Banner>
        ) : null}
        <p className="small">
          <ButtonLink href={sensoryBookReportHref(projectId)} variant="secondary" size="sm">
            {SENSORY_ANALYSIS.writePanelBookReport}
          </ButtonLink>
        </p>
        {SENSORY_CATEGORIES.map((category) => {
          const list = occurrencesByCategory.get(category) ?? [];
          return (
            <details key={category}>
              <summary>
                {CATEGORY_LABEL[category]}{" "}
                <span className="muted">
                  ({SENSORY_ANALYSIS.count}: {state.report.counts[category]})
                </span>
              </summary>
              {list.length === 0 ? (
                <p className="muted">{SENSORY_ANALYSIS.noOccurrences}</p>
              ) : (
                <ul className="style-check-list">
                  {list.map((occurrence, index) => (
                    <li key={`${category}-${occurrence.start}-${occurrence.end}-${index}`}>
                      <button
                        type="button"
                        className="linklike menu-item"
                        disabled={!state.canJump}
                        onClick={() => jump(occurrence)}
                      >
                        {SENSORY_ANALYSIS.openOccurrence(occurrence.term)}
                      </button>
                      <span className="small muted"> {occurrence.sentence}</span>
                    </li>
                  ))}
                </ul>
              )}
            </details>
          );
        })}
        <p className="small muted">{SENSORY_ANALYSIS.limitation}</p>
      </div>
    </MenuPopover>
  );
}
