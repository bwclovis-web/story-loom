import "server-only";
import { newId } from "@/domain/ids";
import {
  DEFAULT_PROJECT_TEMPLATE,
  isProjectTemplateId,
  weavePresetForTemplate,
  type ProjectTemplateId,
} from "@/domain/projectTemplates";
import type { JsonObject } from "@/domain/json";
import { RECORD_TYPE_LABELS } from "@/domain/recordTypes";
import { getWeaveBeatPreset, layoutWeavePreset } from "@/world/weaveBeatPresets";
import type { Db, Tx } from "@/server/db";
import { writeAudit } from "@/server/services/auditService";
import { NotFoundError } from "@/server/services/errors";
import { applyMutationsInTx } from "@/server/services/mutationService";
import { createProject } from "@/server/services/projectService";
import { createRecord } from "@/server/services/recordService";
import { instantiateWeavePresetGrid } from "@/server/services/weavePresetService";
import { getWeaveGrid } from "@/server/services/weaveService";

export type AppliedProjectTemplate = {
  projectId: string;
  templateId: ProjectTemplateId;
  siblingProjectId: string | null;
  chapterId: string;
  weaveGridId: string | null;
};

const CHAPTER_BODY: Record<ProjectTemplateId, string> = {
  novel:
    "Write the opening of your novel here. This chapter is protected draft text — Enable editing, then Save or Take snapshot when you want a named restore point.\n",
  series:
    "Book One opens here. A sibling manuscript shares this series name so you can keep a series bible across books.\n",
  fantasy:
    "The first scene of your fantasy. Pin World places and characters from the Companion while you draft.\n",
  science_fiction:
    "The first scene of your science-fiction story. World references stay separate from this protected manuscript text.\n",
  mystery:
    "Plant the first clue in this chapter. The starter Weave grid mirrors a classic mystery beat sheet — moving beats never reorders scenes.\n",
  romance:
    "Open on the first meeting or spark. The romance Weave grid is a planning map only; this chapter remains the manuscript.\n",
  screenplay:
    "ACT 1 — FADE IN:\n\nINT. LOCATION — DAY\n\nDescribe the opening image. Use scenes under this act for further beats; the body stays Markdown.\n",
};

/**
 * After createProject, scaffolds invented starter records for the chosen
 * template. Never touches other workspaces. Blank title/body content is
 * invented placeholder prose only.
 */
export async function applyProjectTemplate(
  db: Db,
  projectId: string,
  rawTemplate: string | null | undefined,
): Promise<AppliedProjectTemplate> {
  const templateId = rawTemplate && isProjectTemplateId(rawTemplate) ? rawTemplate : DEFAULT_PROJECT_TEMPLATE;
  const project = await db.project.findFirst({
    where: { id: projectId, trashedAt: null },
    select: { id: true, title: true, workspaceId: true, seriesName: true },
  });
  if (!project) throw new NotFoundError(`Project ${projectId} not found`);

  let siblingProjectId: string | null = null;
  if (templateId === "series") {
    const seriesName = project.title.trim() || "Untitled series";
    await db.project.update({
      where: { id: projectId },
      data: { seriesName, bookName: "Book One" },
    });
    const sibling = await createProject(db, {
      workspaceId: project.workspaceId,
      title: `${seriesName} — Book Two`,
    });
    await db.project.update({
      where: { id: sibling.id },
      data: { seriesName, bookName: "Book Two" },
    });
    siblingProjectId = sibling.id;
  }

  const chapterTitle =
    templateId === "screenplay" ? "Act 1" : templateId === "series" ? "Chapter 1 — Book One" : "Chapter 1";
  const chapterBatch = await createRecord(db, projectId, {
    type: "manuscript_chapter",
    title: chapterTitle,
    body: CHAPTER_BODY[templateId],
    authorityStatus: "draft",
  });
  const chapterId = chapterBatch.outcomes[0].recordId;

  if (templateId === "fantasy" || templateId === "science_fiction") {
    const placeTitle = templateId === "fantasy" ? "Ashen Gate" : "Orbital Dock 7";
    const placeBody =
      templateId === "fantasy"
        ? "Stone arch where the road meets the wild. Invented starter place — rename or expand freely."
        : "Transit hub above the blue line. Invented starter place — rename or expand freely.";
    const castTitle = templateId === "fantasy" ? "Ryn Vale" : "Commander Ilya Chen";
    const castBody =
      templateId === "fantasy"
        ? "Scout who keeps the Gate ledger. Invented starter dossier — draft, not canon until you approve."
        : "Dock chief who knows every shuttle bay. Invented starter dossier — draft, not canon until you approve.";
    await createRecord(db, projectId, {
      type: "worldbuilding",
      title: placeTitle,
      body: placeBody,
      fields: { kind: "place" },
      authorityStatus: "draft",
      worldScope: "book",
    });
    await createRecord(db, projectId, {
      type: "character_dossier",
      title: castTitle,
      body: castBody,
      fields: { name: castTitle },
      authorityStatus: "draft",
      worldScope: "book",
    });
  }

  if (templateId === "screenplay") {
    await createRecord(db, projectId, {
      type: "manuscript_scene",
      title: "Opening image",
      body: "Scene cards stay under the act. Replace this placeholder when you break the page.\n",
      authorityStatus: "draft",
      parentRecordId: chapterId,
    });
  }

  let weaveGridId: string | null = null;
  const presetId = weavePresetForTemplate(templateId);
  if (presetId) {
    const grid = await instantiateWeavePresetGrid(db, projectId, presetId, {
      title: undefined,
      viewKind: "original",
    });
    weaveGridId = grid.id;
  }

  await writeAudit(db, {
    projectId,
    action: "project.template_apply",
    actor: "author",
    summary: `Applied project template “${templateId}” to "${project.title}"`,
    details: {
      projectId,
      templateId,
      chapterId,
      siblingProjectId,
      weaveGridId,
    },
  });

  return { projectId, templateId, siblingProjectId, chapterId, weaveGridId };
}

/**
 * Manuscript initialization for a book created inside an existing series.
 * The Series template is refused. Record writes stay on applyMutationsInTx.
 * Standalone applyProjectTemplate is unchanged.
 */
export async function applySeriesBookTemplateInTx(
  tx: Tx,
  projectId: string,
  rawTemplate: string | null | undefined,
): Promise<AppliedProjectTemplate> {
  if (rawTemplate === "series") {
    throw new Error("The Series template is not available when creating a book inside an existing series.");
  }
  const templateId = rawTemplate && isProjectTemplateId(rawTemplate) ? rawTemplate : DEFAULT_PROJECT_TEMPLATE;
  if (templateId === "series") {
    throw new Error("The Series template is not available when creating a book inside an existing series.");
  }
  const project = await tx.project.findFirst({
    where: { id: projectId, trashedAt: null },
    select: { id: true, title: true, workspaceId: true },
  });
  if (!project) throw new NotFoundError(`Project ${projectId} not found`);

  const chapterTitle = templateId === "screenplay" ? "Act 1" : "Chapter 1";
  const chapterBatch = await createRecordInTx(tx, projectId, {
    type: "manuscript_chapter",
    title: chapterTitle,
    body: CHAPTER_BODY[templateId],
    authorityStatus: "draft",
  });
  const chapterId = chapterBatch.outcomes[0]!.recordId;

  if (templateId === "fantasy" || templateId === "science_fiction") {
    const placeTitle = templateId === "fantasy" ? "Ashen Gate" : "Orbital Dock 7";
    const placeBody =
      templateId === "fantasy"
        ? "Stone arch where the road meets the wild. Invented starter place — rename or expand freely."
        : "Transit hub above the blue line. Invented starter place — rename or expand freely.";
    const castTitle = templateId === "fantasy" ? "Ryn Vale" : "Commander Ilya Chen";
    const castBody =
      templateId === "fantasy"
        ? "Scout who keeps the Gate ledger. Invented starter dossier — draft, not canon until you approve."
        : "Dock chief who knows every shuttle bay. Invented starter dossier — draft, not canon until you approve.";
    await createRecordInTx(tx, projectId, {
      type: "worldbuilding",
      title: placeTitle,
      body: placeBody,
      fields: { kind: "place" },
      authorityStatus: "draft",
      worldScope: "book",
    });
    await createRecordInTx(tx, projectId, {
      type: "character_dossier",
      title: castTitle,
      body: castBody,
      fields: { name: castTitle },
      authorityStatus: "draft",
      worldScope: "book",
    });
  }

  if (templateId === "screenplay") {
    await createRecordInTx(tx, projectId, {
      type: "manuscript_scene",
      title: "Opening image",
      body: "Scene cards stay under the act. Replace this placeholder when you break the page.\n",
      authorityStatus: "draft",
      parentRecordId: chapterId,
    });
  }

  let weaveGridId: string | null = null;
  const presetId = weavePresetForTemplate(templateId);
  if (presetId) {
    weaveGridId = await instantiateWeavePresetGridInTx(tx, projectId, presetId);
  }

  await writeAudit(tx, {
    projectId,
    action: "project.template_apply",
    actor: "author",
    summary: `Applied project template “${templateId}” to "${project.title}"`,
    details: {
      projectId,
      templateId,
      chapterId,
      siblingProjectId: null,
      weaveGridId,
    },
  });

  return { projectId, templateId, siblingProjectId: null, chapterId, weaveGridId };
}

async function createRecordInTx(
  tx: Tx,
  projectId: string,
  input: {
    type: "manuscript_chapter" | "manuscript_scene" | "worldbuilding" | "character_dossier";
    title: string;
    body?: string;
    fields?: JsonObject;
    authorityStatus: "draft";
    parentRecordId?: string | null;
    worldScope?: "book" | "series" | null;
  },
) {
  return applyMutationsInTx(
    tx,
    {
      projectId,
      actor: "author",
      source: { kind: "ui" },
      scope: "manuscript",
      protectedOverrides: new Set(),
    },
    [
      {
        kind: "create_record",
        type: input.type,
        title: input.title,
        body: input.body ?? "",
        fields: input.fields ?? {},
        authorityStatus: input.authorityStatus,
        parentRecordId: input.parentRecordId ?? null,
        draftId: null,
        worldScope: input.worldScope ?? null,
      },
    ],
    { action: "record.create", summary: `Created ${RECORD_TYPE_LABELS[input.type]} "${input.title}"` },
  );
}

async function instantiateWeavePresetGridInTx(tx: Tx, projectId: string, presetId: string): Promise<string> {
  const preset = getWeaveBeatPreset(presetId);
  if (!preset) throw new Error("Unknown beat sheet.");
  const placed = layoutWeavePreset(preset);
  const project = await tx.project.findFirst({
    where: { id: projectId, trashedAt: null },
    select: { id: true, workspaceId: true },
  });
  if (!project) throw new NotFoundError(`Project ${projectId} not found`);
  const gridId = newId("wvg");
  await tx.weaveGrid.create({
    data: {
      id: gridId,
      projectId,
      title: preset.title,
      viewKind: "original",
      layoutMode: "plot_grid",
    },
  });
  const threadIds = new Map<string, string>();
  for (const [position, thread] of preset.threads.entries()) {
    const threadId = newId("wth");
    threadIds.set(thread.key, threadId);
    await tx.weaveThread.create({
      data: { id: threadId, gridId, projectId, title: thread.title, position },
    });
  }
  const beatIds: string[] = [];
  for (const [index, beat] of placed.entries()) {
    const beatId = newId("wvb");
    beatIds.push(beatId);
    await tx.weaveBeat.create({
      data: {
        id: beatId,
        gridId,
        projectId,
        title: beat.title,
        body: beat.prompt,
        threadId: threadIds.get(beat.threadKey) ?? null,
        cellOrder: beat.cellOrder,
        x: beat.x,
        y: beat.y,
        zIndex: index,
      },
    });
  }
  for (const link of preset.links) {
    const fromBeatId = beatIds[link.from];
    const toBeatId = beatIds[link.to];
    if (!fromBeatId || !toBeatId || fromBeatId === toBeatId) continue;
    await tx.weaveSetupPayoff.create({
      data: {
        id: newId("wvs"),
        workspaceId: project.workspaceId,
        fromBeatId,
        toBeatId,
        note: link.note,
      },
    });
  }
  await writeAudit(tx, {
    projectId,
    action: "weave_preset.grid",
    actor: "author",
    summary: `Started a grid from “${preset.title}”`,
    details: { presetId: preset.id, gridId, viewKind: "original", beatCount: placed.length },
  });
  await getWeaveGrid(tx, projectId, gridId);
  return gridId;
}
