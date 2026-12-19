import { sha256, stableStringify } from "@/domain/json";

/**
 * Read-only proposal from legacy Project.seriesName values.
 * Exact stored names stay separate. Case and whitespace conflicts are flagged
 * and are not merged. Blank names stay standalone. Trashed projects are not
 * proposed as members. seriesPosition is never inferred.
 */

export const SERIES_MAPPING_PREVIEW_KIND = "legacy-series-mapping-preview" as const;

export interface LegacyMappingProjectInput {
  id: string;
  workspaceId: string;
  title: string;
  seriesName: string | null;
  bookName: string | null;
  assignmentRevision: number;
  /** ISO timestamp, or null when the project is not in the Trash. */
  trashedAt: string | null;
}

export interface MappingMemberView {
  projectId: string;
  title: string;
  seriesName: string | null;
  bookName: string | null;
  assignmentRevision: number;
  trashedAt: string | null;
  /** Always null. Book designation, title, and id are not a series position. */
  seriesPosition: null;
  proposed: boolean;
}

export interface MappingGroupView {
  /** Exact stored seriesName. Leading, trailing, and internal spaces are kept. */
  seriesName: string;
  proposedMembers: MappingMemberView[];
  inactiveMembers: MappingMemberView[];
}

export type MappingAmbiguityKind = "case" | "whitespace" | "case-and-whitespace";

export interface MappingAmbiguityView {
  id: string;
  kind: MappingAmbiguityKind;
  seriesNames: string[];
  projectIds: string[];
}

export interface PreservedMappingProject {
  projectId: string;
  title: string;
  seriesName: string | null;
  bookName: string | null;
  assignmentRevision: number;
  trashedAt: string | null;
}

export interface LegacySeriesMappingPreview {
  kind: typeof SERIES_MAPPING_PREVIEW_KIND;
  workspaceId: string;
  /** This preview never applies. A later package must not treat this as a write. */
  applied: false;
  proposedGroups: MappingGroupView[];
  inactiveGroups: MappingGroupView[];
  standalone: MappingMemberView[];
  inactiveStandalone: MappingMemberView[];
  ambiguities: MappingAmbiguityView[];
  preservedProjects: PreservedMappingProject[];
  previewToken: string;
}

export function seriesMappingPath(workspaceId: string): string {
  return `/workspaces/${encodeURIComponent(workspaceId)}/series-mapping`;
}

/** Same instant formatting the preview token uses for trash timestamps. */
export function mappingTimestamp(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString();
  if (typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  if (typeof value === "string" && value.trim()) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toISOString();
  }
  return null;
}

export function isBlankSeriesName(value: string | null | undefined): boolean {
  return value == null || value.trim().length === 0;
}

export function buildLegacySeriesMappingPreview(input: {
  workspaceId: string;
  projects: readonly LegacyMappingProjectInput[];
}): LegacySeriesMappingPreview {
  const workspaceId = input.workspaceId;
  if (!workspaceId) throw new Error("Workspace id is required");

  const seen = new Set<string>();
  for (const project of input.projects) {
    if (!project.id) throw new Error("Project id is required");
    if (project.workspaceId !== workspaceId) {
      throw new Error("Series mapping preview cannot mix workspaces");
    }
    if (!Number.isInteger(project.assignmentRevision)) {
      throw new Error("Project assignmentRevision is not an integer");
    }
    if (seen.has(project.id)) throw new Error("Duplicate project id in series mapping preview");
    seen.add(project.id);
  }

  const preservedProjects = input.projects
    .map(preserveProject)
    .sort((a, b) => compareText(a.projectId, b.projectId));

  const standalone: MappingMemberView[] = [];
  const inactiveStandalone: MappingMemberView[] = [];
  const byName = new Map<string, LegacyMappingProjectInput[]>();

  for (const project of input.projects) {
    if (isBlankSeriesName(project.seriesName)) {
      const member = toMember(project, false);
      if (project.trashedAt) inactiveStandalone.push(member);
      else standalone.push(member);
      continue;
    }
    const name = project.seriesName as string;
    const group = byName.get(name);
    if (group) group.push(project);
    else byName.set(name, [project]);
  }

  const proposedGroups: MappingGroupView[] = [];
  const inactiveGroups: MappingGroupView[] = [];
  for (const [seriesName, rows] of byName) {
    const proposedMembers = rows.filter((row) => !row.trashedAt).map((row) => toMember(row, true)).sort(compareMembers);
    const inactiveMembers = rows.filter((row) => row.trashedAt).map((row) => toMember(row, false)).sort(compareMembers);
    const group = { seriesName, proposedMembers, inactiveMembers };
    if (proposedMembers.length > 0) proposedGroups.push(group);
    else inactiveGroups.push(group);
  }
  proposedGroups.sort((a, b) => compareText(a.seriesName, b.seriesName));
  inactiveGroups.sort((a, b) => compareText(a.seriesName, b.seriesName));
  standalone.sort(compareMembers);
  inactiveStandalone.sort(compareMembers);

  const ambiguities = flagAmbiguities(byName);

  return {
    kind: SERIES_MAPPING_PREVIEW_KIND,
    workspaceId,
    applied: false,
    proposedGroups,
    inactiveGroups,
    standalone,
    inactiveStandalone,
    ambiguities,
    preservedProjects,
    previewToken: sha256(
      stableStringify({
        kind: SERIES_MAPPING_PREVIEW_KIND,
        workspaceId,
        projects: preservedProjects,
      }),
    ),
  };
}

/**
 * Presentation overlay for confirmed membership.
 * The leftover-label preview and its token stay the confirmation authority.
 * Live members are not proposed or standalone merely because a leftover label
 * is blank or already confirmed.
 */
export function presentSeriesMappingPreview(
  preview: LegacySeriesMappingPreview,
  confirmed: readonly { memberships: readonly { projectId: string }[] }[],
): LegacySeriesMappingPreview {
  const members = new Set(confirmed.flatMap((series) => series.memberships.map((row) => row.projectId)));
  if (members.size === 0) return preview;

  const proposedGroups = preview.proposedGroups
    .map((group) => ({
      ...group,
      proposedMembers: group.proposedMembers.filter((member) => !members.has(member.projectId)),
    }))
    .filter((group) => group.proposedMembers.length > 0);

  const remainingNames = new Map(
    proposedGroups.map((group) => [
      group.seriesName,
      group.proposedMembers.map((member) => ({
        id: member.projectId,
        workspaceId: preview.workspaceId,
        title: member.title,
        seriesName: member.seriesName,
        bookName: member.bookName,
        assignmentRevision: member.assignmentRevision,
        trashedAt: member.trashedAt,
      })),
    ]),
  );

  return {
    ...preview,
    proposedGroups,
    standalone: preview.standalone.filter((member) => !members.has(member.projectId)),
    inactiveStandalone: preview.inactiveStandalone.filter((member) => !members.has(member.projectId)),
    ambiguities: flagAmbiguities(remainingNames),
  };
}

function preserveProject(project: LegacyMappingProjectInput): PreservedMappingProject {
  return {
    projectId: project.id,
    title: project.title,
    seriesName: project.seriesName,
    bookName: project.bookName,
    assignmentRevision: project.assignmentRevision,
    trashedAt: project.trashedAt,
  };
}

function toMember(project: LegacyMappingProjectInput, proposed: boolean): MappingMemberView {
  return {
    projectId: project.id,
    title: project.title,
    seriesName: project.seriesName,
    bookName: project.bookName,
    assignmentRevision: project.assignmentRevision,
    trashedAt: project.trashedAt,
    seriesPosition: null,
    proposed,
  };
}

function flagAmbiguities(byName: Map<string, LegacyMappingProjectInput[]>): MappingAmbiguityView[] {
  const names = [...byName.keys()].sort(compareText);
  const parent = new Map(names.map((name) => [name, name]));
  const find = (name: string): string => {
    const current = parent.get(name);
    if (current == null || current === name) return name;
    const root = find(current);
    parent.set(name, root);
    return root;
  };
  const union = (left: string, right: string) => {
    const leftRoot = find(left);
    const rightRoot = find(right);
    if (leftRoot === rightRoot) return;
    if (leftRoot < rightRoot) parent.set(rightRoot, leftRoot);
    else parent.set(leftRoot, rightRoot);
  };

  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      if (lettersOf(names[i]).toLowerCase() === lettersOf(names[j]).toLowerCase()) union(names[i], names[j]);
    }
  }

  const clusters = new Map<string, string[]>();
  for (const name of names) {
    const root = find(name);
    const cluster = clusters.get(root);
    if (cluster) cluster.push(name);
    else clusters.set(root, [name]);
  }

  const ambiguities: MappingAmbiguityView[] = [];
  for (const seriesNames of clusters.values()) {
    if (seriesNames.length < 2) continue;
    seriesNames.sort(compareText);
    const projectIds = seriesNames
      .flatMap((name) => byName.get(name) ?? [])
      .map((project) => project.id)
      .sort(compareText);
    ambiguities.push({
      id: seriesNames.join("\u0000"),
      kind: ambiguityKind(seriesNames),
      seriesNames,
      projectIds,
    });
  }
  ambiguities.sort((a, b) => compareText(a.seriesNames.join("\u0000"), b.seriesNames.join("\u0000")));
  return ambiguities;
}

function ambiguityKind(names: string[]): MappingAmbiguityKind {
  let caseDiff = false;
  let spaceDiff = false;
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      const leftLetters = lettersOf(names[i]);
      const rightLetters = lettersOf(names[j]);
      if (leftLetters.toLowerCase() === rightLetters.toLowerCase() && leftLetters !== rightLetters) caseDiff = true;
      if (spaceSignature(names[i]) !== spaceSignature(names[j])) spaceDiff = true;
    }
  }
  if (caseDiff && spaceDiff) return "case-and-whitespace";
  if (spaceDiff) return "whitespace";
  return "case";
}

function lettersOf(value: string): string {
  return value.replace(/\s+/g, "");
}

function spaceSignature(value: string): string {
  return value.replace(/\S+/g, "W");
}

function compareMembers(a: MappingMemberView, b: MappingMemberView): number {
  const book = compareNullable(a.bookName, b.bookName);
  if (book !== 0) return book;
  const title = compareText(a.title, b.title);
  if (title !== 0) return title;
  return compareText(a.projectId, b.projectId);
}

function compareNullable(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  return compareText(a, b);
}

function compareText(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}
