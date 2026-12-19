/**
 * Starting workflows chosen at project create time.
 * Keys are request-time only (not a schema column or permanent project type).
 */

export const PROJECT_START_IDS = ["world", "plan", "manuscript"] as const;

export type ProjectStartId = (typeof PROJECT_START_IDS)[number];

export function isProjectStartId(value: string): value is ProjectStartId {
  return (PROJECT_START_IDS as readonly string[]).includes(value);
}

/** Default when the form omits a start. Preserves the existing manuscript create path. */
export const DEFAULT_PROJECT_START: ProjectStartId = "manuscript";

export function resolveProjectStart(rawStart: string | null | undefined): ProjectStartId {
  return rawStart && isProjectStartId(rawStart) ? rawStart : DEFAULT_PROJECT_START;
}

export function landingPathForStart(projectId: string, start: ProjectStartId): string {
  const encoded = encodeURIComponent(projectId);
  if (start === "world") return `/projects/${encoded}/world`;
  if (start === "plan") return `/projects/${encoded}/plan`;
  return `/projects/${encoded}/write`;
}
