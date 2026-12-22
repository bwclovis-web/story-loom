/**
 * Read-only inspection of published character-development and Living World
 * Profile overlays. This module does not write records, overlays, Weave rows,
 * knowledge, canon, or story events. Variant dossiers are omitted.
 */

import { RECORD_TYPE_LABELS, isRecordType } from "@/domain/recordTypes";
import { isWorldProfileRecordType, readWorldProfile } from "@/domain/worldProfile";
import type { DbOrTx } from "@/server/db";
import {
  assembleCharacterWorldPlanningInspection,
  type CharacterWorldPlanningInspection,
  type PlanningBeatRef,
  type PlanningCharacterInput,
  type PlanningWorldRecordInput,
} from "@/weave/characterWorldPlanningInspection";
import { listCharacterProfiles } from "./characterDevelopmentService";
import { findProject, listSeriesBookProjects } from "./projectService";
import { listAvailableReferences } from "./seriesBibleService";
import { listSeriesWeaveBeats } from "./weaveService";

const WORLD_PLANNING_EXCLUDED = new Set(["character_dossier", "glossary_term"]);

export async function inspectCharacterWorldPlanning(
  db: DbOrTx,
  projectId: string,
): Promise<CharacterWorldPlanningInspection> {
  const [profiles, seriesBeats, available, plannedEvents, viewing, seriesBooks] = await Promise.all([
    listCharacterProfiles(db, projectId),
    listSeriesWeaveBeats(db, projectId),
    listAvailableReferences(db, projectId, { worldOnly: true }),
    db.storyEvent.findMany({
      where: { projectId, planned: true },
      orderBy: [{ title: "asc" }, { id: "asc" }],
      select: { id: true, title: true },
    }),
    findProject(db, projectId),
    listSeriesBookProjects(db, projectId),
  ]);

  const books: Array<{ projectId: string; title: string }> = [];
  const seenBooks = new Set<string>();
  const rememberBook = (id: string, title: string, bookName: string | null) => {
    if (seenBooks.has(id)) return;
    const stored = bookName?.trim() || title.trim();
    if (!stored) return;
    seenBooks.add(id);
    books.push({ projectId: id, title: stored });
  };
  if (viewing) rememberBook(viewing.id, viewing.title, viewing.bookName);
  for (const book of seriesBooks) rememberBook(book.id, book.title, book.bookName);

  const characters: PlanningCharacterInput[] = [];
  let omittedVariantCount = 0;
  for (const row of profiles) {
    if (row.profile.variant) {
      omittedVariantCount += 1;
      continue;
    }
    characters.push({
      id: row.id,
      title: row.title,
      homeProjectId: row.projectId,
      profile: row.profile,
    });
  }

  const beats: PlanningBeatRef[] = seriesBeats.map((beat) => ({
    id: beat.id,
    title: beat.title,
    gridId: beat.gridId,
    gridTitle: beat.gridTitle,
    projectId: beat.projectId,
    projectTitle: beat.projectTitle,
  }));

  const worldRecords: PlanningWorldRecordInput[] = available.flatMap((entry) => {
    const type = entry.record.type;
    if (!isRecordType(type) || WORLD_PLANNING_EXCLUDED.has(type)) return [];
    const read = isWorldProfileRecordType(type) ? readWorldProfile(entry.record.fields) : null;
    return [
      {
        id: entry.record.id,
        title: entry.record.title,
        type,
        typeLabel: RECORD_TYPE_LABELS[type],
        homeProjectId: entry.record.projectId,
        profile: read?.ok ? read.profile : null,
      },
    ];
  });

  return assembleCharacterWorldPlanningInspection({
    projectId,
    characters,
    omittedVariantCount,
    beats,
    worldRecords,
    plannedEvents,
    books,
  });
}
