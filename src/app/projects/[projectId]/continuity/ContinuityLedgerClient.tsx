"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { StoryHealthSummary } from "@/components/continuity";
import { Banner } from "@/components/ui/Banner";
import { Button, ButtonLink } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { EmptyState } from "@/components/ui/EmptyState";
import { PinnedEvidenceLinks } from "@/components/writing/ManuscriptTargetLinks";
import {
  summarizeStoryHealth,
  type ContinuityCategory,
  type ContinuityItem,
  type ContinuityKind,
  type ContinuitySeverity,
} from "@/domain/storyHealth";
import { CONTINUITY } from "@/ui/labels";
import { canvasReturnPath } from "@/world/canvasReturn";
import { clearContinuitySuppressionAction, suppressContinuityAction } from "./actions";

const KIND_ORDER: ContinuityKind[] = [
  "timeline_cycle",
  "draft_in_canon",
  "dangling_weave",
  "timeline_order",
  "character_state_conflict",
  "world_contradiction",
  "missing_ref",
  "fact",
  "story_evidence",
  "unresolved",
  "continuity_note",
  "character_knowledge",
  "character_limitation",
  "forgotten_arc",
  "character_identity",
  "open_question",
  "comment",
  "review",
];

const CATEGORIES: { id: ContinuityCategory | "all"; label: string }[] = [
  { id: "all", label: CONTINUITY.filterAll },
  { id: "bible", label: CONTINUITY.filterBible },
  { id: "stale", label: CONTINUITY.filterStale },
  { id: "timeline", label: CONTINUITY.filterTimeline },
  { id: "weave", label: CONTINUITY.filterWeave },
  { id: "manuscript", label: CONTINUITY.filterManuscript },
];

const SEVERITIES: { id: ContinuitySeverity | "all"; label: string }[] = [
  { id: "all", label: CONTINUITY.severityAll },
  { id: "error", label: CONTINUITY.severityError },
  { id: "warn", label: CONTINUITY.severityWarn },
  { id: "info", label: CONTINUITY.severityInfo },
];

function kindHeading(kind: ContinuityKind): string {
  return CONTINUITY.kinds[kind];
}

function parseCategory(value: string | undefined): ContinuityCategory | "all" {
  if (value === "bible" || value === "manuscript" || value === "timeline" || value === "weave" || value === "stale") {
    return value;
  }
  return "all";
}

function parseSeverity(value: string | undefined): ContinuitySeverity | "all" {
  if (value === "error" || value === "warn" || value === "info") return value;
  return "all";
}

function syncContinuityUrl(
  projectId: string,
  opts: {
    finding: string | null;
    category: ContinuityCategory | "all";
    severity: ContinuitySeverity | "all";
    suppressed: boolean;
  },
) {
  const href = canvasReturnPath(projectId, "continuity", opts.finding ?? "", null, null, {
    finding: opts.finding,
    category: opts.category === "all" ? null : opts.category,
    severity: opts.severity === "all" ? null : opts.severity,
    suppressed: opts.suppressed,
  });
  if (typeof window !== "undefined" && window.location.pathname + window.location.search !== href) {
    window.history.replaceState(null, "", href);
  }
}

export function ContinuityLedgerClient({
  projectId,
  items,
  initialCategory,
  initialSeverity,
  initialShowSuppressed = false,
  initialFinding = null,
}: {
  projectId: string;
  items: ContinuityItem[];
  initialCategory?: string;
  initialSeverity?: string;
  initialShowSuppressed?: boolean;
  initialFinding?: string | null;
}) {
  const [category, setCategory] = useState<ContinuityCategory | "all">(() => parseCategory(initialCategory));
  const [severity, setSeverity] = useState<ContinuitySeverity | "all">(() => parseSeverity(initialSeverity));
  const [showSuppressed, setShowSuppressed] = useState(initialShowSuppressed);
  const [selectedFinding, setSelectedFinding] = useState<string | null>(initialFinding);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const health = useMemo(() => summarizeStoryHealth(items), [items]);

  const visible = useMemo(() => {
    return items.filter((item) => {
      if (!showSuppressed && item.suppressed) return false;
      if (category !== "all" && item.category !== category) return false;
      if (severity !== "all" && item.severity !== severity) return false;
      return true;
    });
  }, [items, category, severity, showSuppressed]);

  const grouped = useMemo(() => {
    return KIND_ORDER.map((kind) => ({
      kind,
      rows: visible.filter((i) => i.kind === kind),
    })).filter((g) => g.rows.length > 0);
  }, [visible]);

  useEffect(() => {
    syncContinuityUrl(projectId, {
      finding: selectedFinding,
      category,
      severity,
      suppressed: showSuppressed,
    });
  }, [projectId, selectedFinding, category, severity, showSuppressed]);

  useEffect(() => {
    if (!initialFinding) return;
    const el = document.getElementById(`continuity-finding-${encodeURIComponent(initialFinding)}`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [initialFinding]);

  const onSuppress = (issueKey: string, reason: "intentional" | "resolved" | "ignored") =>
    startTransition(async () => {
      setError(null);
      const result = await suppressContinuityAction(projectId, issueKey, reason);
      if (!result.ok) setError(result.message ?? CONTINUITY.actionFailed);
    });

  const onClear = (issueKey: string) =>
    startTransition(async () => {
      setError(null);
      const result = await clearContinuitySuppressionAction(projectId, issueKey);
      if (!result.ok) setError(result.message ?? CONTINUITY.actionFailed);
    });

  return (
    <div className="stack">
      <StoryHealthSummary
        health={health}
        onFilterSeverity={(value) => {
          setSeverity(value);
          setShowSuppressed(false);
        }}
        onFilterCategory={(value) => {
          setCategory(value);
          setShowSuppressed(false);
        }}
      />

      <div className="panel stack">
        <h2 style={{ margin: 0, fontSize: "1rem" }}>{CONTINUITY.ledgerTitle}</h2>
        <div className="row" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
          <label className="inline">
            {CONTINUITY.filterCategory}
            <select value={category} onChange={(e) => setCategory(e.target.value as ContinuityCategory | "all")} disabled={pending}>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="inline">
            {CONTINUITY.filterSeverity}
            <select value={severity} onChange={(e) => setSeverity(e.target.value as ContinuitySeverity | "all")} disabled={pending}>
              {SEVERITIES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <Checkbox
            checked={showSuppressed}
            onChange={(e) => setShowSuppressed(e.target.checked)}
            disabled={pending}
            label={CONTINUITY.showSuppressed}
          />
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          {CONTINUITY.ledgerNote}
        </p>
        {items.some((item) => item.kind.startsWith("character_") || item.kind === "forgotten_arc") ? (
          <p className="small muted" style={{ margin: 0 }}>
            {CONTINUITY.characterLead}
          </p>
        ) : null}
        {items.some((item) => item.kind === "world_contradiction") ? (
          <p className="small muted" style={{ margin: 0 }}>
            {CONTINUITY.worldContradictionLead}
          </p>
        ) : null}
      </div>

      {error ? <Banner tone="error">{error}</Banner> : null}

      {grouped.length === 0 ? (
        <EmptyState as="div" className="continuity-empty">
          <p>{showSuppressed ? CONTINUITY.noneSuppressed : CONTINUITY.none}</p>
          {!showSuppressed ? (
            <>
              <p className="small muted">{CONTINUITY.noneLead}</p>
              <div className="row" style={{ flexWrap: "wrap", gap: "0.5rem" }}>
                <ButtonLink href={`/projects/${encodeURIComponent(projectId)}/write`}>{CONTINUITY.noneWrite}</ButtonLink>
                <ButtonLink variant="secondary" href={`/projects/${encodeURIComponent(projectId)}/world`}>
                  {CONTINUITY.noneWorld}
                </ButtonLink>
                <ButtonLink variant="secondary" href={`/projects/${encodeURIComponent(projectId)}/world/events`}>
                  {CONTINUITY.noneEvents}
                </ButtonLink>
              </div>
            </>
          ) : null}
        </EmptyState>
      ) : (
        grouped.map((group) => (
          <section key={group.kind} className="panel" aria-labelledby={`continuity-${group.kind}`}>
            <h2 id={`continuity-${group.kind}`}>{kindHeading(group.kind)}</h2>
            <ul className="stack" style={{ listStyle: "none", padding: 0, gap: "0.75rem" }}>
              {group.rows.map((row) => {
                const selected = selectedFinding === row.key;
                const returnPath = canvasReturnPath(projectId, "continuity", row.key, null, null, {
                  finding: row.key,
                  category: category === "all" ? null : category,
                  severity: severity === "all" ? null : severity,
                  suppressed: showSuppressed,
                });
                return (
                  <li
                    key={row.key}
                    id={`continuity-finding-${encodeURIComponent(row.key)}`}
                    className="stack"
                    style={{
                      gap: "0.25rem",
                      outline: selected ? "2px solid var(--color-accent)" : undefined,
                      outlineOffset: selected ? "4px" : undefined,
                      borderRadius: selected ? "4px" : undefined,
                    }}
                  >
                    <div className="row" style={{ flexWrap: "wrap", gap: "0.5rem", alignItems: "baseline" }}>
                      <span className={`small continuity-sev continuity-sev-${row.severity}`} title={row.severity}>
                        {CONTINUITY.severityBadge[row.severity]}
                      </span>
                      <button
                        type="button"
                        style={{
                          background: "none",
                          border: "none",
                          padding: 0,
                          color: "var(--color-text)",
                          font: "inherit",
                          fontWeight: 600,
                          cursor: "pointer",
                          textAlign: "left",
                          textDecoration: selected ? "underline" : undefined,
                        }}
                        aria-pressed={selected}
                        onClick={() => setSelectedFinding(row.key)}
                      >
                        {row.title}
                      </button>
                      {row.worldHref ? (
                        <Link className="small" href={row.worldHref}>
                          {row.worldTitle ? `${CONTINUITY.worldFactLink}: ${row.worldTitle}` : CONTINUITY.worldFactLink}
                        </Link>
                      ) : null}
                      {row.needsRecheck ? <span className="small muted">{CONTINUITY.needsRecheck}</span> : null}
                      {row.suppressed ? (
                        <span className="small muted">
                          (
                          {row.suppressReason === "intentional"
                            ? CONTINUITY.markedIntentional
                            : row.suppressReason === "resolved"
                              ? CONTINUITY.markedResolved
                              : CONTINUITY.markedIgnored}
                          )
                        </span>
                      ) : null}
                    </div>
                    {row.detail ? <p className="small muted" style={{ margin: 0 }}>{row.detail}</p> : null}
                    {selected || row.pinnedEvidence ? (
                      <div className="stack" style={{ gap: "0.35rem" }}>
                        {row.pinnedEvidence ? (
                          <PinnedEvidenceLinks
                            projectId={projectId}
                            sourceRecordId={row.pinnedEvidence.sourceRecordId}
                            sourceTitle={row.pinnedEvidence.sourceTitle}
                            revisionNumber={row.pinnedEvidence.revisionNumber}
                            currentRevision={row.pinnedEvidence.sourceCurrentRevision}
                            kind={row.pinnedEvidence.sourceType}
                            unavailable={row.pinnedEvidence.unavailable}
                            returnPath={returnPath}
                          />
                        ) : null}
                        {row.applicableCanon || row.evidence || row.storyLocation || row.explanation || row.suggestion ? (
                          <dl className="small muted" style={{ margin: 0, display: "grid", gap: "0.15rem" }}>
                            {row.applicableCanon ? (
                              <div>
                                <strong>Canon:</strong> {row.applicableCanon}
                              </div>
                            ) : null}
                            {row.storyLocation ? (
                              <div>
                                <strong>Location:</strong> {row.storyLocation}
                              </div>
                            ) : null}
                            {row.evidence ? (
                              <div>
                                <strong>Evidence:</strong> {row.evidence}
                              </div>
                            ) : null}
                            {row.explanation ? (
                              <div>
                                <strong>Explanation:</strong> {row.explanation}
                              </div>
                            ) : null}
                            {row.suggestion ? (
                              <div>
                                <strong>Suggestion:</strong> {row.suggestion}
                              </div>
                            ) : null}
                          </dl>
                        ) : null}
                      </div>
                    ) : row.applicableCanon || row.evidence || row.storyLocation || row.explanation || row.suggestion ? (
                      <dl className="small muted" style={{ margin: 0, display: "grid", gap: "0.15rem" }}>
                        {row.applicableCanon ? (
                          <div>
                            <strong>Canon:</strong> {row.applicableCanon}
                          </div>
                        ) : null}
                        {row.storyLocation ? (
                          <div>
                            <strong>Location:</strong> {row.storyLocation}
                          </div>
                        ) : null}
                        {row.evidence ? (
                          <div>
                            <strong>Evidence:</strong> {row.evidence}
                          </div>
                        ) : null}
                        {row.explanation ? (
                          <div>
                            <strong>Explanation:</strong> {row.explanation}
                          </div>
                        ) : null}
                        {row.suggestion ? (
                          <div>
                            <strong>Suggestion:</strong> {row.suggestion}
                          </div>
                        ) : null}
                      </dl>
                    ) : null}
                    <div className="row" style={{ gap: "0.35rem", flexWrap: "wrap" }}>
                      {row.suppressed ? (
                        <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => onClear(row.key)}>
                          {CONTINUITY.restore}
                        </Button>
                      ) : (
                        <>
                          <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => onSuppress(row.key, "intentional")}>
                            {CONTINUITY.markIntentional}
                          </Button>
                          <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => onSuppress(row.key, "resolved")}>
                            {CONTINUITY.markResolved}
                          </Button>
                          <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => onSuppress(row.key, "ignored")}>
                            {CONTINUITY.markIgnored}
                          </Button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
