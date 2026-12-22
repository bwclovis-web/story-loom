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
import { getWeavePlanPlanning } from "@/server/services/weaveStructureService";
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
import { WeaveSurfaceToggle } from "../WeaveSurfaceToggle";
import type { PlotGridChapter } from "../WeavePlotGrid";

export const dynamic = "force-dynamic";

export default async function WeaveGridPage({
  params,
}: {
  params: Promise<{ projectId: string; gridId: string }>;
}) {
  const { projectId, gridId } = await params;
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
  const surface = planning.surface;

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
      {surface === "beat_sheet" ? (
        <BeatSheetView
          projectId={projectId}
          gridId={grid.id}
          gridTitle={grid.title}
          structures={planning.structures}
          beats={grid.beats}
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
        />
      )}
    </>
  );
}
