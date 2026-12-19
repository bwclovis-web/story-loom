"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { StatusBadge } from "@/components/Badges";
import { Button, ButtonLink } from "@/components/ui/Atoms/Button";
import { WORLD } from "@/ui/labels";
import { cn } from "@/ui/cn";
import "./referenceWorkspace.css";

export type ReferenceCollectionCardModel = {
  id: string;
  href: string;
  title: string;
  excerpt: string;
  typeLabel: string;
  taxonomyLabel?: string | null;
  scopeLabel?: string | null;
  homeLabel?: string | null;
  authorityStatus: string;
  isProtected: boolean;
  revision: number;
  imageSrc?: string | null;
  imageAlt?: string;
};

export function ReferenceCollectionCard({
  record,
  selected = false,
  onPreview,
}: {
  record: ReferenceCollectionCardModel;
  selected?: boolean;
  onPreview?: () => void;
}) {
  const identity = [record.typeLabel, record.scopeLabel].filter((item): item is string => Boolean(item && item.trim()));

  return (
    <article
      className={cn("rw-root rw-card", selected && "is-selected")}
      aria-current={selected ? "true" : undefined}
    >
      <div className={cn("rw-card-body", !record.imageSrc && "no-art")}>
        <div className="rw-card-copy">
          <h3 className="rw-card-title">
            <Link href={record.href}>{record.title}</Link>
          </h3>
          {identity.length ? (
            <p className="rw-card-kicker">
              {identity.map((item, index) => (
                <span key={item}>
                  {index ? <span aria-hidden="true"> · </span> : null}
                  {item}
                </span>
              ))}
            </p>
          ) : null}
          {record.homeLabel ? <p className="rw-card-home">{record.homeLabel}</p> : null}
          <p className="rw-card-excerpt">{record.excerpt || WORLD.noDescriptionYet}</p>
        </div>
        {record.imageSrc ? (
          <div className="rw-card-thumb">
            <img src={record.imageSrc} alt={record.imageAlt || record.title} />
          </div>
        ) : null}
      </div>
      <footer className="rw-card-foot">
        <div className="rw-card-badges">
          <StatusBadge status={record.authorityStatus} />
          {record.isProtected ? (
            <span className="badge protected">
              <Lock strokeWidth={1.75} aria-hidden="true" /> {WORLD.protectedYes}
            </span>
          ) : (
            <span className="badge">{WORLD.protectedNo}</span>
          )}
          {record.taxonomyLabel ? <span className="rw-card-category">{record.taxonomyLabel}</span> : null}
        </div>
        <div className="rw-card-actions">
          <ButtonLink href={record.href} size="sm" variant="secondary">
            {WORLD.openReference}
          </ButtonLink>
          {onPreview ? (
            <Button type="button" size="sm" variant="secondary" onClick={onPreview} aria-pressed={selected}>
              {WORLD.previewReference}
            </Button>
          ) : null}
        </div>
      </footer>
    </article>
  );
}
