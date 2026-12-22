"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { ChevronRightIcon } from "@/components/shell/icons";
import { EmptyState } from "@/components/ui/EmptyState";
import { HelpPopover } from "@/components/ui/HelpPopover";
import { WEAVE } from "@/ui/labels";
import {
  weaveOutlineBeatHref,
  weaveOutlineRecordHref,
  type WeaveOutlineBeatNode,
  type WeaveOutlineGroup,
  type WeaveOutlineSection,
  type WeaveOutlineView,
} from "@/weave/outlineView";

function OutlineDisclose({
  title,
  count,
  defaultOpen = true,
  children,
}: {
  title: string;
  count?: number;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const panelId = useId();
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="weave-outline-section">
      <h3 className="weave-outline-heading">
        <button
          type="button"
          className="weave-disclose"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={open ? WEAVE.outlineCollapse(title) : WEAVE.outlineExpand(title)}
          onClick={() => setOpen((value) => !value)}
        >
          <ChevronRightIcon />
          <span>{title}</span>
          {count !== undefined ? <span className="weave-ref-count">{count}</span> : null}
        </button>
      </h3>
      <div id={panelId} className="weave-disclose-panel" hidden={!open}>
        {children}
      </div>
    </section>
  );
}

function OutlineBeat({
  projectId,
  gridId,
  beat,
}: {
  projectId: string;
  gridId: string;
  beat: WeaveOutlineBeatNode;
}) {
  return (
    <li className="weave-outline-beat">
      <Link href={weaveOutlineBeatHref(projectId, gridId, beat.beatId)}>{beat.title}</Link>
      <span className="small muted"> — {WEAVE.outlineOpenBeat}</span>
      {beat.manuscriptLinks.length ? (
        <ul className="weave-outline-links">
          {beat.manuscriptLinks.map((link) => (
            <li key={`${beat.beatId}:${link.recordId}`}>
              {link.unavailable ? (
                <span className="small muted">
                  {link.title} ({WEAVE.worldUnavailable})
                </span>
              ) : (
                <Link href={weaveOutlineRecordHref(projectId, link.recordId)}>{link.title}</Link>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function countBeats(group: WeaveOutlineGroup): number {
  return group.beats.length + group.groups.reduce((sum, child) => sum + countBeats(child), 0);
}

function OutlineGroup({
  projectId,
  gridId,
  group,
}: {
  projectId: string;
  gridId: string;
  group: WeaveOutlineGroup;
}) {
  const empty = group.beats.length === 0 && group.groups.length === 0;
  return (
    <OutlineDisclose title={group.title} count={countBeats(group)}>
      {empty ? <EmptyState>{WEAVE.outlineEmptySection}</EmptyState> : null}
      {group.beats.length ? (
        <ul className="weave-outline-beats">
          {group.beats.map((beat) => (
            <OutlineBeat key={`${group.id}:${beat.beatId}`} projectId={projectId} gridId={gridId} beat={beat} />
          ))}
        </ul>
      ) : null}
      {group.groups.map((child) => (
        <OutlineGroup key={child.id} projectId={projectId} gridId={gridId} group={child} />
      ))}
    </OutlineDisclose>
  );
}

function OutlineSection({
  projectId,
  gridId,
  section,
}: {
  projectId: string;
  gridId: string;
  section: WeaveOutlineSection;
}) {
  const count =
    section.beats.length + section.groups.reduce((sum, group) => sum + countBeats(group), 0);
  return (
    <OutlineDisclose title={section.title} count={count}>
      {count === 0 ? <EmptyState>{WEAVE.outlineEmptySection}</EmptyState> : null}
      {section.beats.length ? (
        <ul className="weave-outline-beats">
          {section.beats.map((beat) => (
            <OutlineBeat key={`${section.id}:${beat.beatId}`} projectId={projectId} gridId={gridId} beat={beat} />
          ))}
        </ul>
      ) : null}
      {section.groups.map((group) => (
        <OutlineGroup key={group.id} projectId={projectId} gridId={gridId} group={group} />
      ))}
    </OutlineDisclose>
  );
}

export function WeaveOutlineView({
  projectId,
  gridId,
  outline,
}: {
  projectId: string;
  gridId: string;
  outline: WeaveOutlineView;
}) {
  return (
    <section className="weave-outline" aria-labelledby="weave-outline-heading">
      <div className="weave-outline-toolbar">
        <h2 id="weave-outline-heading">{WEAVE.layoutOutline}</h2>
        <HelpPopover label={WEAVE.layoutOutline}>{WEAVE.outlineHelp}</HelpPopover>
      </div>
      <p className="small muted">{WEAVE.outlineLead}</p>
      {outline.beatIds.length === 0 ? (
        <EmptyState>{WEAVE.emptyBeats}</EmptyState>
      ) : (
        outline.sections.map((section) => (
          <OutlineSection key={section.id} projectId={projectId} gridId={gridId} section={section} />
        ))
      )}
    </section>
  );
}
