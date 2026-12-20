"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { SectionTagBadge } from "@/components/Badges";
import type { DocumentHeading } from "@/components/world/DocumentSectionNav";
import { REFERENCE_FORM } from "@/ui/labels";
import { cn } from "@/ui/cn";
import { splitStatusTag } from "@/writing/sections";
import { numberDocumentHeadings } from "./sectionNumbering";
import {
  findScrollContainer,
  isWindowContainer,
  readActiveHeadingId,
  scrollHeadingIntoContainer,
  type ScrollContainer,
} from "./sectionScroll";

import "./referenceWorkspace.css";

function useSyncedSection(
  headings: readonly DocumentHeading[],
  anchorRef: { current: HTMLElement | null },
) {
  const [activeId, setActiveId] = useState<string | null>(headings[0]?.id ?? null);
  const lockUntil = useRef(0);
  const headingKey = headings.map((heading) => heading.id).join("\0");

  useEffect(() => {
    if (!headings.length) return;
    const first = document.getElementById(headings[0]!.id);
    const container = findScrollContainer(first ?? anchorRef.current);
    const headingIds = headings.map((heading) => heading.id);

    const sync = () => {
      if (Date.now() < lockUntil.current) return;
      const next = readActiveHeadingId(headingIds, container);
      if (next) setActiveId(next);
    };

    sync();
    const target: ScrollContainer = container;
    target.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      target.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [anchorRef, headingKey, headings]);

  const jump = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    const container = findScrollContainer(target);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    lockUntil.current = Date.now() + (reduce ? 50 : 450);
    setActiveId(id);
    scrollHeadingIntoContainer(target, container, reduce);
    target.focus({ preventScroll: true });
    window.setTimeout(() => {
      lockUntil.current = 0;
      const next = readActiveHeadingId(
        headings.map((heading) => heading.id),
        container,
      );
      if (next) setActiveId(next);
    }, reduce ? 60 : 480);
  };

  return { activeId, jump };
}

export function SectionNavigator({
  headings,
  title = REFERENCE_FORM.onThisPage,
  numbered = true,
  narrow = false,
  compact = false,
}: {
  headings: readonly DocumentHeading[];
  title?: string;
  numbered?: boolean;
  narrow?: boolean;
  compact?: boolean;
}) {
  const labelId = useId();
  const navRef = useRef<HTMLElement>(null);
  const { activeId, jump } = useSyncedSection(headings, navRef);
  const items = useMemo(
    () => (numbered ? numberDocumentHeadings(headings) : headings.map((heading) => ({ ...heading, number: "" }))),
    [headings, numbered],
  );
  const topLevel = useMemo(
    () => (headings.length ? Math.min(...headings.map((heading) => heading.level)) : 1),
    [headings],
  );

  if (!headings.length) return null;

  const list = (
    <ol className="rw-nav-list">
      {items.map((heading) => {
        const { title: headingTitle, tag } = splitStatusTag(heading.text);
        const active = heading.id === activeId;
        return (
          <li
            key={heading.id}
            className={cn("rw-nav-item", active && "is-active")}
            style={{ paddingLeft: `${(heading.level - topLevel) * 0.75}rem` }}
          >
            {numbered ? <span className="rw-nav-number">{heading.number}</span> : null}
            <span className="rw-nav-heading">
              <a
                href={`#${heading.id}`}
                aria-current={active ? "location" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  jump(heading.id);
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  jump(heading.id);
                }}
              >
                {headingTitle || "(untitled heading)"}
              </a>
              {tag ? <SectionTagBadge tag={tag} /> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );

  return (
    <nav
      ref={navRef}
      className={cn("rw-root rw-nav", narrow && "rw-narrow", compact && "rw-nav-compact")}
      aria-labelledby={labelId}
    >
      <p id={labelId} className="rw-nav-title">
        {title}
      </p>
      <div className="rw-nav-desktop">{list}</div>
      <details className="rw-nav-mobile">
        <summary>{title}</summary>
        {list}
      </details>
    </nav>
  );
}

export function HorizontalSectionNav({
  headings,
  title,
  collapsed = false,
}: {
  headings: readonly DocumentHeading[];
  title: string;
  collapsed?: boolean;
}) {
  const labelId = useId();
  const rootRef = useRef<HTMLElement | null>(null);
  const { activeId, jump } = useSyncedSection(headings, rootRef);

  if (!headings.length) return null;

  if (collapsed) {
    return (
      <label
        className="rw-section-select"
        ref={(node) => {
          rootRef.current = node;
        }}
      >
        <span id={labelId}>{title}</span>
        <select
          aria-labelledby={labelId}
          value={activeId ?? headings[0]?.id ?? ""}
          onChange={(event) => jump(event.target.value)}
        >
          {headings.map((heading) => (
            <option key={heading.id} value={heading.id}>
              {heading.text}
            </option>
          ))}
        </select>
      </label>
    );
  }

  return (
    <div
      className="rw-section-tabs"
      role="tablist"
      aria-label={title}
      ref={(node) => {
        rootRef.current = node;
      }}
    >
      {headings.map((heading) => {
        const selected = heading.id === activeId;
        return (
          <button
            key={heading.id}
            type="button"
            role="tab"
            className={cn("rw-tab", selected && "is-active")}
            aria-selected={selected}
            onClick={() => jump(heading.id)}
          >
            {heading.text}
          </button>
        );
      })}
    </div>
  );
}
