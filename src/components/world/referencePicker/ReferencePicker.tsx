"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Banner } from "@/components/ui/Banner";
import { Button, ButtonLink } from "@/components/ui/Atoms/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Select";
import { TextField } from "@/components/ui/TextField";
import {
  filterReferencePickerEntries,
  matchedReferencePickerAlias,
  referencePickerChoice,
  type ReferencePickerEntry,
} from "@/domain/referencePicker";
import type { LinkingIneligibleCode } from "@/domain/referenceConnectivity";
import { isRecordType, RECORD_TYPE_LABELS } from "@/domain/recordTypes";
import { REFERENCE_PICKER } from "@/ui/labels";

export type ReferencePickerProps = {
  open: boolean;
  projectId: string;
  entries: readonly ReferencePickerEntry[];
  loading: boolean;
  error: boolean;
  seriesMember: boolean;
  linkedIds: readonly string[];
  allowedTypes?: readonly string[];
  sourceRecordId?: string | null;
  ineligibleReasons?: Readonly<Record<string, LinkingIneligibleCode>>;
  createHref?: string;
  onClose: () => void;
  onRetry?: () => void;
  onSelect: (entry: ReferencePickerEntry) => void;
  onPreview: (entry: ReferencePickerEntry) => void;
  preview: ReferencePickerEntry | null;
  previewState: "idle" | "loading" | "ready" | "unavailable" | "error";
};

function optionId(base: string, recordId: string) {
  return `${base}-${recordId}`;
}

export function ReferencePicker({
  open,
  projectId,
  entries,
  loading,
  error,
  seriesMember,
  linkedIds,
  allowedTypes,
  sourceRecordId,
  ineligibleReasons,
  createHref,
  onClose,
  onRetry,
  onSelect,
  onPreview,
  preview,
  previewState,
}: ReferencePickerProps) {
  const titleId = useId();
  const listId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [activeId, setActiveId] = useState<string | null>(null);
  onCloseRef.current = onClose;

  const scoped = useMemo(() => {
    if (!allowedTypes?.length) return entries;
    const allowed = new Set(allowedTypes);
    return entries.filter((entry) => allowed.has(entry.type));
  }, [entries, allowedTypes]);

  const types = useMemo(() => {
    const seen = new Map<string, string>();
    if (allowedTypes?.length) {
      for (const value of allowedTypes) {
        const fromEntry = scoped.find((entry) => entry.type === value)?.typeLabel;
        seen.set(value, fromEntry ?? (isRecordType(value) ? RECORD_TYPE_LABELS[value] : value));
      }
      return [...seen.entries()];
    }
    for (const entry of scoped) seen.set(entry.type, entry.typeLabel);
    return [...seen.entries()];
  }, [allowedTypes, scoped]);

  const visible = useMemo(() => filterReferencePickerEntries(scoped, query, type), [scoped, query, type]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setType("all");
    const frame = window.requestAnimationFrame(() => searchRef.current?.focus());
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!visible.some((entry) => entry.id === activeId)) {
      setActiveId(visible[0]?.id ?? null);
    }
  }, [visible, activeId]);

  if (!open) return null;

  const active = visible.find((entry) => entry.id === activeId) ?? null;

  function move(delta: number) {
    if (!visible.length) return;
    const index = Math.max(0, visible.findIndex((entry) => entry.id === activeId));
    const next = visible[(index + delta + visible.length) % visible.length];
    if (!next) return;
    setActiveId(next.id);
    document.getElementById(optionId(listId, next.id))?.focus();
  }

  function ineligibleCode(entryId: string): LinkingIneligibleCode | null {
    return ineligibleReasons?.[entryId] ?? null;
  }

  function canSelect(entry: ReferencePickerEntry) {
    return referencePickerChoice(entry.id, linkedIds, sourceRecordId) === "selectable" && !ineligibleCode(entry.id);
  }

  function choose(entry: ReferencePickerEntry) {
    if (!canSelect(entry)) return;
    onSelect(entry);
  }

  return (
    <div className="reference-dialog-backdrop">
      <div
        className="reference-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{ width: "min(44rem, 100%)", maxHeight: "min(92vh, 48rem)", overflow: "auto" }}
      >
        <h2 id={titleId}>{REFERENCE_PICKER.title}</h2>
        <p className="muted small" style={{ marginTop: 0 }}>
          {seriesMember ? REFERENCE_PICKER.seriesBook : REFERENCE_PICKER.standaloneBook}
        </p>
        <TextField
          ref={searchRef}
          label={REFERENCE_PICKER.search}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              move(1);
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              move(-1);
            } else if (event.key === "Enter" && active) {
              event.preventDefault();
              choose(active);
            }
          }}
        />
        <Select label={REFERENCE_PICKER.typeFilter} value={type} onChange={(event) => setType(event.target.value)}>
          <option value="all">{REFERENCE_PICKER.allTypes}</option>
          {types.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <div aria-live="polite" aria-busy={loading}>
          {loading ? <p>{REFERENCE_PICKER.loading}</p> : null}
          {error ? (
            <Banner tone="error" role="alert">
              {REFERENCE_PICKER.error}
              {onRetry ? (
                <div style={{ marginTop: "0.5rem" }}>
                  <Button type="button" variant="secondary" onClick={onRetry}>
                    {REFERENCE_PICKER.retry}
                  </Button>
                </div>
              ) : null}
            </Banner>
          ) : null}
          {!loading && !error && visible.length === 0 ? (
            <EmptyState as="div">
              <p>{query.trim() || type !== "all" ? REFERENCE_PICKER.noMatches : REFERENCE_PICKER.empty}</p>
              {query.trim() || type !== "all" ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setQuery("");
                    setType("all");
                  }}
                >
                  {REFERENCE_PICKER.clear}
                </Button>
              ) : null}
              {createHref ? <ButtonLink href={createHref}>{REFERENCE_PICKER.create}</ButtonLink> : null}
            </EmptyState>
          ) : null}
          {!loading && visible.length > 0 ? (
            <div
              role="listbox"
              aria-label={REFERENCE_PICKER.results}
              aria-activedescendant={active ? optionId(listId, active.id) : undefined}
            >
              {visible.map((entry) => {
                const choice = referencePickerChoice(entry.id, linkedIds, sourceRecordId);
                const blocked = ineligibleCode(entry.id);
                const selectable = choice === "selectable" && !blocked;
                const selected = entry.id === activeId;
                const matchedAlias = matchedReferencePickerAlias(entry, query);
                return (
                  <div
                    key={entry.id}
                    id={optionId(listId, entry.id)}
                    role="option"
                    aria-selected={selected}
                    aria-disabled={!selectable}
                    tabIndex={selected ? 0 : -1}
                    className="panel"
                    style={{
                      marginTop: "0.5rem",
                      display: "grid",
                      gridTemplateColumns: "minmax(0, 1fr) auto",
                      gap: "0.5rem",
                      outline: selected ? "2px solid var(--color-accent)" : undefined,
                    }}
                    onClick={() => setActiveId(entry.id)}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowDown") {
                        event.preventDefault();
                        move(1);
                      } else if (event.key === "ArrowUp") {
                        event.preventDefault();
                        move(-1);
                      } else if (event.key === "Enter") {
                        event.preventDefault();
                        choose(entry);
                      }
                    }}
                  >
                    <div>
                      <strong>{entry.title}</strong>
                      <p className="muted small" style={{ margin: "0.2rem 0" }}>
                        {entry.typeLabel}
                        {entry.category ? ` · ${entry.category}` : ""}
                        {matchedAlias ? ` · ${REFERENCE_PICKER.matchedAlias(matchedAlias)}` : ""}
                      </p>
                      <p className="small" style={{ margin: "0.2rem 0" }}>
                        {entry.availability === "series" ? REFERENCE_PICKER.series : REFERENCE_PICKER.thisBook}
                        {entry.homeLabel ? ` · ${REFERENCE_PICKER.home(entry.homeLabel)}` : ""}
                      </p>
                      <p className="small" style={{ margin: "0.2rem 0" }}>
                        <code>{entry.id}</code>
                        {choice === "already-linked" ? ` · ${REFERENCE_PICKER.alreadyLinked}` : ""}
                        {choice === "self" ? ` · ${REFERENCE_PICKER.thisRecord}` : ""}
                        {choice === "selectable" && blocked ? ` · ${REFERENCE_PICKER.ineligible[blocked]}` : ""}
                      </p>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", alignItems: "start" }}>
                      <Button type="button" size="sm" variant="secondary" onClick={() => onPreview(entry)}>
                        {REFERENCE_PICKER.preview}
                      </Button>
                      <Button type="button" size="sm" disabled={!selectable} onClick={() => choose(entry)}>
                        {choice === "already-linked" ? REFERENCE_PICKER.alreadyLinked : REFERENCE_PICKER.select}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
        {active ? (
          <p className="small" aria-live="polite">
            {REFERENCE_PICKER.active(active.typeLabel, active.id)}
          </p>
        ) : null}
        {previewState === "loading" ? <p>{REFERENCE_PICKER.previewLoading}</p> : null}
        {previewState === "error" ? <Banner tone="error">{REFERENCE_PICKER.previewError}</Banner> : null}
        {previewState === "unavailable" ? <Banner tone="warn">{REFERENCE_PICKER.unavailable}</Banner> : null}
        {previewState === "ready" && preview ? (
          <div className="panel" aria-label={REFERENCE_PICKER.previewRegion}>
            <strong>{preview.title}</strong>
            <p className="muted small">
              {preview.typeLabel}
              {preview.category ? ` · ${preview.category}` : ""}
            </p>
            <p className="small">
              {preview.availability === "series" ? REFERENCE_PICKER.series : REFERENCE_PICKER.thisBook}
              {preview.homeLabel ? ` · ${REFERENCE_PICKER.home(preview.homeLabel)}` : ""}
            </p>
            <p className="small">
              <code>{preview.id}</code>
            </p>
            {preview.aliases.length ? (
              <p className="small">
                {REFERENCE_PICKER.aliases}: {preview.aliases.join(", ")}
              </p>
            ) : null}
            {preview.excerpt ? <p>{preview.excerpt}</p> : <p className="muted">{REFERENCE_PICKER.noExcerpt}</p>}
          </div>
        ) : null}
        <div className="reference-dialog-actions">
          <Button type="button" variant="secondary" onClick={onClose}>
            {REFERENCE_PICKER.cancel}
          </Button>
        </div>
      </div>
    </div>
  );
}
