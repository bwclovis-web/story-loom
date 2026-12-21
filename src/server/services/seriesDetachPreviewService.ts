import { errorIssue, type Issue } from "@/domain/issues";
import { parseJsonObject } from "@/domain/json";
import { readCharacterDevelopment } from "@/domain/characterDevelopment";
import {
  SERIES_DETACH_FUTURE_CHOICES,
  SERIES_DETACH_PREVIEW_KIND,
  seriesDetachToken,
  type SeriesDetachAvailability,
  type SeriesDetachClass,
  type SeriesDetachDirection,
  type SeriesDetachItem,
  type SeriesDetachPreview,
} from "@/domain/seriesDetachPreview";
import { isWorldType } from "@/ui/world";
import type { DbOrTx } from "../db";
import { NotFoundError } from "./errors";
import { resolveAvailableImage } from "./imageService";
import { listSeriesBookProjects } from "./projectService";
import { resolveAvailableReference } from "./seriesBibleService";
import { seriesSchemaStatus } from "./seriesMappingApplyService";

/**
 * Read-only Series detachment dependency preview.
 *
 * Current availability comes from resolveAvailableReference and
 * resolveAvailableImage. Sibling membership comes from listSeriesBookProjects.
 * Hypothetical availability applies the same sibling rule after the leaving
 * book would no longer be a member. This module writes nothing.
 */

export type SeriesDetachPreviewResult =
  | { status: "ready"; preview: SeriesDetachPreview }
  | { status: "schema"; message: string }
  | { status: "rejected"; issues: Issue[] };

interface ProjectRow {
  id: string;
  title: string;
  seriesName: string | null;
  trashedAt: Date | null;
}

interface RecordRow {
  id: string;
  projectId: string;
  title: string;
  type: string;
  worldScope: string | null;
  trashedAt: Date | null;
  fields: string;
}

interface ImageRow {
  id: string;
  projectId: string;
  recordId: string;
}

export async function previewDetachFromSeries(
  db: DbOrTx,
  input: { workspaceId: string; seriesId: string; projectId: string },
): Promise<SeriesDetachPreviewResult> {
  const schema = await seriesSchemaStatus(db);
  if (schema.status !== "ready") return { status: "schema", message: schema.message };

  const workspace = await db.workspace.findUnique({
    where: { id: input.workspaceId },
    select: { id: true, name: true, trashedAt: true },
  });
  if (!workspace || workspace.trashedAt) throw new NotFoundError(`Workspace ${input.workspaceId} not found`);

  const series = await db.series.findUnique({
    where: { id: input.seriesId },
    select: { id: true, workspaceId: true, name: true, trashedAt: true },
  });
  if (!series || series.workspaceId !== workspace.id) throw new NotFoundError(`Series ${input.seriesId} not found`);
  if (series.trashedAt) {
    return rejected("A trashed series cannot preview a book leaving. Nothing was written.");
  }

  const leaving = await db.project.findUnique({
    where: { id: input.projectId },
    select: { id: true, workspaceId: true, title: true, seriesName: true, trashedAt: true },
  });
  if (!leaving || leaving.workspaceId !== workspace.id) throw new NotFoundError(`Project ${input.projectId} not found`);
  if (leaving.trashedAt) {
    return rejected("A book in the Trash cannot preview leaving a series. Nothing was written.");
  }

  const membership = await db.seriesMembership.findUnique({
    where: { projectId: leaving.id },
    select: { seriesId: true, workspaceId: true, seriesPosition: true },
  });
  if (!membership || membership.seriesId !== series.id || membership.workspaceId !== workspace.id) {
    return rejected("That book is not a live member of this series. Nothing was written.");
  }

  const liveSiblings = await listSeriesBookProjects(db, leaving.id);
  if (!liveSiblings.some((book) => book.id === leaving.id)) {
    return rejected("That book is not a live member of this series. Nothing was written.");
  }

  const preview = await buildPreview(db, {
    workspaceId: workspace.id,
    workspaceName: workspace.name,
    seriesId: series.id,
    seriesName: series.name,
    leaving,
    seriesPosition: membership.seriesPosition,
    liveSiblings,
  });
  return { status: "ready", preview };
}

async function buildPreview(
  db: DbOrTx,
  input: {
    workspaceId: string;
    workspaceName: string;
    seriesId: string;
    seriesName: string;
    leaving: ProjectRow;
    seriesPosition: number | null;
    liveSiblings: Array<{ id: string; title: string; bookName: string | null }>;
  },
): Promise<SeriesDetachPreview> {
  const projects = await db.project.findMany({
    where: { workspaceId: input.workspaceId },
    select: { id: true, title: true, seriesName: true, trashedAt: true },
    orderBy: { id: "asc" },
  });
  const titles = new Map(projects.map((project) => [project.id, project.title]));
  const memberships = await db.seriesMembership.findMany({
    where: { workspaceId: input.workspaceId },
    select: { projectId: true, seriesId: true, seriesPosition: true },
    orderBy: { projectId: "asc" },
  });
  const currentMembership = new Map(memberships.map((row) => [row.projectId, row.seriesId]));
  const afterMembership = new Map(currentMembership);
  afterMembership.delete(input.leaving.id);

  const memberIds = memberships.filter((row) => row.seriesId === input.seriesId).map((row) => row.projectId);
  const memberSet = new Set(memberIds);
  const remainingMemberIds = memberIds.filter((id) => id !== input.leaving.id);

  const records = await db.record.findMany({
    where: { project: { workspaceId: input.workspaceId } },
    select: { id: true, projectId: true, title: true, type: true, worldScope: true, trashedAt: true, fields: true },
    orderBy: { id: "asc" },
  });
  const recordsById = new Map(records.map((record) => [record.id, record]));
  const images = await db.recordImage.findMany({
    where: { project: { workspaceId: input.workspaceId } },
    select: { id: true, projectId: true, recordId: true },
    orderBy: { id: "asc" },
  });
  const imagesById = new Map(images.map((image) => [image.id, image]));

  const items: SeriesDetachItem[] = [];
  const availability: SeriesDetachAvailability[] = [];

  items.push(
    item({
      class: "informational",
      kind: "membership",
      direction: "local",
      recordId: null,
      recordTitle: null,
      dependentId: input.leaving.id,
      homeProjectId: input.leaving.id,
      homeTitle: input.leaving.title,
      viewingProjectId: input.leaving.id,
      viewingTitle: input.leaving.title,
      storedScope: null,
      currentAvailable: null,
      hypotheticalAvailable: null,
      trashed: false,
      explanation:
        input.seriesPosition == null
          ? `${input.leaving.title} is an unpositioned member of ${input.seriesName}. This preview does not remove membership. A later detach would drop that membership.`
          : `${input.leaving.title} is series position ${input.seriesPosition} in ${input.seriesName}. This preview does not remove membership. A later detach would drop that position. Remaining books keep their positions.`,
    }),
  );

  items.push(
    item({
      class: "remaining_valid",
      kind: "series_name",
      direction: "local",
      recordId: null,
      recordTitle: null,
      dependentId: input.leaving.id,
      homeProjectId: input.leaving.id,
      homeTitle: input.leaving.title,
      viewingProjectId: input.leaving.id,
      viewingTitle: input.leaving.title,
      storedScope: input.leaving.seriesName,
      currentAvailable: null,
      hypotheticalAvailable: null,
      trashed: false,
      explanation: `Stored series name ${input.leaving.seriesName ? `"${input.leaving.seriesName}"` : "unset"} stays. Membership remains the sibling authority.`,
    }),
  );

  const liveViewerIds = input.liveSiblings.map((book) => book.id);
  for (const record of records) {
    if (!isWorldType(record.type)) continue;
    if (!memberSet.has(record.projectId) && record.projectId !== input.leaving.id) continue;
    const involved =
      record.projectId === input.leaving.id ||
      (record.worldScope === "series" && memberSet.has(record.projectId));
    if (!involved) continue;

    items.push(
      item({
        class: "remaining_valid",
        kind: "home_ownership",
        direction: "local",
        recordId: record.id,
        recordTitle: record.title,
        dependentId: record.id,
        homeProjectId: record.projectId,
        homeTitle: titles.get(record.projectId) ?? record.projectId,
        viewingProjectId: record.projectId,
        viewingTitle: titles.get(record.projectId) ?? record.projectId,
        storedScope: record.worldScope,
        currentAvailable: null,
        hypotheticalAvailable: null,
        trashed: Boolean(record.trashedAt),
        explanation: `${record.title} stays stored in ${titles.get(record.projectId) ?? record.projectId}. Home project identity is the ownership location and is not relocated.`,
      }),
    );

    if (record.worldScope !== "series") {
      if (record.projectId === input.leaving.id) {
        const current = await currentReferenceAvailable(db, input.leaving.id, record.id);
        items.push(
          item({
            class: "remaining_valid",
            kind: "book_local_record",
            direction: "local",
            recordId: record.id,
            recordTitle: record.title,
            dependentId: record.id,
            homeProjectId: record.projectId,
            homeTitle: titles.get(record.projectId) ?? record.projectId,
            viewingProjectId: input.leaving.id,
            viewingTitle: input.leaving.title,
            storedScope: record.worldScope,
            currentAvailable: current,
            hypotheticalAvailable: current,
            trashed: Boolean(record.trashedAt),
            explanation: `${record.title} is book-local. Leaving the series does not change its stored scope or home ownership.`,
          }),
        );
      }
      continue;
    }

    for (const viewerId of liveViewerIds) {
      const current = await currentReferenceAvailable(db, viewerId, record.id);
      const hypothetical = hypotheticalReferenceAvailable({
        viewingProjectId: viewerId,
        record,
        leavingProjectId: input.leaving.id,
        afterMembership,
      });
      if (viewerId !== record.projectId || current !== hypothetical) {
        availability.push({
          recordId: record.id,
          recordTitle: record.title,
          viewingProjectId: viewerId,
          viewingTitle: titles.get(viewerId) ?? viewerId,
          currentAvailable: current,
          hypotheticalAvailable: hypothetical,
        });
      }
      if (current === hypothetical && viewerId === record.projectId) continue;
      if (current === hypothetical) continue;
      items.push(
        item({
          class: "author_decision",
          kind: "series_shared_record",
          direction: record.projectId === input.leaving.id ? "inbound" : "outbound",
          recordId: record.id,
          recordTitle: record.title,
          dependentId: record.id,
          homeProjectId: record.projectId,
          homeTitle: titles.get(record.projectId) ?? record.projectId,
          viewingProjectId: viewerId,
          viewingTitle: titles.get(viewerId) ?? viewerId,
          storedScope: "series",
          currentAvailable: current,
          hypotheticalAvailable: hypothetical,
          trashed: Boolean(record.trashedAt),
          explanation: `${record.title} stays stored in ${titles.get(record.projectId) ?? record.projectId} with stored scope series. ${titles.get(viewerId) ?? viewerId} can ${current ? "open" : "not open"} it now and ${hypothetical ? "could still open" : "could no longer open"} it after membership ends. A later author decision is required. Leave-shared cannot keep sibling availability.`,
        }),
      );
    }
  }

  await addBackupDependents(db, {
    items,
    leavingId: input.leaving.id,
    memberSet,
    remainingMemberIds,
    titles,
    recordsById,
    imagesById,
    currentMembership,
    afterMembership,
  });

  await addSameProjectDependents(db, {
    items,
    leavingId: input.leaving.id,
    titles,
    recordsById,
    afterMembership,
  });

  await addWeaveWorldRefDependents(db, {
    items,
    leavingId: input.leaving.id,
    memberSet,
    titles,
    recordsById,
    currentMembership,
    afterMembership,
  });

  await addInformational(db, {
    items,
    leaving: input.leaving,
    memberIds,
    remainingMemberIds,
    titles,
    recordsById,
    afterMembership,
  });

  items.sort(compareItems);
  availability.sort(
    (a, b) =>
      a.recordId.localeCompare(b.recordId) ||
      a.viewingProjectId.localeCompare(b.viewingProjectId) ||
      Number(a.currentAvailable) - Number(b.currentAvailable),
  );

  const body: Omit<SeriesDetachPreview, "previewToken"> = {
    kind: SERIES_DETACH_PREVIEW_KIND,
    workspaceId: input.workspaceId,
    workspaceName: input.workspaceName,
    seriesId: input.seriesId,
    seriesName: input.seriesName,
    leavingProjectId: input.leaving.id,
    leavingTitle: input.leaving.title,
    seriesPosition: input.seriesPosition,
    siblingProjectIds: [...input.liveSiblings.map((book) => book.id)].sort(),
    items,
    availability: uniqueAvailability(availability),
    futureChoices: SERIES_DETACH_FUTURE_CHOICES,
    writesNothing: true,
  };
  return { ...body, previewToken: seriesDetachToken(body) };
}

async function addBackupDependents(
  db: DbOrTx,
  ctx: {
    items: SeriesDetachItem[];
    leavingId: string;
    memberSet: Set<string>;
    remainingMemberIds: string[];
    titles: Map<string, string>;
    recordsById: Map<string, RecordRow>;
    imagesById: Map<string, ImageRow>;
    currentMembership: Map<string, string>;
    afterMembership: Map<string, string>;
  },
) {
  const projectIds = [...ctx.memberSet];
  const [pins, cards, maps, boards, placeRelations, recordRelations] = await Promise.all([
    db.worldMapPin.findMany({
      where: { projectId: { in: projectIds } },
      select: { id: true, projectId: true, recordId: true, mapId: true },
      orderBy: { id: "asc" },
    }),
    db.boardCard.findMany({
      where: { projectId: { in: projectIds } },
      select: { id: true, projectId: true, recordId: true, imageId: true, kind: true, boardId: true },
      orderBy: { id: "asc" },
    }),
    db.worldMap.findMany({
      where: { projectId: { in: projectIds } },
      select: { id: true, projectId: true, imageId: true, title: true },
      orderBy: { id: "asc" },
    }),
    db.board.findMany({
      where: { projectId: { in: projectIds } },
      select: { id: true, title: true },
      orderBy: { id: "asc" },
    }),
    db.placeRelation.findMany({
      where: { projectId: { in: projectIds } },
      select: { id: true, projectId: true, fromRecordId: true, toRecordId: true, scope: true },
      orderBy: { id: "asc" },
    }),
    db.recordRelation.findMany({
      where: { projectId: { in: projectIds } },
      select: { id: true, projectId: true, fromRecordId: true, toRecordId: true, scope: true },
      orderBy: { id: "asc" },
    }),
  ]);

  const mapTitles = new Map(maps.map((map) => [map.id, map.title]));
  const boardTitles = new Map(boards.map((board) => [board.id, board.title]));

  for (const pin of pins) {
    if (!pin.recordId) continue;
    await classifySeriesReference(db, ctx, {
      kind: "world_map_pin",
      dependentId: pin.id,
      owningProjectId: pin.projectId,
      recordId: pin.recordId,
      storedScope: ctx.recordsById.get(pin.recordId)?.worldScope ?? null,
      label: `Map pin ${pin.id}`,
      containerTitle: mapTitles.get(pin.mapId) ?? pin.mapId,
    });
  }

  for (const card of cards) {
    if (card.recordId) {
      await classifySeriesReference(db, ctx, {
        kind: "board_card",
        dependentId: card.id,
        owningProjectId: card.projectId,
        recordId: card.recordId,
        storedScope: ctx.recordsById.get(card.recordId)?.worldScope ?? null,
        label: `Board card ${card.id}`,
        containerTitle: boardTitles.get(card.boardId) ?? card.boardId,
      });
    }
    if (card.imageId) {
      const image = ctx.imagesById.get(card.imageId);
      if (!image) continue;
      await classifySeriesReference(db, ctx, {
        kind: "board_card_image",
        dependentId: card.id,
        owningProjectId: card.projectId,
        recordId: image.recordId,
        imageId: image.id,
        storedScope: ctx.recordsById.get(image.recordId)?.worldScope ?? null,
        label: `Board card ${card.id} image`,
        containerTitle: boardTitles.get(card.boardId) ?? card.boardId,
      });
    }
  }

  for (const map of maps) {
    const image = ctx.imagesById.get(map.imageId);
    if (!image) continue;
    await classifySeriesReference(db, ctx, {
      kind: "world_map_image",
      dependentId: map.id,
      owningProjectId: map.projectId,
      recordId: image.recordId,
      imageId: image.id,
      storedScope: ctx.recordsById.get(image.recordId)?.worldScope ?? null,
      label: `Map ${map.title}`,
      containerTitle: map.title,
    });
  }

  for (const relation of placeRelations) {
    await classifyRelation(db, ctx, {
      kind: "place_relation",
      dependentId: relation.id,
      owningProjectId: relation.projectId,
      fromRecordId: relation.fromRecordId,
      toRecordId: relation.toRecordId,
      scope: relation.scope,
      containerTitle: "Relationships",
    });
  }
  for (const relation of recordRelations) {
    await classifyRelation(db, ctx, {
      kind: "record_relation",
      dependentId: relation.id,
      owningProjectId: relation.projectId,
      fromRecordId: relation.fromRecordId,
      toRecordId: relation.toRecordId,
      scope: relation.scope,
      containerTitle: "Relationships",
    });
  }
}

async function classifySeriesReference(
  db: DbOrTx,
  ctx: {
    items: SeriesDetachItem[];
    leavingId: string;
    titles: Map<string, string>;
    recordsById: Map<string, RecordRow>;
    currentMembership: Map<string, string>;
    afterMembership: Map<string, string>;
  },
  input: {
    kind: string;
    dependentId: string;
    owningProjectId: string;
    recordId: string;
    imageId?: string;
    storedScope: string | null;
    label: string;
    containerTitle?: string | null;
  },
) {
  const record = ctx.recordsById.get(input.recordId);
  if (!record) return;
  const currentlyOk = seriesCompatible(input.owningProjectId, record, ctx.currentMembership);
  const afterOk = seriesCompatible(input.owningProjectId, record, ctx.afterMembership);
  const sameProject = record.projectId === input.owningProjectId;
  const direction = directionOf(ctx.leavingId, input.owningProjectId, record.projectId);
  if (!sameProject && direction === "none") return;

  const currentAvailable = input.imageId
    ? Boolean(await resolveAvailableImage(db, input.owningProjectId, input.imageId))
    : await currentReferenceAvailable(db, input.owningProjectId, record.id);
  const hypotheticalAvailable = input.imageId
    ? hypotheticalImageAvailable({
        viewingProjectId: input.owningProjectId,
        imageRecord: record,
        leavingProjectId: ctx.leavingId,
        afterMembership: ctx.afterMembership,
      })
    : hypotheticalReferenceAvailable({
        viewingProjectId: input.owningProjectId,
        record,
        leavingProjectId: ctx.leavingId,
        afterMembership: ctx.afterMembership,
      });

  if (sameProject) {
    ctx.items.push(
      item({
        class: "remaining_valid",
        kind: input.kind,
        direction: "local",
        recordId: record.id,
        recordTitle: record.title,
        dependentId: input.dependentId,
        homeProjectId: record.projectId,
        homeTitle: ctx.titles.get(record.projectId) ?? record.projectId,
        viewingProjectId: input.owningProjectId,
        viewingTitle: ctx.titles.get(input.owningProjectId) ?? input.owningProjectId,
        storedScope: input.storedScope,
        currentAvailable,
        hypotheticalAvailable,
        trashed: Boolean(record.trashedAt),
        containerTitle: input.containerTitle ?? null,
        explanation: `${input.label} cites ${record.title} in the same book. Same-project references stay valid after membership ends.`,
      }),
    );
    return;
  }

  if (!currentlyOk || (currentlyOk && !afterOk)) {
    ctx.items.push(
      item({
        class: "blocking",
        kind: input.kind,
        direction,
        recordId: record.id,
        recordTitle: record.title,
        dependentId: input.dependentId,
        homeProjectId: record.projectId,
        homeTitle: ctx.titles.get(record.projectId) ?? record.projectId,
        viewingProjectId: input.owningProjectId,
        viewingTitle: ctx.titles.get(input.owningProjectId) ?? input.owningProjectId,
        storedScope: input.storedScope,
        currentAvailable,
        hypotheticalAvailable,
        trashed: Boolean(record.trashedAt),
        containerTitle: input.containerTitle ?? null,
        explanation: !currentlyOk
          ? `${input.label} in ${ctx.titles.get(input.owningProjectId) ?? input.owningProjectId} already cites ${record.title} stored in ${ctx.titles.get(record.projectId) ?? record.projectId} in a way a version 2 portable backup cannot restore. An unavailable citation is not permission to ignore it. Detach stays refused while this row remains.`
          : `${input.label} in ${ctx.titles.get(input.owningProjectId) ?? input.owningProjectId} cites ${record.title} stored in ${ctx.titles.get(record.projectId) ?? record.projectId}. After membership ends, a version 2 portable backup would be unrestorable while this row remains.`,
      }),
    );
  }
}

async function classifyRelation(
  db: DbOrTx,
  ctx: {
    items: SeriesDetachItem[];
    leavingId: string;
    titles: Map<string, string>;
    recordsById: Map<string, RecordRow>;
    currentMembership: Map<string, string>;
    afterMembership: Map<string, string>;
  },
  input: {
    kind: string;
    dependentId: string;
    owningProjectId: string;
    fromRecordId: string;
    toRecordId: string;
    scope: string;
    containerTitle?: string | null;
  },
) {
  const from = ctx.recordsById.get(input.fromRecordId);
  const to = ctx.recordsById.get(input.toRecordId);
  if (!from || !to) return;
  const involvesLeaving =
    input.owningProjectId === ctx.leavingId || from.projectId === ctx.leavingId || to.projectId === ctx.leavingId;
  if (!involvesLeaving && input.scope !== "series") return;

  if (input.scope !== "series") {
    if (input.owningProjectId !== ctx.leavingId) return;
    const current = await currentReferenceAvailable(db, input.owningProjectId, from.id);
    ctx.items.push(
      item({
        class: "remaining_valid",
        kind: input.kind,
        direction: "local",
        recordId: from.id,
        recordTitle: from.title,
        dependentId: input.dependentId,
        homeProjectId: from.projectId,
        homeTitle: ctx.titles.get(from.projectId) ?? from.projectId,
        viewingProjectId: input.owningProjectId,
        viewingTitle: ctx.titles.get(input.owningProjectId) ?? input.owningProjectId,
        storedScope: "book",
        currentAvailable: current,
        hypotheticalAvailable: current,
        trashed: Boolean(from.trashedAt || to.trashedAt),
        containerTitle: input.containerTitle ?? "Relationships",
        explanation: `Book-scoped relation ${input.dependentId} stays in ${ctx.titles.get(input.owningProjectId) ?? input.owningProjectId}. Leaving the series does not rewrite it.`,
      }),
    );
    return;
  }

  const currentlyOk =
    seriesCompatible(input.owningProjectId, from, ctx.currentMembership) &&
    seriesCompatible(input.owningProjectId, to, ctx.currentMembership);
  const afterOk =
    seriesCompatible(input.owningProjectId, from, ctx.afterMembership) &&
    seriesCompatible(input.owningProjectId, to, ctx.afterMembership);
  if (!involvesLeaving) return;

  const currentAvailable =
    (await currentReferenceAvailable(db, input.owningProjectId, from.id)) &&
    (await currentReferenceAvailable(db, input.owningProjectId, to.id));
  const hypotheticalAvailable =
    hypotheticalReferenceAvailable({
      viewingProjectId: input.owningProjectId,
      record: from,
      leavingProjectId: ctx.leavingId,
      afterMembership: ctx.afterMembership,
    }) &&
    hypotheticalReferenceAvailable({
      viewingProjectId: input.owningProjectId,
      record: to,
      leavingProjectId: ctx.leavingId,
      afterMembership: ctx.afterMembership,
    });

  if (!currentlyOk || (currentlyOk && !afterOk)) {
    ctx.items.push(
      item({
        class: "blocking",
        kind: input.kind,
        direction: relationDirection(ctx.leavingId, input.owningProjectId, from.projectId, to.projectId),
        recordId: from.id,
        recordTitle: `${from.title} / ${to.title}`,
        dependentId: input.dependentId,
        homeProjectId: from.projectId,
        homeTitle: ctx.titles.get(from.projectId) ?? from.projectId,
        viewingProjectId: input.owningProjectId,
        viewingTitle: ctx.titles.get(input.owningProjectId) ?? input.owningProjectId,
        storedScope: "series",
        currentAvailable,
        hypotheticalAvailable,
        trashed: Boolean(from.trashedAt || to.trashedAt),
        containerTitle: input.containerTitle ?? "Relationships",
        explanation: !currentlyOk
          ? `Series-scoped relation ${input.dependentId} in ${ctx.titles.get(input.owningProjectId) ?? input.owningProjectId} already joins ${from.title} and ${to.title} in a way a version 2 portable backup cannot restore. An unavailable citation is not permission to ignore it. Detach stays refused while this relation remains.`
          : `Series-scoped relation ${input.dependentId} in ${ctx.titles.get(input.owningProjectId) ?? input.owningProjectId} joins ${from.title} and ${to.title}. After membership ends, a version 2 portable backup would be unrestorable while this relation remains.`,
      }),
    );
  }
}

async function addSameProjectDependents(
  db: DbOrTx,
  ctx: {
    items: SeriesDetachItem[];
    leavingId: string;
    titles: Map<string, string>;
    recordsById: Map<string, RecordRow>;
    afterMembership: Map<string, string>;
  },
) {
  const leavingTitle = ctx.titles.get(ctx.leavingId) ?? ctx.leavingId;
  const [links, sceneLocations, eventLocations, facts, evidence, readingPins] = await Promise.all([
    db.recordLink.findMany({
      where: { projectId: ctx.leavingId },
      select: { id: true, toRecordId: true },
      orderBy: { id: "asc" },
    }),
    db.sceneLocation.findMany({
      where: { projectId: ctx.leavingId },
      select: { id: true, locationRecordId: true },
      orderBy: { id: "asc" },
    }),
    db.storyEventLocation.findMany({
      where: { projectId: ctx.leavingId },
      select: { id: true, locationRecordId: true },
      orderBy: { id: "asc" },
    }),
    db.establishedFact.findMany({
      where: { projectId: ctx.leavingId },
      select: { id: true, subjectRecordId: true },
      orderBy: { id: "asc" },
    }),
    db.factEvidence.findMany({
      where: { projectId: ctx.leavingId },
      select: { id: true, sourceRecordId: true },
      orderBy: { id: "asc" },
    }),
    db.readingPin.findMany({
      where: { projectId: ctx.leavingId },
      select: { id: true, recordId: true },
      orderBy: { id: "asc" },
    }),
  ]);

  const rows: Array<{ kind: string; id: string; recordId: string; label: string }> = [
    ...links.map((row) => ({ kind: "record_link", id: row.id, recordId: row.toRecordId, label: "Manuscript link" })),
    ...sceneLocations.map((row) => ({
      kind: "scene_location",
      id: row.id,
      recordId: row.locationRecordId,
      label: "Scene location",
    })),
    ...eventLocations.map((row) => ({
      kind: "story_event_location",
      id: row.id,
      recordId: row.locationRecordId,
      label: "Story-event location",
    })),
    ...facts.map((row) => ({ kind: "established_fact", id: row.id, recordId: row.subjectRecordId, label: "Established fact" })),
    ...evidence.map((row) => ({ kind: "fact_evidence", id: row.id, recordId: row.sourceRecordId, label: "Fact evidence" })),
    ...readingPins.map((row) => ({ kind: "reading_pin", id: row.id, recordId: row.recordId, label: "Reading pin" })),
  ];

  for (const row of rows) {
    const record = ctx.recordsById.get(row.recordId);
    if (!record) continue;
    const current = await currentReferenceAvailable(db, ctx.leavingId, record.id);
    const sameProject = record.projectId === ctx.leavingId;
    ctx.items.push(
      item({
        class: sameProject ? "remaining_valid" : "informational",
        kind: row.kind,
        direction: sameProject ? "local" : "outbound",
        recordId: record.id,
        recordTitle: record.title,
        dependentId: row.id,
        homeProjectId: record.projectId,
        homeTitle: ctx.titles.get(record.projectId) ?? record.projectId,
        viewingProjectId: ctx.leavingId,
        viewingTitle: leavingTitle,
        storedScope: record.worldScope,
        currentAvailable: current,
        hypotheticalAvailable: sameProject
          ? current
          : hypotheticalReferenceAvailable({
              viewingProjectId: ctx.leavingId,
              record,
              leavingProjectId: ctx.leavingId,
              afterMembership: ctx.afterMembership,
            }),
        trashed: Boolean(record.trashedAt),
        explanation: sameProject
          ? `${row.label} ${row.id} cites ${record.title} in ${leavingTitle}. Manuscript and same-project dependents stay valid and are not detach blockers.`
          : `${row.label} ${row.id} cites ${record.title} stored in another book. Version 2 backup already requires this dependent to stay in the same project. It is not classified as a detach blocker.`,
      }),
    );
  }
}

async function addWeaveWorldRefDependents(
  db: DbOrTx,
  ctx: {
    items: SeriesDetachItem[];
    leavingId: string;
    memberSet: Set<string>;
    titles: Map<string, string>;
    recordsById: Map<string, RecordRow>;
    currentMembership: Map<string, string>;
    afterMembership: Map<string, string>;
  },
) {
  const refs = await db.weaveBeatWorldRef.findMany({
    where: { projectId: { in: [...ctx.memberSet] } },
    select: {
      id: true,
      projectId: true,
      recordId: true,
      beat: { select: { title: true, grid: { select: { title: true } } } },
    },
    orderBy: { id: "asc" },
  });

  for (const ref of refs) {
    const record = ctx.recordsById.get(ref.recordId);
    if (!record) continue;
    const currentlyOk = seriesCompatible(ref.projectId, record, ctx.currentMembership);
    const afterOk = seriesCompatible(ref.projectId, record, ctx.afterMembership);
    const sameProject = record.projectId === ref.projectId;
    const direction = directionOf(ctx.leavingId, ref.projectId, record.projectId);
    if (!sameProject && direction === "none") continue;

    const currentAvailable = await currentReferenceAvailable(db, ref.projectId, record.id);
    const hypotheticalAvailable = hypotheticalReferenceAvailable({
      viewingProjectId: ref.projectId,
      record,
      leavingProjectId: ctx.leavingId,
      afterMembership: ctx.afterMembership,
    });
    const viewingTitle = ctx.titles.get(ref.projectId) ?? ref.projectId;
    const homeTitle = ctx.titles.get(record.projectId) ?? record.projectId;
    const containerTitle = weaveContainerTitle(ref.beat);

    if (sameProject) {
      ctx.items.push(
        item({
          class: "remaining_valid",
          kind: "weave_world_ref",
          direction: "local",
          recordId: record.id,
          recordTitle: record.title,
          dependentId: ref.id,
          homeProjectId: record.projectId,
          homeTitle,
          viewingProjectId: ref.projectId,
          viewingTitle,
          storedScope: record.worldScope,
          currentAvailable,
          hypotheticalAvailable,
          trashed: Boolean(record.trashedAt),
          containerTitle,
          explanation: `Weave world reference ${ref.id} cites ${record.title} in ${viewingTitle}. Same-project Weave citations stay valid and are not detach blockers.`,
        }),
      );
      continue;
    }

    if (!currentlyOk || (currentlyOk && !afterOk)) {
      ctx.items.push(
        item({
          class: "blocking",
          kind: "weave_world_ref",
          direction,
          recordId: record.id,
          recordTitle: record.title,
          dependentId: ref.id,
          homeProjectId: record.projectId,
          homeTitle,
          viewingProjectId: ref.projectId,
          viewingTitle,
          storedScope: record.worldScope,
          currentAvailable,
          hypotheticalAvailable,
          trashed: Boolean(record.trashedAt),
          containerTitle,
          explanation: !currentlyOk
            ? `Weave world reference ${ref.id} in ${viewingTitle} already cites ${record.title} stored in ${homeTitle} in a way a version 2 portable backup cannot restore. An unavailable citation is not permission to ignore it. Detach stays refused while this row remains.`
            : `Weave world reference ${ref.id} in ${viewingTitle} cites ${record.title} stored in ${homeTitle}. After membership ends, a version 2 portable backup would be unrestorable while this row remains.`,
        }),
      );
    }
  }
}

async function addInformational(
  db: DbOrTx,
  ctx: {
    items: SeriesDetachItem[];
    leaving: ProjectRow;
    memberIds: string[];
    remainingMemberIds: string[];
    titles: Map<string, string>;
    recordsById: Map<string, RecordRow>;
    afterMembership: Map<string, string>;
  },
) {
  const [templates, categories, contradictions, contextItems] = await Promise.all([
    db.worldKindTemplate.findMany({
      where: { projectId: { in: ctx.memberIds }, worldScope: "series" },
      select: { id: true, projectId: true, kind: true, label: true, worldScope: true },
      orderBy: { id: "asc" },
    }),
    db.worldCategoryDefinition.findMany({
      where: { projectId: { in: ctx.memberIds }, worldScope: "series" },
      select: { id: true, projectId: true, slug: true, label: true, worldScope: true },
      orderBy: { id: "asc" },
    }),
    db.worldContradictionCheck.findMany({
      where: { projectId: { in: ctx.memberIds } },
      select: { id: true, projectId: true, worldRecordId: true },
      orderBy: { id: "asc" },
    }),
    db.assistantContextItem.findMany({
      where: { message: { conversation: { projectId: { in: ctx.memberIds } } } },
      select: {
        id: true,
        recordId: true,
        message: { select: { conversation: { select: { projectId: true } } } },
      },
      orderBy: { id: "asc" },
    }),
  ]);

  for (const template of templates) {
    if (template.projectId !== ctx.leaving.id && !ctx.remainingMemberIds.includes(template.projectId)) continue;
    ctx.items.push(
      item({
        class: "informational",
        kind: "world_kind_template",
        direction: template.projectId === ctx.leaving.id ? "inbound" : "outbound",
        recordId: null,
        recordTitle: template.label?.trim() || template.kind,
        dependentId: template.id,
        homeProjectId: template.projectId,
        homeTitle: ctx.titles.get(template.projectId) ?? template.projectId,
        viewingProjectId: ctx.leaving.id,
        viewingTitle: ctx.leaving.title,
        storedScope: template.worldScope,
        currentAvailable: null,
        hypotheticalAvailable: null,
        trashed: false,
        explanation: `Series-scoped template ${template.label?.trim() || template.kind} stays stored in ${ctx.titles.get(template.projectId) ?? template.projectId}. Sibling discovery stops after membership ends. The stored row is not rewritten.`,
      }),
    );
  }

  for (const category of categories) {
    ctx.items.push(
      item({
        class: "informational",
        kind: "world_category",
        direction: category.projectId === ctx.leaving.id ? "inbound" : "outbound",
        recordId: null,
        recordTitle: category.label,
        dependentId: category.id,
        homeProjectId: category.projectId,
        homeTitle: ctx.titles.get(category.projectId) ?? category.projectId,
        viewingProjectId: ctx.leaving.id,
        viewingTitle: ctx.leaving.title,
        storedScope: category.worldScope,
        currentAvailable: null,
        hypotheticalAvailable: null,
        trashed: false,
        explanation: `Series-scoped category ${category.label} stays stored in ${ctx.titles.get(category.projectId) ?? category.projectId}. Sibling discovery stops after membership ends. The stored row is not rewritten.`,
      }),
    );
  }

  ctx.items.push(
    item({
      class: "informational",
      kind: "character_series_matrix",
      direction: "local",
      recordId: null,
      recordTitle: null,
      dependentId: ctx.leaving.id,
      homeProjectId: ctx.leaving.id,
      homeTitle: ctx.leaving.title,
      viewingProjectId: ctx.leaving.id,
      viewingTitle: ctx.leaving.title,
      storedScope: null,
      currentAvailable: null,
      hypotheticalAvailable: null,
      trashed: false,
      explanation: `${ctx.leaving.title} currently appears in the series character matrix through live membership. After membership ends, that book drops out of the matrix. Home dossiers stay.`,
    }),
  );

  for (const record of ctx.recordsById.values()) {
    if (record.projectId !== ctx.leaving.id || record.type !== "character_dossier") continue;
    let fields: Record<string, unknown> = {};
    try {
      fields = parseJsonObject(record.fields) as Record<string, unknown>;
    } catch {
      continue;
    }
    const profile = readCharacterDevelopment(fields).profile;
    const cited = new Set<string>();
    if (profile.variant?.foundationRecordId) cited.add(profile.variant.foundationRecordId);
    for (const arc of profile.arcs) {
      for (const id of arc.participantRecordIds) cited.add(id);
      for (const perception of arc.perceptions) cited.add(perception.recordId);
      for (const milestone of arc.milestones) {
        if (milestone.chapterRecordId) cited.add(milestone.chapterRecordId);
        if (milestone.sceneRecordId) cited.add(milestone.sceneRecordId);
        if (milestone.referenceRecordId) cited.add(milestone.referenceRecordId);
      }
    }
    for (const recordId of [...cited].sort()) {
      const citedRecord = ctx.recordsById.get(recordId);
      if (!citedRecord) continue;
      const current = await currentReferenceAvailable(db, ctx.leaving.id, recordId);
      const hypothetical = hypotheticalReferenceAvailable({
        viewingProjectId: ctx.leaving.id,
        record: citedRecord,
        leavingProjectId: ctx.leaving.id,
        afterMembership: ctx.afterMembership,
      });
      if (current === hypothetical && citedRecord.projectId === ctx.leaving.id) continue;
      ctx.items.push(
        item({
          class: "informational",
          kind: "character_development_ref",
          direction: citedRecord.projectId === ctx.leaving.id ? "local" : "outbound",
          recordId: citedRecord.id,
          recordTitle: citedRecord.title,
          dependentId: record.id,
          homeProjectId: citedRecord.projectId,
          homeTitle: ctx.titles.get(citedRecord.projectId) ?? citedRecord.projectId,
          viewingProjectId: ctx.leaving.id,
          viewingTitle: ctx.leaving.title,
          storedScope: citedRecord.worldScope,
          currentAvailable: current,
          hypotheticalAvailable: hypothetical,
          trashed: Boolean(citedRecord.trashedAt),
          explanation: `Character development on ${record.title} stores ${citedRecord.title}. The JSON is not rewritten. ${ctx.leaving.title} can ${current ? "open" : "not open"} that record now and ${hypothetical ? "could still open" : "could no longer open"} it after membership ends.`,
        }),
      );
    }
  }

  for (const check of contradictions) {
    const record = ctx.recordsById.get(check.worldRecordId);
    if (!record) continue;
    if (check.projectId !== ctx.leaving.id && record.projectId !== ctx.leaving.id) continue;
    const current = await currentReferenceAvailable(db, check.projectId, record.id);
    const hypothetical = hypotheticalReferenceAvailable({
      viewingProjectId: check.projectId,
      record,
      leavingProjectId: ctx.leaving.id,
      afterMembership: ctx.afterMembership,
    });
    ctx.items.push(
      item({
        class: "informational",
        kind: "world_contradiction",
        direction: directionOf(ctx.leaving.id, check.projectId, record.projectId),
        recordId: record.id,
        recordTitle: record.title,
        dependentId: check.id,
        homeProjectId: record.projectId,
        homeTitle: ctx.titles.get(record.projectId) ?? record.projectId,
        viewingProjectId: check.projectId,
        viewingTitle: ctx.titles.get(check.projectId) ?? check.projectId,
        storedScope: record.worldScope,
        currentAvailable: current,
        hypotheticalAvailable: hypothetical,
        trashed: Boolean(record.trashedAt),
        explanation: `Contradiction check ${check.id} cites ${record.title}. The stored row stays. Version 2 backup requires the record to exist. Availability may change after membership ends.`,
      }),
    );
  }

  for (const context of contextItems) {
    const record = ctx.recordsById.get(context.recordId);
    if (!record) continue;
    const viewingProjectId = context.message.conversation.projectId;
    if (viewingProjectId !== ctx.leaving.id && record.projectId !== ctx.leaving.id) continue;
    const current = await currentReferenceAvailable(db, viewingProjectId, record.id);
    const hypothetical = hypotheticalReferenceAvailable({
      viewingProjectId,
      record,
      leavingProjectId: ctx.leaving.id,
      afterMembership: ctx.afterMembership,
    });
    ctx.items.push(
      item({
        class: "informational",
        kind: "assistant_context",
        direction: directionOf(ctx.leaving.id, viewingProjectId, record.projectId),
        recordId: record.id,
        recordTitle: record.title,
        dependentId: context.id,
        homeProjectId: record.projectId,
        homeTitle: ctx.titles.get(record.projectId) ?? record.projectId,
        viewingProjectId,
        viewingTitle: ctx.titles.get(viewingProjectId) ?? viewingProjectId,
        storedScope: record.worldScope,
        currentAvailable: current,
        hypotheticalAvailable: hypothetical,
        trashed: Boolean(record.trashedAt),
        explanation: `Historical assistant context ${context.id} cites ${record.title}. The historical row stays. Future retrieval follows current reference availability.`,
      }),
    );
  }
}

async function currentReferenceAvailable(db: DbOrTx, viewingProjectId: string, recordId: string): Promise<boolean> {
  return Boolean(await resolveAvailableReference(db, viewingProjectId, recordId));
}

function hypotheticalReferenceAvailable(input: {
  viewingProjectId: string;
  record: RecordRow;
  leavingProjectId: string;
  afterMembership: Map<string, string>;
}): boolean {
  if (input.record.trashedAt) return false;
  if (input.record.projectId === input.viewingProjectId) return true;
  if (input.record.worldScope !== "series") return false;
  if (!isWorldType(input.record.type)) return false;
  const viewingSeries = input.afterMembership.get(input.viewingProjectId);
  const homeSeries = input.afterMembership.get(input.record.projectId);
  return Boolean(viewingSeries && homeSeries && viewingSeries === homeSeries);
}

function hypotheticalImageAvailable(input: {
  viewingProjectId: string;
  imageRecord: RecordRow;
  leavingProjectId: string;
  afterMembership: Map<string, string>;
}): boolean {
  return hypotheticalReferenceAvailable({
    viewingProjectId: input.viewingProjectId,
    record: input.imageRecord,
    leavingProjectId: input.leavingProjectId,
    afterMembership: input.afterMembership,
  });
}

function weaveContainerTitle(beat: { title: string; grid: { title: string } } | null | undefined): string | null {
  const gridTitle = beat?.grid.title.trim() ?? "";
  const beatTitle = beat?.title.trim() ?? "";
  if (gridTitle && beatTitle) return `${gridTitle} / ${beatTitle}`;
  if (gridTitle) return gridTitle;
  return null;
}

function seriesCompatible(owningProjectId: string, record: RecordRow, membership: Map<string, string>): boolean {
  if (record.projectId === owningProjectId) return true;
  if (record.worldScope !== "series") return false;
  const series = membership.get(owningProjectId);
  const homeSeries = membership.get(record.projectId);
  return Boolean(series && homeSeries && series === homeSeries);
}

function directionOf(leavingId: string, owningProjectId: string, homeProjectId: string): SeriesDetachDirection {
  if (owningProjectId === leavingId && homeProjectId === leavingId) return "local";
  if (owningProjectId === leavingId && homeProjectId !== leavingId) return "outbound";
  if (owningProjectId !== leavingId && homeProjectId === leavingId) return "inbound";
  return "none";
}

function relationDirection(
  leavingId: string,
  owningProjectId: string,
  fromProjectId: string,
  toProjectId: string,
): SeriesDetachDirection {
  if (fromProjectId === leavingId && toProjectId === leavingId && owningProjectId === leavingId) return "local";
  if (owningProjectId === leavingId) return "outbound";
  if (fromProjectId === leavingId || toProjectId === leavingId) return "inbound";
  return "none";
}

function item(input: Omit<SeriesDetachItem, "id">): SeriesDetachItem {
  return {
    ...input,
    id: [input.class, input.kind, input.dependentId ?? "", input.recordId ?? "", input.viewingProjectId ?? ""].join(":"),
  };
}

function compareItems(a: SeriesDetachItem, b: SeriesDetachItem): number {
  return (
    classOrder(a.class) - classOrder(b.class) ||
    a.kind.localeCompare(b.kind) ||
    (a.homeProjectId ?? "").localeCompare(b.homeProjectId ?? "") ||
    (a.recordId ?? "").localeCompare(b.recordId ?? "") ||
    (a.dependentId ?? "").localeCompare(b.dependentId ?? "") ||
    (a.viewingProjectId ?? "").localeCompare(b.viewingProjectId ?? "")
  );
}

function classOrder(value: SeriesDetachClass): number {
  if (value === "blocking") return 0;
  if (value === "author_decision") return 1;
  if (value === "remaining_valid") return 2;
  return 3;
}

function uniqueAvailability(rows: SeriesDetachAvailability[]): SeriesDetachAvailability[] {
  const seen = new Set<string>();
  const out: SeriesDetachAvailability[] = [];
  for (const row of rows) {
    const key = `${row.recordId}:${row.viewingProjectId}:${row.currentAvailable}:${row.hypotheticalAvailable}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  return out;
}

function rejected(message: string): { status: "rejected"; issues: Issue[] } {
  return { status: "rejected", issues: [errorIssue("INVALID_CHANGE", message)] };
}
