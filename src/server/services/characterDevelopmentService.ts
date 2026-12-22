import { checkSize, describeSizeProblem } from "@/assistant/prompt";
import type { AssistantProvider, OutputSchema } from "@/assistant/provider";
import {
  CHARACTER_DEVELOPMENT_KEY,
  CharacterDevelopmentPreserveError,
  applyProfileSuggestions,
  characterContextText,
  characterProfileMarkdown,
  cuesForBeats,
  cuesForEvents,
  cuesForManuscript,
  developmentIsEmpty,
  extractInstructions,
  inheritedTraits,
  parseProfileSuggestions,
  parseReviewObservations,
  PROFILE_SUGGESTION_JSON_SCHEMA,
  readCharacterDevelopment,
  renderCharacterContextSlice,
  reviewInstructions,
  REVIEW_OBSERVATION_JSON_SCHEMA,
  reviewNotesFromObservations,
  seriesMatrix,
  unsupportedCharacterDevelopmentVersion,
  validateCharacterDevelopment,
  variantWouldCycle,
  withCharacterDevelopment,
  type CharacterDevelopment,
  type CharacterProfileSource,
  type DevelopmentCue,
  type NarrativePoint,
  type ProfileSuggestion,
  type ReviewObservation,
  type SeriesMatrixRow,
} from "@/domain/characterDevelopment";
import { uniqueParticipantIds } from "@/domain/characterParticipantCatalog";
import { errorIssue, type Issue } from "@/domain/issues";
import { sha256 } from "@/domain/json";
import type { JsonObject } from "@/domain/json";
import { newId } from "@/domain/ids";
import { toRecordView, type RecordView } from "@/domain/records";
import { isRecordType } from "@/domain/recordTypes";
import type { OrderEdge } from "@/world/storyOrder";
import type { Db, DbOrTx } from "../db";
import { AssistantError, type AssistantRuntime } from "./assistantService";
import { MutationRejectedError, NotFoundError } from "./errors";
import { listSeriesBookProjects } from "./projectService";
import { membershipReaderEnabled } from "./seriesReaderMode";
import { createRecord, getRecord, updateRecord } from "./recordService";
import {
  inheritanceExportLines,
  profileWithEffectiveInheritance,
  proposeFieldInheritanceFromLegacy,
  resolveCharacterInheritance,
  snapshotAcceptedInherited,
  usesFieldInheritance,
  type FoundationChain,
  type InheritanceResolution,
} from "@/domain/characterInheritance";
import type { VariantRelationshipKind } from "@/domain/characterDevelopment";
import { emptyCharacterDevelopment } from "@/domain/characterDevelopment";
import { getSeriesSharedRecord, listSeriesSharedRecords } from "./seriesBibleService";
import { loadFoundationChain, resolveProfileForConsumers } from "./characterInheritanceService";
import { LIVE_RECORD } from "./trashFilters";

const ACTOR_NOTE = "author";

export interface CharacterProfileRow extends CharacterProfileSource {
  record: RecordView;
  body: string;
  revision: number;
  homeLabel: string;
}

export async function listCharacterProfiles(db: DbOrTx, projectId: string): Promise<CharacterProfileRow[]> {
  const local = await db.record.findMany({
    where: { projectId, ...LIVE_RECORD, type: "character_dossier" },
    orderBy: [{ title: "asc" }, { id: "asc" }],
  });
  const shared = await listSeriesSharedRecords(db, projectId);
  const rows: CharacterProfileRow[] = [];
  for (const row of local) {
    if (!isRecordType(row.type)) continue;
    const record = toRecordView(row);
    rows.push({
      id: record.id,
      title: record.title,
      projectId: record.projectId,
      profile: readCharacterDevelopment(record.fields).profile,
      record,
      body: record.body,
      revision: record.currentRevision,
      homeLabel: "This book",
    });
  }
  for (const item of shared) {
    if (item.record.type !== "character_dossier") continue;
    rows.push({
      id: item.record.id,
      title: item.record.title,
      projectId: item.record.projectId,
      profile: readCharacterDevelopment(item.record.fields).profile,
      record: item.record,
      body: item.record.body,
      revision: item.record.currentRevision,
      homeLabel: item.home.bookName?.trim() || item.home.title,
    });
  }
  return rows;
}

export async function loadCharacterDevelopment(db: DbOrTx, projectId: string, recordId: string): Promise<{
  record: RecordView;
  profile: CharacterDevelopment;
  problems: Issue[];
  foundation: CharacterProfileRow | null;
  foundationAvailable: boolean;
  chain: FoundationChain;
  resolution: InheritanceResolution;
  effectiveProfile: CharacterDevelopment;
}> {
  const record = await getCharacterRecord(db, projectId, recordId);
  const read = readCharacterDevelopment(record.fields);
  const foundationId = read.profile.variant?.foundationRecordId ?? null;
  const foundation = foundationId ? await findProfile(db, projectId, foundationId) : null;
  const chain = await loadFoundationChain(db, projectId, read.profile);
  const resolution = resolveCharacterInheritance({
    recordId: record.id,
    title: record.title,
    profile: read.profile,
    chain,
    recordProtected: record.protected,
  });
  return {
    record,
    profile: read.profile,
    problems: read.problems.map((problem) => errorIssue("INVALID_CHANGE", problem.message, { path: problem.path })),
    foundation,
    foundationAvailable: !foundationId || chain.available,
    chain,
    resolution,
    effectiveProfile: profileWithEffectiveInheritance(read.profile, resolution, chain),
  };
}


async function getCharacterRecord(db: DbOrTx, projectId: string, recordId: string): Promise<RecordView> {
  try {
    const record = await getRecord(db, projectId, recordId);
    if (record.type !== "character_dossier") throw new NotFoundError("Character development belongs on a character dossier.");
    return record;
  } catch (error) {
    if (!(error instanceof NotFoundError)) throw error;
    const shared = await getSeriesSharedRecord(db, projectId, recordId);
    if (!shared || shared.record.type !== "character_dossier") throw new NotFoundError("Character dossier not found in this project.");
    return shared.record;
  }
}

async function findProfile(db: DbOrTx, projectId: string, recordId: string): Promise<CharacterProfileRow | null> {
  const profiles = await listCharacterProfiles(db, projectId);
  return profiles.find((profile) => profile.id === recordId) ?? null;
}

export async function saveCharacterDevelopment(
  db: Db,
  projectId: string,
  input: {
    recordId: string;
    expectedRevision: number;
    profile: CharacterDevelopment;
    unlockProtected?: boolean;
    /** Required to replace this book's already approved opening or closing state. */
    allowApprovedBookRewrite?: boolean;
    pendingInheritanceDecision?: "accept" | "preserve_override" | "cancel";
  },
): Promise<{ revision: number; profile: CharacterDevelopment }> {
  const record = await getRecord(db, projectId, input.recordId);
  if (record.type !== "character_dossier") {
    throw new MutationRejectedError([errorIssue("INVALID_CHANGE", "Character development belongs on a character dossier.")]);
  }
  if (unsupportedCharacterDevelopmentVersion(record.fields)) {
    throw new MutationRejectedError([
      errorIssue("INVALID_CHANGE", "This character development version is not supported. The stored profile was left unchanged.", {
        path: "version",
      }),
    ]);
  }
  const problems = validateCharacterDevelopment(input.profile);
  if (problems.length) {
    throw new MutationRejectedError(problems.map((problem) => errorIssue("INVALID_CHANGE", problem.message, { path: problem.path })));
  }
  if (input.profile.variant) {
    const profiles = await listCharacterProfiles(db, projectId);
    const links = profiles.flatMap((profile) =>
      profile.profile.variant ? [{ recordId: profile.id, foundationRecordId: profile.profile.variant.foundationRecordId }] : [],
    );
    const nextLinks = [
      ...links.filter((link) => link.recordId !== record.id),
      { recordId: record.id, foundationRecordId: input.profile.variant.foundationRecordId },
    ];
    if (variantWouldCycle(nextLinks, record.id, input.profile.variant.foundationRecordId)) {
      throw new MutationRejectedError([errorIssue("INVALID_CHANGE", "A variant cannot inherit from itself or from a variant that leads back to it.")]);
    }
    const foundation = profiles.find((profile) => profile.id === input.profile.variant?.foundationRecordId);
    const previousFoundationId = readCharacterDevelopment(record.fields).profile.variant?.foundationRecordId ?? null;
    const keepingUnavailable =
      !!previousFoundationId && previousFoundationId === input.profile.variant.foundationRecordId && !foundation;
    if ((!foundation && !keepingUnavailable) || input.profile.variant.foundationRecordId === record.id) {
      throw new MutationRejectedError([
        errorIssue("INVALID_REFERENCE", "The foundation dossier must be another character in this book or series."),
      ]);
    }
  }
  const previous = readCharacterDevelopment(record.fields).profile;
  let profile = {
    ...input.profile,
    arcs: input.profile.arcs.map((arc) => ({
      ...arc,
      participantRecordIds: uniqueParticipantIds(arc.participantRecordIds),
    })),
  };
  const chain = await loadFoundationChain(db, projectId, profile);
  const resolution = resolveCharacterInheritance({
    recordId: record.id,
    title: record.title,
    profile: {
      ...profile,
      variant: profile.variant
        ? { ...profile.variant, acceptedInherited: previous.variant?.acceptedInherited ?? profile.variant.acceptedInherited }
        : null,
    },
    chain,
    recordProtected: record.protected,
  });
  if (resolution.pendingProtected.length) {
    if (!input.pendingInheritanceDecision || input.pendingInheritanceDecision === "cancel") {
      throw new MutationRejectedError([
        errorIssue(
          "INVALID_CHANGE",
          "A protected inherited field changed. Accept the change, preserve a local override, or cancel.",
        ),
      ]);
    }
    if (input.pendingInheritanceDecision === "preserve_override" && profile.variant) {
      const variant = profile.variant;
      const fieldInheritance = { ...(variant.fieldInheritance ?? {}) };
      for (const field of resolution.pendingProtected) {
        fieldInheritance[field.path] = { state: "overridden" };
        profile = writeLocalDisplay(profile, field.path, field.previousAcceptedDisplay ?? field.effectiveDisplay);
      }
      profile = { ...profile, variant: { ...variant, fieldInheritance, inheritanceMode: "field" } };
    }
  }
  if (profile.variant && usesFieldInheritance(profile.variant) && chain.available) {
    const latest = resolveCharacterInheritance({
      recordId: record.id,
      title: record.title,
      profile,
      chain,
      recordProtected: record.protected,
    });
    profile = {
      ...profile,
      variant: {
        ...profile.variant,
        acceptedInherited: snapshotAcceptedInherited(latest),
        acceptedFoundationRevision: chain.hops[0]?.revision ?? null,
        inheritanceMode: "field",
      },
    };
  }
  const guarded = guardApprovedBookStates(previous, profile, input.allowApprovedBookRewrite === true);
  if (!guarded.ok) throw new MutationRejectedError([errorIssue("INVALID_CHANGE", guarded.message)]);
  let fields: JsonObject;
  try {
    fields = withCharacterDevelopment(record.fields, profile);
  } catch (error) {
    if (error instanceof CharacterDevelopmentPreserveError) {
      throw new MutationRejectedError([errorIssue("INVALID_CHANGE", error.message)]);
    }
    throw error;
  }
  const batch = await updateRecord(db, projectId, {
    recordId: record.id,
    expectedRevision: input.expectedRevision,
    fields,
    unlockProtected: input.unlockProtected,
  });
  const saved = batch.outcomes.find((item) => item.recordId === record.id);
  return { revision: saved?.newRevision ?? input.expectedRevision + 1, profile };
}

function guardApprovedBookStates(
  previous: CharacterDevelopment,
  next: CharacterDevelopment,
  allow: boolean,
): { ok: true } | { ok: false; message: string } {
  if (allow) return { ok: true };
  for (const book of previous.bookStates) {
    const replacement = next.bookStates.find((item) => item.projectId === book.projectId);
    if (!replacement) {
      if (book.openingApproval === "approved" || book.closingApproval === "approved") {
        return { ok: false, message: "Removing an approved book state needs confirmation." };
      }
      continue;
    }
    if (book.openingApproval === "approved" && JSON.stringify(book.opening) !== JSON.stringify(replacement.opening)) {
      return { ok: false, message: "Approved opening state in another save stays until you confirm the rewrite." };
    }
    if (book.closingApproval === "approved" && JSON.stringify(book.closing) !== JSON.stringify(replacement.closing)) {
      return { ok: false, message: "Approved closing state stays until you confirm the rewrite." };
    }
  }
  return { ok: true };
}

export async function loadSeriesDevelopment(db: DbOrTx, projectId: string): Promise<{
  books: Array<{ id: string; label: string }>;
  rows: SeriesMatrixRow[];
  characters: CharacterProfileRow[];
  standalone: boolean;
}> {
  const project = await db.project.findFirst({ where: { id: projectId }, select: { id: true, title: true, bookName: true, seriesName: true } });
  if (!project) throw new NotFoundError("Project not found");
  const siblings = await listSeriesBookProjects(db, projectId);
  const books = siblings.length
    ? siblings.map((book) => ({ id: book.id, label: book.bookName?.trim() || book.title }))
    : [{ id: project.id, label: project.bookName?.trim() || project.title }];
  const characters = await listCharacterProfiles(db, projectId);
  return {
    books,
    rows: seriesMatrix(characters, books.map((book) => book.id)),
    characters,
    standalone: membershipReaderEnabled() ? siblings.length === 0 : !project.seriesName,
  };
}

export interface DevelopmentEvidenceCatalog {
  books: Array<{ id: string; label: string }>;
  events: Array<{ id: string; label: string; projectId: string }>;
  chapters: Array<{ id: string; label: string; projectId: string; revision: number; bodyHash: string }>;
  scenes: Array<{ id: string; label: string; projectId: string; revision: number; bodyHash: string }>;
  beats: Array<{ id: string; label: string; projectId: string }>;
  eventOrders: Array<{ earlierEventId: string; laterEventId: string }>;
  sceneEventLinks: Array<{ eventId: string; manuscriptRecordId: string; projectId: string }>;
}

/**
 * Manuscript, timeline, and plot evidence across this book and its series siblings.
 * Labels are prefixed with the book name when more than one book is in scope.
 */
export async function loadDevelopmentEvidenceCatalog(db: DbOrTx, projectId: string): Promise<DevelopmentEvidenceCatalog> {
  const overview = await loadSeriesDevelopment(db, projectId);
  const bookIds = overview.books.map((book) => book.id);
  const bookLabel = new Map(overview.books.map((book) => [book.id, book.label]));
  const multi = bookIds.length > 1;
  const prefix = (homeProjectId: string, title: string) =>
    multi ? `${bookLabel.get(homeProjectId) ?? homeProjectId}: ${title}` : title;

  const [events, manuscript, beats, orders, sceneLinks] = await Promise.all([
    db.storyEvent.findMany({
      where: { projectId: { in: bookIds } },
      select: { id: true, title: true, projectId: true },
      orderBy: [{ projectId: "asc" }, { title: "asc" }],
    }),
    db.record.findMany({
      where: {
        projectId: { in: bookIds },
        trashedAt: null,
        type: { in: ["manuscript_chapter", "manuscript_scene"] },
      },
      select: { id: true, title: true, type: true, projectId: true, currentRevision: true, body: true },
      orderBy: [{ projectId: "asc" }, { title: "asc" }],
    }),
    db.weaveBeat.findMany({
      where: { projectId: { in: bookIds } },
      select: { id: true, title: true, projectId: true },
      orderBy: [{ projectId: "asc" }, { title: "asc" }],
      take: 500,
    }),
    db.storyEventOrder.findMany({
      where: { projectId: { in: bookIds } },
      select: { earlierEventId: true, laterEventId: true },
    }),
    db.storyEventScene.findMany({
      where: { projectId: { in: bookIds } },
      select: { eventId: true, manuscriptRecordId: true, projectId: true },
    }),
  ]);

  return {
    books: overview.books,
    events: events.map((event) => ({
      id: event.id,
      label: prefix(event.projectId, event.title),
      projectId: event.projectId,
    })),
    chapters: manuscript
      .filter((row) => row.type === "manuscript_chapter")
      .map((row) => ({
        id: row.id,
        label: prefix(row.projectId, row.title),
        projectId: row.projectId,
        revision: row.currentRevision,
        bodyHash: sha256(row.body),
      })),
    scenes: manuscript
      .filter((row) => row.type === "manuscript_scene")
      .map((row) => ({
        id: row.id,
        label: prefix(row.projectId, row.title),
        projectId: row.projectId,
        revision: row.currentRevision,
        bodyHash: sha256(row.body),
      })),
    beats: beats.map((beat) => ({
      id: beat.id,
      label: prefix(beat.projectId, beat.title),
      projectId: beat.projectId,
    })),
    eventOrders: orders.map((order) => ({
      earlierEventId: order.earlierEventId,
      laterEventId: order.laterEventId,
    })),
    sceneEventLinks: sceneLinks.map((link) => ({
      eventId: link.eventId,
      manuscriptRecordId: link.manuscriptRecordId,
      projectId: link.projectId,
    })),
  };
}

export async function developmentCuesForBeats(db: DbOrTx, projectId: string, beatIds: readonly string[]): Promise<DevelopmentCue[]> {
  const characters = await listCharacterProfiles(db, projectId);
  return cuesForBeats(characters, new Set(beatIds), projectId);
}

export async function developmentCuesForEvents(db: DbOrTx, projectId: string, eventIds: readonly string[]): Promise<DevelopmentCue[]> {
  const characters = await listCharacterProfiles(db, projectId);
  return cuesForEvents(characters, new Set(eventIds), projectId);
}

export async function developmentCuesForManuscript(db: DbOrTx, projectId: string, manuscriptRecordId: string): Promise<DevelopmentCue[]> {
  const { loadFocusManuscript, narrativePointForManuscript } = await import("./characterWritingContextService");
  const focus = await loadFocusManuscript(db, projectId, manuscriptRecordId);
  const characters = await listCharacterProfiles(db, projectId);
  if (!focus) {
    const orders = await db.storyEventOrder.findMany({
      where: { projectId },
      select: { earlierEventId: true, laterEventId: true },
    });
    const edges: OrderEdge[] = orders.map((order) => ({ earlierId: order.earlierEventId, laterId: order.laterEventId }));
    const point: NarrativePoint = { bookProjectId: projectId, storyEventId: null, sequence: null };
    return cuesForManuscript(characters, manuscriptRecordId, point, edges, projectId);
  }
  const { point, edges } = await narrativePointForManuscript(db, projectId, focus);
  return cuesForManuscript(characters, manuscriptRecordId, point, edges, projectId);
}

export function visibleTraits(
  profile: CharacterDevelopment,
  foundation: CharacterDevelopment | null,
): Array<{ key: string; source: "inherited" | "override"; value: string }> {
  if (profile.variant && usesFieldInheritance(profile.variant)) {
    const chain: FoundationChain = foundation
      ? {
          available: true,
          unavailableReason: null,
          hops: [{ recordId: profile.variant.foundationRecordId, title: "Foundation", profile: foundation, revision: 0 }],
        }
      : { available: false, unavailableReason: "missing", hops: [] };
    return resolveCharacterInheritance({
      recordId: "local",
      title: "local",
      profile,
      chain,
      recordProtected: false,
    })
      .fields.filter((field) => field.state === "inherited" || field.state === "overridden" || field.state === "extended")
      .map((field) => ({
        key: field.path,
        source: field.state === "inherited" ? ("inherited" as const) : ("override" as const),
        value: field.effectiveDisplay,
      }));
  }
  return inheritedTraits(profile, foundation);
}

/** Machine recovery export. Preserves the authoritative stored overlay. */
export function profileExport(record: { title: string; fields: JsonObject }): JsonObject | null {
  const read = readCharacterDevelopment(record.fields);
  if (developmentIsEmpty(read.profile)) return null;
  const stored = record.fields[CHARACTER_DEVELOPMENT_KEY];
  return {
    kind: "machine-recovery",
    title: record.title,
    [CHARACTER_DEVELOPMENT_KEY]: (stored && typeof stored === "object" ? stored : read.profile) as JsonObject,
  };
}

/**
 * Human-context projection of an already resolved profile.
 * Effective field values stay. Recovery-only acceptedInherited snapshots and
 * acceptedFoundationRevision are omitted so they cannot be read as current values.
 */
export function humanContextProfileProjection(profile: CharacterDevelopment): CharacterDevelopment {
  const next = JSON.parse(JSON.stringify(profile)) as CharacterDevelopment;
  if (next.variant) {
    const variant = { ...next.variant };
    delete variant.acceptedInherited;
    delete variant.acceptedFoundationRevision;
    next.variant = variant;
  }
  return next;
}

/** Human-context export. Markdown and JSON use the same effective inherited values. */
export async function profileExportResolved(
  db: DbOrTx,
  projectId: string,
  record: { id: string; title: string; fields: JsonObject; protected?: boolean },
): Promise<JsonObject | null> {
  const read = readCharacterDevelopment(record.fields);
  if (developmentIsEmpty(read.profile)) return null;
  const resolved = await resolveProfileForConsumers(db, projectId, record.id, read.profile, record.title, record.protected === true);
  const lines = inheritanceExportLines(resolved.resolution);
  const humanProfile = humanContextProfileProjection(resolved.profile);
  return {
    kind: "human-context",
    title: record.title,
    effectiveCharacterDevelopment: humanProfile as unknown as JsonObject,
    inheritance: lines,
    markdown: characterProfileMarkdown(record.title, humanProfile, "full", lines),
    redactedMarkdown: characterProfileMarkdown(record.title, humanProfile, "redacted", lines),
  };
}

function writeLocalDisplay(profile: CharacterDevelopment, path: string, display: string): CharacterDevelopment {
  const next = JSON.parse(JSON.stringify(profile)) as CharacterDevelopment;
  if (path === "importance") next.importance = (display || null) as CharacterDevelopment["importance"];
  else if (path === "narrativeRole") next.narrativeRole = (display || null) as CharacterDevelopment["narrativeRole"];
  else if (path === "psychology.enneagram") next.psychology.enneagram = (display || null) as CharacterDevelopment["psychology"]["enneagram"];
  else if (path === "psychology.wing") next.psychology.wing = display ? (Number(display) as CharacterDevelopment["psychology"]["wing"]) : null;
  else {
    const [root, key] = path.split(".");
    if (root === "foundation" && key) next.foundation = { ...next.foundation, [key]: display };
    if (root === "voice" && key) next.voice = { ...next.voice, [key]: display };
    if (root === "behavior" && key) next.behavior = { ...next.behavior, [key]: display };
    if (root === "psychology" && key) (next.psychology as unknown as Record<string, unknown>)[key] = display;
  }
  return next;
}

export async function createCharacterVariant(
  db: Db,
  projectId: string,
  input: {
    title: string;
    foundationRecordId?: string | null;
    relationshipKind: VariantRelationshipKind;
    relationshipLabel?: string;
    fieldInheritance?: NonNullable<CharacterDevelopment["variant"]>["fieldInheritance"];
  },
): Promise<{ recordId: string; revision: number }> {
  const title = input.title.trim();
  if (!title) {
    throw new MutationRejectedError([errorIssue("INVALID_CHANGE", "A variant needs a name.")]);
  }
  const profiles = await listCharacterProfiles(db, projectId);
  const foundationId = input.foundationRecordId?.trim() || null;
  if (foundationId) {
    const foundation = profiles.find((profile) => profile.id === foundationId);
    if (!foundation) {
      throw new MutationRejectedError([
        errorIssue("INVALID_REFERENCE", "The foundation dossier must be another character in this book or series."),
      ]);
    }
  }
  const profile = emptyCharacterDevelopment();
  if (foundationId) {
    profile.variant = {
      foundationRecordId: foundationId,
      inheritedKeys: [],
      relationshipKind: input.relationshipKind,
      relationshipLabel: input.relationshipLabel?.trim() ?? "",
      fieldInheritance: input.fieldInheritance ?? {},
      inheritanceMode: "field",
    };
    const cycleLinks = [
      ...profiles.flatMap((row) =>
        row.profile.variant ? [{ recordId: row.id, foundationRecordId: row.profile.variant.foundationRecordId }] : [],
      ),
      { recordId: "pending-variant", foundationRecordId: foundationId },
    ];
    if (variantWouldCycle(cycleLinks, "pending-variant", foundationId)) {
      throw new MutationRejectedError([errorIssue("INVALID_CHANGE", "A variant cannot inherit from itself or from a variant that leads back to it.")]);
    }
    const chain = await loadFoundationChain(db, projectId, profile);
    const resolution = resolveCharacterInheritance({
      recordId: "pending-variant",
      title,
      profile,
      chain,
      recordProtected: false,
    });
    profile.variant = {
      ...profile.variant,
      acceptedInherited: snapshotAcceptedInherited(resolution),
      acceptedFoundationRevision: chain.hops[0]?.revision ?? null,
    };
  }
  const fields = withCharacterDevelopment({}, profile);
  const created = await createRecord(db, projectId, {
    type: "character_dossier",
    title,
    body: "",
    fields,
    authorityStatus: "draft",
  });
  const recordId = created.outcomes[0]?.recordId;
  if (!recordId) {
    throw new MutationRejectedError([errorIssue("INVALID_CHANGE", "The variant could not be created.")]);
  }
  return { recordId, revision: created.outcomes[0]?.newRevision ?? 1 };
}

export function previewLegacyInheritanceTransition(
  profile: CharacterDevelopment,
  foundation: CharacterDevelopment | null,
) {
  return proposeFieldInheritanceFromLegacy(profile, foundation);
}

export function characterReferenceContextText(input: {
  title: string;
  body: string;
  fields: JsonObject;
  slice?: "dialogue" | "continuity" | "spoiler";
}): string {
  const read = readCharacterDevelopment(input.fields);
  if (developmentIsEmpty(read.profile)) {
    return `# ${input.title}\n\nUnstructured dossier prose is omitted from this drafting or reader-safe context.`;
  }
  const slice = input.slice ?? "continuity";
  return renderCharacterContextSlice({
    title: input.title,
    body: input.body,
    profile: read.profile,
    slice,
    narrativeFilter: { mode: slice === "spoiler" ? "planning" : slice === "dialogue" ? "drafting" : "editorial" },
  });
}

function suggestionId(): string {
  return newId("rec").replace(/^rec_/, "cdev_");
}

export async function proposeCharacterProfile(
  provider: AssistantProvider,
  runtime: AssistantRuntime & { model: string },
  input: { title: string; body: string; profile: CharacterDevelopment },
  signal: AbortSignal,
): Promise<ProfileSuggestion[]> {
  const text = characterContextText({ title: input.title, body: input.body, profile: input.profile, passages: [] });
  assertContextSize(runtime, extractInstructions().length + text.length);
  const result = await provider.structured(
    {
      model: runtime.model,
      instructions: extractInstructions(),
      input: [{ role: "user", content: text }],
      maxOutputTokens: Math.min(runtime.limits.maxOutputTokens, 2000),
      timeoutMs: runtime.limits.requestTimeoutSeconds * 1000,
    },
    { name: "character_profile_suggestions", schema: PROFILE_SUGGESTION_JSON_SCHEMA as unknown as OutputSchema["schema"] },
    signal,
  );
  if (result.status !== "complete") {
    throw new AssistantError("INVALID_REQUEST", "The model did not return a usable profile suggestion. Nothing was saved.");
  }
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(result.text);
  } catch {
    throw new AssistantError("INVALID_REQUEST", "The model did not return a usable profile suggestion. Nothing was saved.");
  }
  const parsed = parseProfileSuggestions(parsedJson);
  if (!parsed.ok) throw new AssistantError("INVALID_REQUEST", parsed.message);
  return parsed.suggestions;
}

export async function reviewCharacterConsistency(
  provider: AssistantProvider,
  runtime: AssistantRuntime & { model: string },
  input: {
    title: string;
    body: string;
    profile: CharacterDevelopment;
    passages: readonly { label: string; excerpt: string }[];
  },
  signal: AbortSignal,
): Promise<ReviewObservation[]> {
  const text = characterContextText(input);
  assertContextSize(runtime, reviewInstructions().length + text.length);
  const result = await provider.structured(
    {
      model: runtime.model,
      instructions: reviewInstructions(),
      input: [{ role: "user", content: text }],
      maxOutputTokens: Math.min(runtime.limits.maxOutputTokens, 2000),
      timeoutMs: runtime.limits.requestTimeoutSeconds * 1000,
    },
    { name: "character_consistency_review", schema: REVIEW_OBSERVATION_JSON_SCHEMA as unknown as OutputSchema["schema"] },
    signal,
  );
  if (result.status !== "complete") {
    throw new AssistantError("INVALID_REQUEST", "The model did not return a usable review. Nothing was saved.");
  }
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(result.text);
  } catch {
    throw new AssistantError("INVALID_REQUEST", "The model did not return a usable review. Nothing was saved.");
  }
  const parsed = parseReviewObservations(parsedJson);
  if (!parsed.ok) throw new AssistantError("INVALID_REQUEST", parsed.message);
  return parsed.observations;
}

export function acceptProfileSuggestions(profile: CharacterDevelopment, accepted: readonly ProfileSuggestion[]): CharacterDevelopment {
  return applyProfileSuggestions(profile, accepted, () => suggestionId());
}

export function acceptReviewNotes(profile: CharacterDevelopment, observations: readonly ReviewObservation[]): CharacterDevelopment {
  return {
    ...profile,
    reviewNotes: [...profile.reviewNotes, ...reviewNotesFromObservations(observations, () => suggestionId())],
  };
}

function assertContextSize(runtime: AssistantRuntime, chars: number) {
  const size = checkSize(
    { totalChars: chars, items: [{ label: "This character", chars }] },
    runtime.limits.maxInputChars,
  );
  if (size) throw new AssistantError("TOO_LARGE", describeSizeProblem(size), size);
}

export const characterDevelopmentActor = ACTOR_NOTE;

export function passageHash(excerpt: string): string {
  return sha256(excerpt);
}
