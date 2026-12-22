import { notFound } from "next/navigation";
import { ProjectPageHeader } from "@/components/library/ProjectPageHeader";
import { isManuscriptType, RECORD_TYPE_LABELS } from "@/domain/recordTypes";
import { getDb } from "@/server/db";
import { readWriteDraftCookie, resolveWriteDraftId } from "@/server/draftSelection";
import { listManuscriptDrafts } from "@/server/services/draftService";
import { NotFoundError } from "@/server/services/errors";
import { listManuscriptNav, listRecords } from "@/server/services/recordService";
import { getProject, listSeriesBookProjects } from "@/server/services/projectService";
import { listContinuityLedger } from "@/server/services/continuityService";
import { inspectCharacterWorldPlanning } from "@/server/services/characterWorldPlanningInspectionService";
import { inspectWeavePlanProgress } from "@/server/services/weavePlanInspectionService";
import { getWeaveGrid, listSeriesWeaveBeats } from "@/server/services/weaveService";
import { isWeaveOutlineSurface } from "@/domain/weave";
import { getWeavePlanPlanning, listWeaveGridManuscriptPlacements } from "@/server/services/weaveStructureService";
import { buildWeaveOutlineView, type WeaveOutlineManuscriptLink } from "@/weave/outlineView";
import { SHELL, WEAVE } from "@/ui/labels";
import { buildManuscriptTree } from "@/ui/manuscriptTree";
import { otherDraftRowByRecord } from "@/ui/plotGridPlacement";
import { DevelopmentCues } from "@/components/world/CharacterDevelopment";
import { developmentCuesForBeats } from "@/server/services/characterDevelopmentService";
import { CHARACTER_DEVELOPMENT } from "@/ui/labels";
import { continuityOpenByRecord } from "@/weave/beatCardSignals";
import { beatsWithLinkedMilestones } from "@/weave/characterWorldPlanningInspection";
import { WeaveBeatMilestoneLinks } from "../WeaveBeatMilestoneLinks";
import { WeavePlanInspection } from "../WeavePlanInspection";
import { BeatSheetView } from "../BeatSheetView";
import { StoryGridView } from "../StoryGridView";
import { WeaveCanvas } from "../WeaveCanvas";
import { WeaveOutlineView } from "../WeaveOutlineView";
import { WeaveSurfaceToggle } from "../WeaveSurfaceToggle";
import type { PlotGridChapter } from "../WeavePlotGrid";

export const dynamic = "force-dynamic";

export default async function WeaveGridPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string; gridId: string }>;
  searchParams: Promise<{ surface?: string; beat?: string }>;
}) {
  const { projectId, gridId } = await params;
  const query = await searchParams;
  const outlineSession = typeof query.surface === "string" && isWeaveOutlineSurface(query.surface);
  const focusBeatId = typeof query.beat === "string" && query.beat.trim() ? query.beat.trim() : null;
  const db = getDb();
  let grid;
  let planning;
  try {
    grid = await getWeaveGrid(db, projectId, gridId);
    planning = await getWeavePlanPlanning(db, projectId, gridId);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
  const surface = outlineSession ? "outline" : planning.surface;

  const drafts = await listManuscriptDrafts(db, projectId).catch(() => []);
  const hasDrafts = drafts.length > 0;
  const activeDraftId = resolveWriteDraftId(drafts, await readWriteDraftCookie());
  const [project, records, nav, seriesBeats, seriesBooks, continuityItems] = await Promise.all([
    getProject(db, projectId),
    listRecords(db, projectId),
    listManuscriptNav(db, projectId, { hasDrafts, draftId: activeDraftId }),
    listSeriesWeaveBeats(db, projectId).catch(() => []),
    listSeriesBookProjects(db, projectId),
    listContinuityLedger(db, projectId).catch(() => []),
  ]);
  const continuityByRecord = Object.fromEntries(continuityOpenByRecord(continuityItems));
  const draftOptions = drafts.map((d) => ({
    id: d.id,
    kind: d.kind,
    label: d.label,
    completedAt: d.completedAt ? d.completedAt.toISOString() : null,
  }));
  const manuscriptChoices = records
    .filter((r) => isManuscriptType(r.type) && r.type !== "scene_note")
    .map((r) => ({ id: r.id, title: r.title, typeLabel: RECORD_TYPE_LABELS[r.type] }));
  const tree = buildManuscriptTree(nav);
  const manuscriptChapters: PlotGridChapter[] = [];
  let sceneIndex = 0;
  for (const chapter of tree.chapters) {
    if (chapter.scenes.length === 0) {
      sceneIndex += 1;
      manuscriptChapters.push({
        id: chapter.id,
        title: chapter.title,
        rows: [
          {
            id: chapter.id,
            label: chapter.title,
            kind: "chapter",
            indexLabel: String(sceneIndex).padStart(2, "0"),
          },
        ],
      });
    } else {
      manuscriptChapters.push({
        id: chapter.id,
        title: chapter.title,
        rows: chapter.scenes.map((scene) => {
          sceneIndex += 1;
          return {
            id: scene.id,
            label: scene.title,
            kind: "scene" as const,
            indexLabel: String(sceneIndex).padStart(2, "0"),
          };
        }),
      });
    }
  }
  if (tree.unplaced.length) {
    manuscriptChapters.push({
      id: "__unplaced_scenes__",
      title: WEAVE.unplacedRow,
      rows: tree.unplaced.map((scene) => {
        sceneIndex += 1;
        return {
          id: scene.id,
          label: scene.title,
          kind: "scene" as const,
          indexLabel: String(sceneIndex).padStart(2, "0"),
        };
      }),
    });
  }
  const rewriteLinks = await db.rewriteSourceLink.findMany({
    where: { projectId },
    select: { fromRecordId: true, toRecordId: true },
  });
  const visibleRowIds = new Set(manuscriptChapters.flatMap((chapter) => chapter.rows.map((row) => row.id)));
  const otherDraftRowByRecordId = Object.fromEntries(otherDraftRowByRecord(visibleRowIds, rewriteLinks));

  const base = `/projects/${encodeURIComponent(projectId)}`;
  const arcCues = await developmentCuesForBeats(db, projectId, grid.beats.map((beat) => beat.id));
  const planInspection = await inspectWeavePlanProgress(db, projectId, activeDraftId);
  const characterWorldPlanning = await inspectCharacterWorldPlanning(db, projectId);
  const beatMilestones = beatsWithLinkedMilestones(
    characterWorldPlanning,
    new Set(grid.beats.map((beat) => beat.id)),
  );
  const outline =
    surface === "outline"
      ? await buildOutlineForGrid({
          db,
          projectId,
          gridId: grid.id,
          beats: grid.beats,
          structures: planning.structures,
          threads: grid.threads,
          planningRows: planning.planningRows,
          manuscriptChapters,
          records,
        })
      : null;

  return (
    <>
      <ProjectPageHeader
        projectId={projectId}
        title={grid.title}
        crumbs={[
          { href: `${base}/plan`, label: SHELL.plan },
          { label: grid.title, current: true },
        ]}
      />
      {arcCues.length ? <DevelopmentCues title={CHARACTER_DEVELOPMENT.plotTracks} cues={arcCues} /> : null}
      <WeavePlanInspection inspection={planInspection} />
      <WeaveBeatMilestoneLinks projectId={projectId} beats={beatMilestones} />
      <div style={{ margin: "0.75rem 0 1rem" }}>
        <WeaveSurfaceToggle projectId={projectId} gridId={grid.id} surface={surface} />
      </div>
      {surface === "outline" && outline ? (
        <WeaveOutlineView projectId={projectId} gridId={grid.id} outline={outline} />
      ) : surface === "beat_sheet" ? (
        <BeatSheetView
          projectId={projectId}
          gridId={grid.id}
          gridTitle={grid.title}
          structures={planning.structures}
          beats={grid.beats}
          initialBeatId={focusBeatId}
        />
      ) : surface === "story_grid" ? (
        <StoryGridView
          projectId={projectId}
          gridId={grid.id}
          gridTitle={grid.title}
          threads={grid.threads}
          planningRows={planning.planningRows}
          beats={grid.beats}
          structures={planning.structures}
          initialBeatId={focusBeatId}
        />
      ) : (
        <WeaveCanvas
          projectId={projectId}
          grid={grid}
          projectTitle={project.title}
          bookName={project.bookName}
          seriesBooks={seriesBooks}
          drafts={draftOptions}
          activeDraftId={activeDraftId}
          planLabel={grid.viewLabel}
          manuscriptChoices={manuscriptChoices}
          manuscriptChapters={manuscriptChapters}
          otherDraftRowByRecordId={otherDraftRowByRecordId}
          seriesBeats={seriesBeats}
          continuityByRecord={continuityByRecord}
          hideLayoutToggle
          showChapterEmptyState={surface === "chapter_grid"}
          initialBeatId={focusBeatId}
        />
      )}
    </>
  );
}

async function buildOutlineForGrid(input: {
  db: ReturnType<typeof getDb>;
  projectId: string;
  gridId: string;
  beats: Awaited<ReturnType<typeof getWeaveGrid>>["beats"];
  structures: Awaited<ReturnType<typeof getWeavePlanPlanning>>["structures"];
  threads: Awaited<ReturnType<typeof getWeaveGrid>>["threads"];
  planningRows: Awaited<ReturnType<typeof getWeavePlanPlanning>>["planningRows"];
  manuscriptChapters: PlotGridChapter[];
  records: Awaited<ReturnType<typeof listRecords>>;
}) {
  const placements = await listWeaveGridManuscriptPlacements(input.db, input.projectId, input.gridId);
  const recordsById = new Map(input.records.map((record) => [record.id, record]));
  const manuscriptLinksByBeat = new Map<string, WeaveOutlineManuscriptLink[]>();
  for (const beat of input.beats) {
    const recordIds = placements.get(beat.id) ?? (beat.manuscriptRecordId ? [beat.manuscriptRecordId] : []);
    manuscriptLinksByBeat.set(
      beat.id,
      recordIds.map((recordId) => {
        const record = recordsById.get(recordId);
        const unavailable =
          !record || (beat.manuscriptRecordId === recordId && beat.manuscriptUnavailable);
        return {
          recordId,
          title: record?.title ?? beat.manuscriptTitle ?? recordId,
          unavailable,
        };
      }),
    );
  }
  return buildWeaveOutlineView({
    beats: input.beats.map((beat) => ({
      id: beat.id,
      title: beat.title,
      threadId: beat.threadId,
      planningRowId: beat.planningRowId,
      cellOrder: beat.cellOrder,
      manuscriptRecordId: beat.manuscriptRecordId,
    })),
    structures: input.structures.map((structure) => ({
      id: structure.id,
      title: structure.title,
      position: structure.position,
      stages: structure.stages.map((stage) => ({
        id: stage.id,
        title: stage.title,
        groupKey: stage.groupKey,
        groupTitle: stage.groupTitle,
        position: stage.position,
        ideas: stage.ideas.map((idea) => ({ beatId: idea.beatId, position: idea.position })),
      })),
    })),
    threads: input.threads.map((thread) => ({
      id: thread.id,
      title: thread.title,
      position: thread.position,
    })),
    planningRows: input.planningRows.map((row) => ({
      id: row.id,
      title: row.title,
      position: row.position,
    })),
    manuscriptChapters: input.manuscriptChapters.map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      rows: chapter.rows.map((row) => ({ id: row.id, title: row.label, kind: row.kind })),
    })),
    manuscriptLinksByBeat,
    sectionTitles: {
      structures: WEAVE.outlineStructures,
      threads: WEAVE.outlineThreads,
      planningRows: WEAVE.outlinePlanningRows,
      manuscript: WEAVE.outlineManuscript,
      other: WEAVE.outlineOtherBeats,
      unthreaded: WEAVE.outlineUnthreaded,
      unplaced: WEAVE.unplacedRow,
    },
  });
}
