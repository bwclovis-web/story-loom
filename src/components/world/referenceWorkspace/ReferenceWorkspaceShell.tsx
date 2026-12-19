"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { CanonBadge, ProtectionStateBadge, SavedVersionBadge } from "@/components/Badges";
import { Button } from "@/components/ui/Atoms/Button";
import type { AuthorityStatus } from "@/domain/statuses";
import { CHARACTER_DEVELOPMENT, REFERENCE_FORM, WORLD_PROFILE } from "@/ui/labels";
import { visibleReferenceTabs, type ReferenceTab, type ReferenceTabVisibility } from "@/world/referenceTabs";
import { cn } from "@/ui/cn";
import "./referenceWorkspace.css";

export function ReferenceWorkspaceShell({
  title,
  identity,
  visibility,
  panels,
  initialTab = "document",
  profileKind = "world",
  splitAvailable = false,
  splitView,
}: {
  title: string;
  identity: {
    thumbnailSrc?: string | null;
    thumbnailAlt?: string;
    typeLabel: string;
    kindLabel?: string | null;
    authorityStatus: AuthorityStatus;
    isProtected: boolean;
    revision: number;
  };
  visibility: ReferenceTabVisibility;
  panels: {
    document: ReactNode;
    profile?: ReactNode;
    images?: ReactNode;
    relationships?: ReactNode;
    established?: ReactNode;
  };
  initialTab?: ReferenceTab;
  profileKind?: "world" | "character";
  splitAvailable?: boolean;
  splitView?: ReactNode;
}) {
  const idPrefix = useId();
  const tabs = visibleReferenceTabs(visibility);
  const [active, setActive] = useState<ReferenceTab>(tabs.includes(initialTab) ? initialTab : "document");
  const [splitOpen, setSplitOpen] = useState(false);
  const labels: Record<ReferenceTab, string> = {
    document: REFERENCE_FORM.tabDocument,
    profile: profileKind === "character" ? REFERENCE_FORM.tabCharacterProfile : REFERENCE_FORM.tabProfile,
    images: REFERENCE_FORM.tabImages,
    relationships: REFERENCE_FORM.tabRelationships,
    established: REFERENCE_FORM.tabEstablished,
  };

  const onTabKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.indexOf(active);
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    const tab = tabs[next]!;
    setActive(tab);
    document.getElementById(`${idPrefix}-tab-${tab}`)?.focus();
  };

  const panelFor = (tab: ReferenceTab): ReactNode => {
    switch (tab) {
      case "document":
        return panels.document;
      case "profile":
        return panels.profile ?? null;
      case "images":
        return panels.images ?? null;
      case "relationships":
        return panels.relationships ?? null;
      case "established":
        return panels.established ?? null;
    }
  };

  return (
    <div className="rw-root rw-workspace">
      <div className="rw-identity" aria-label={REFERENCE_FORM.identityDetails}>
        {identity.thumbnailSrc ? (
          <img
            className="rw-identity-thumb"
            src={identity.thumbnailSrc}
            alt={identity.thumbnailAlt || title}
            width={88}
            height={88}
          />
        ) : null}
        <div className="rw-identity-meta">
          <h2 className="rw-record-title">{title}</h2>
          <p className="rw-identity-type">
            <span>{identity.typeLabel}</span>
            {identity.kindLabel ? (
              <>
                <span aria-hidden="true"> · </span>
                <span>{identity.kindLabel}</span>
              </>
            ) : null}
          </p>
          <ul className="rw-identity-badges">
            <li>
              <CanonBadge status={identity.authorityStatus} />
            </li>
            <li>
              <SavedVersionBadge revision={identity.revision} />
            </li>
            <li>
              <ProtectionStateBadge isProtected={identity.isProtected} />
            </li>
          </ul>
        </div>
        <div className="rw-identity-actions">
          {active === "profile" ? (
            <Button type="button">
              {profileKind === "character" ? CHARACTER_DEVELOPMENT.editProfile : WORLD_PROFILE.editProfile}
            </Button>
          ) : (
            <Button type="button">{REFERENCE_FORM.editDocument}</Button>
          )}
          {splitAvailable ? (
            <Button type="button" variant="secondary" aria-pressed={splitOpen} onClick={() => setSplitOpen((open) => !open)}>
              {REFERENCE_FORM.splitView}
            </Button>
          ) : null}
        </div>
      </div>

      {splitOpen && splitView ? (
        splitView
      ) : (
        <>
          <div className="rw-tabs" role="tablist" aria-label={REFERENCE_FORM.workspaceTabs} onKeyDown={onTabKey}>
            {tabs.map((tab) => {
              const selected = tab === active;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  id={`${idPrefix}-tab-${tab}`}
                  aria-selected={selected}
                  aria-controls={`${idPrefix}-panel-${tab}`}
                  tabIndex={selected ? 0 : -1}
                  className={cn("rw-tab", selected && "is-active")}
                  onClick={() => setActive(tab)}
                >
                  {labels[tab]}
                </button>
              );
            })}
          </div>
          {tabs.map((tab) => (
            <div
              key={tab}
              role="tabpanel"
              id={`${idPrefix}-panel-${tab}`}
              aria-labelledby={`${idPrefix}-tab-${tab}`}
              hidden={tab !== active}
            >
              {panelFor(tab)}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
