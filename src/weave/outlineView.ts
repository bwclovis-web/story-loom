/**
 * Read-only Weave Outline presentation.
 * Groups existing WeaveBeat identities from stored planning structure.
 * Does not create beats, rewrite placement, or invent a second store.
 */

export interface WeaveOutlineManuscriptLink {
  recordId: string;
  title: string;
  unavailable: boolean;
}

export interface WeaveOutlineBeatInput {
  id: string;
  title: string;
  threadId: string | null;
  planningRowId: string | null;
  cellOrder: number;
  manuscriptRecordId: string | null;
}

export interface WeaveOutlineStructureInput {
  id: string;
  title: string;
  position: number;
  stages: {
    id: string;
    title: string;
    groupKey: string;
    groupTitle: string;
    position: number;
    ideas: { beatId: string; position: number }[];
  }[];
}

export interface WeaveOutlineThreadInput {
  id: string;
  title: string;
  position: number;
}

export interface WeaveOutlinePlanningRowInput {
  id: string;
  title: string;
  position: number;
}

export interface WeaveOutlineManuscriptRowInput {
  id: string;
  title: string;
  kind: "chapter" | "scene";
}

export interface WeaveOutlineManuscriptChapterInput {
  id: string;
  title: string;
  rows: WeaveOutlineManuscriptRowInput[];
}

export interface WeaveOutlineBeatNode {
  beatId: string;
  title: string;
  manuscriptLinks: WeaveOutlineManuscriptLink[];
}

export interface WeaveOutlineGroup {
  id: string;
  title: string;
  beats: WeaveOutlineBeatNode[];
  groups: WeaveOutlineGroup[];
}

export interface WeaveOutlineSection {
  id: string;
  title: string;
  groups: WeaveOutlineGroup[];
  beats: WeaveOutlineBeatNode[];
}

export interface WeaveOutlineView {
  beatIds: string[];
  sections: WeaveOutlineSection[];
}

function byPositionThenId<T extends { position: number; id: string }>(a: T, b: T): number {
  return a.position - b.position || a.id.localeCompare(b.id);
}

function beatNode(
  beat: WeaveOutlineBeatInput,
  linksByBeat: ReadonlyMap<string, WeaveOutlineManuscriptLink[]>,
): WeaveOutlineBeatNode {
  return {
    beatId: beat.id,
    title: beat.title,
    manuscriptLinks: linksByBeat.get(beat.id) ?? [],
  };
}

function uniqueBeatIds(sections: WeaveOutlineSection[]): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  const walkGroups = (groups: WeaveOutlineGroup[]) => {
    for (const group of groups) {
      for (const beat of group.beats) {
        if (!seen.has(beat.beatId)) {
          seen.add(beat.beatId);
          ids.push(beat.beatId);
        }
      }
      walkGroups(group.groups);
    }
  };
  for (const section of sections) {
    for (const beat of section.beats) {
      if (!seen.has(beat.beatId)) {
        seen.add(beat.beatId);
        ids.push(beat.beatId);
      }
    }
    walkGroups(section.groups);
  }
  return ids;
}

export function weaveOutlineBeatHref(projectId: string, gridId: string, beatId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/plan/weave/${encodeURIComponent(gridId)}?beat=${encodeURIComponent(beatId)}`;
}

export function weaveOutlineRecordHref(projectId: string, recordId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/records/${encodeURIComponent(recordId)}`;
}

export function buildWeaveOutlineView(input: {
  beats: WeaveOutlineBeatInput[];
  structures: WeaveOutlineStructureInput[];
  threads: WeaveOutlineThreadInput[];
  planningRows: WeaveOutlinePlanningRowInput[];
  manuscriptChapters: WeaveOutlineManuscriptChapterInput[];
  manuscriptLinksByBeat: ReadonlyMap<string, WeaveOutlineManuscriptLink[]>;
  sectionTitles: {
    structures: string;
    threads: string;
    planningRows: string;
    manuscript: string;
    other: string;
    unthreaded: string;
    unplaced: string;
  };
}): WeaveOutlineView {
  const beatsById = new Map(input.beats.map((beat) => [beat.id, beat]));
  const sections: WeaveOutlineSection[] = [];

  if (input.structures.length) {
    const structureGroups: WeaveOutlineGroup[] = [...input.structures]
      .sort(byPositionThenId)
      .map((structure) => {
        const stages = [...structure.stages].sort(byPositionThenId);
        const grouped = new Map<string, WeaveOutlineGroup>();
        const ungrouped: WeaveOutlineGroup[] = [];
        for (const stage of stages) {
          const ideas = [...stage.ideas].sort((a, b) => a.position - b.position || a.beatId.localeCompare(b.beatId));
          const stageBeats = ideas
            .map((idea) => beatsById.get(idea.beatId))
            .filter((beat): beat is WeaveOutlineBeatInput => Boolean(beat))
            .map((beat) => beatNode(beat, input.manuscriptLinksByBeat));
          const stageGroup: WeaveOutlineGroup = {
            id: stage.id,
            title: stage.title,
            beats: stageBeats,
            groups: [],
          };
          if (stage.groupKey) {
            const existing = grouped.get(stage.groupKey);
            if (existing) existing.groups.push(stageGroup);
            else {
              const group: WeaveOutlineGroup = {
                id: `${structure.id}:${stage.groupKey}`,
                title: stage.groupTitle || stage.groupKey,
                beats: [],
                groups: [stageGroup],
              };
              grouped.set(stage.groupKey, group);
              ungrouped.push(group);
            }
          } else {
            ungrouped.push(stageGroup);
          }
        }
        return {
          id: structure.id,
          title: structure.title,
          beats: [],
          groups: ungrouped,
        };
      });
    sections.push({
      id: "structures",
      title: input.sectionTitles.structures,
      groups: structureGroups,
      beats: [],
    });
  }

  const orderedThreads = [...input.threads].sort(byPositionThenId);
  const threadGroups: WeaveOutlineGroup[] = orderedThreads.map((thread) => ({
    id: thread.id,
    title: thread.title,
    beats: input.beats
      .filter((beat) => beat.threadId === thread.id)
      .sort((a, b) => a.cellOrder - b.cellOrder || a.id.localeCompare(b.id))
      .map((beat) => beatNode(beat, input.manuscriptLinksByBeat)),
    groups: [],
  }));
  const unthreaded = input.beats
    .filter((beat) => !beat.threadId)
    .sort((a, b) => a.cellOrder - b.cellOrder || a.id.localeCompare(b.id))
    .map((beat) => beatNode(beat, input.manuscriptLinksByBeat));
  if (unthreaded.length) {
    threadGroups.push({
      id: "unthreaded",
      title: input.sectionTitles.unthreaded,
      beats: unthreaded,
      groups: [],
    });
  }
  if (threadGroups.length) {
    sections.push({
      id: "threads",
      title: input.sectionTitles.threads,
      groups: threadGroups,
      beats: [],
    });
  }

  if (input.planningRows.length) {
    const rowGroups: WeaveOutlineGroup[] = [...input.planningRows].sort(byPositionThenId).map((row) => ({
      id: row.id,
      title: row.title,
      beats: input.beats
        .filter((beat) => beat.planningRowId === row.id)
        .sort((a, b) => a.cellOrder - b.cellOrder || a.id.localeCompare(b.id))
        .map((beat) => beatNode(beat, input.manuscriptLinksByBeat)),
      groups: [],
    }));
    sections.push({
      id: "planning-rows",
      title: input.sectionTitles.planningRows,
      groups: rowGroups,
      beats: [],
    });
  }

  const manuscriptGroups: WeaveOutlineGroup[] = [];
  const placedRecordIds = new Set<string>();
  for (const chapter of input.manuscriptChapters) {
    const chapterBeats: WeaveOutlineBeatNode[] = [];
    const sceneGroups: WeaveOutlineGroup[] = [];
    for (const row of chapter.rows) {
      placedRecordIds.add(row.id);
      const rowBeats = input.beats
        .filter((beat) => {
          const links = input.manuscriptLinksByBeat.get(beat.id) ?? [];
          if (links.some((link) => link.recordId === row.id)) return true;
          return beat.manuscriptRecordId === row.id;
        })
        .sort((a, b) => a.cellOrder - b.cellOrder || a.id.localeCompare(b.id))
        .map((beat) => beatNode(beat, input.manuscriptLinksByBeat));
      if (row.kind === "scene" && chapter.rows.length > 1) {
        sceneGroups.push({
          id: row.id,
          title: row.title,
          beats: rowBeats,
          groups: [],
        });
      } else {
        chapterBeats.push(...rowBeats);
      }
    }
    manuscriptGroups.push({
      id: chapter.id,
      title: chapter.title,
      beats: chapterBeats,
      groups: sceneGroups,
    });
  }
  const unplacedManuscript = input.beats
    .filter((beat) => {
      const links = input.manuscriptLinksByBeat.get(beat.id) ?? [];
      const ids = links.length
        ? links.map((link) => link.recordId)
        : beat.manuscriptRecordId
          ? [beat.manuscriptRecordId]
          : [];
      return ids.length === 0 || ids.every((id) => !placedRecordIds.has(id));
    })
    .sort((a, b) => a.cellOrder - b.cellOrder || a.id.localeCompare(b.id))
    .map((beat) => beatNode(beat, input.manuscriptLinksByBeat));
  if (unplacedManuscript.length) {
    manuscriptGroups.push({
      id: "unplaced-manuscript",
      title: input.sectionTitles.unplaced,
      beats: unplacedManuscript,
      groups: [],
    });
  }
  if (manuscriptGroups.length) {
    sections.push({
      id: "manuscript",
      title: input.sectionTitles.manuscript,
      groups: manuscriptGroups,
      beats: [],
    });
  }

  const shown = new Set(uniqueBeatIds(sections));
  const other = input.beats
    .filter((beat) => !shown.has(beat.id))
    .map((beat) => beatNode(beat, input.manuscriptLinksByBeat));
  if (other.length) {
    sections.push({
      id: "other",
      title: input.sectionTitles.other,
      groups: [],
      beats: other,
    });
  }

  if (!sections.length && input.beats.length) {
    sections.push({
      id: "other",
      title: input.sectionTitles.other,
      groups: [],
      beats: input.beats.map((beat) => beatNode(beat, input.manuscriptLinksByBeat)),
    });
  }

  return {
    beatIds: input.beats.map((beat) => beat.id),
    sections,
  };
}
