/**
 * Safe return paths from a record back to the map, board, timeline event,
 * Story Health finding, or character-analysis finding that opened it.
 * Only same-project surfaces are accepted.
 */

export type CanvasSurface = "maps" | "boards" | "events" | "continuity" | "development";

export interface ParsedCanvasReturn {
  href: string;
  surface: CanvasSurface;
  surfaceId: string;
  itemId: string | null;
  draft: string | null;
}

export type ContinuityReturnFilters = {
  finding?: string | null;
  category?: string | null;
  severity?: string | null;
  suppressed?: boolean | null;
};

export type DevelopmentReturnFilters = {
  finding?: string | null;
  character?: string | null;
  importance?: string | null;
  unresolved?: boolean | null;
};

const ID = /^[\w-]+$/;
const FILTER_TOKEN = /^[\w-]+$/;

/** Finding keys may include colons (fact:…, draft_in_canon:…). Reject path/query injection only. */
function isSafeFindingKey(value: string): boolean {
  return value.length > 0 && value.length <= 500 && !/[/?#\\]/.test(value);
}

function setIf(
  query: URLSearchParams,
  key: string,
  value: string | null | undefined,
  allow: (v: string) => boolean = (v) => FILTER_TOKEN.test(v),
) {
  if (value && allow(value)) query.set(key, value);
}

export function canvasReturnPath(
  projectId: string,
  surface: "maps" | "boards",
  surfaceId: string,
  itemId: string | null,
): string;
export function canvasReturnPath(
  projectId: string,
  surface: "events",
  surfaceId: string,
  itemId?: null,
  draft?: string | null,
): string;
export function canvasReturnPath(
  projectId: string,
  surface: "continuity",
  surfaceId: string,
  itemId?: null,
  draft?: null,
  filters?: ContinuityReturnFilters | null,
): string;
export function canvasReturnPath(
  projectId: string,
  surface: "development",
  surfaceId?: string | null,
  itemId?: null,
  draft?: null,
  filters?: DevelopmentReturnFilters | null,
): string;
export function canvasReturnPath(
  projectId: string,
  surface: CanvasSurface,
  surfaceId: string | null = null,
  itemId: string | null = null,
  draft: string | null = null,
  filters: ContinuityReturnFilters | DevelopmentReturnFilters | null = null,
): string {
  if (surface === "events") {
    const base = `/projects/${encodeURIComponent(projectId)}/world/events`;
    const query = new URLSearchParams();
    if (surfaceId) query.set("event", surfaceId);
    if (draft && draft !== "all") query.set("draft", draft);
    const text = query.toString();
    return text ? `${base}?${text}` : base;
  }
  if (surface === "continuity") {
    const base = `/projects/${encodeURIComponent(projectId)}/continuity`;
    const query = new URLSearchParams();
    const f = (filters ?? {}) as ContinuityReturnFilters;
    const finding = f.finding ?? surfaceId;
    setIf(query, "finding", finding, isSafeFindingKey);
    setIf(query, "category", f.category);
    setIf(query, "severity", f.severity);
    if (f.suppressed) query.set("suppressed", "1");
    const text = query.toString();
    return text ? `${base}?${text}` : base;
  }
  if (surface === "development") {
    const base = `/projects/${encodeURIComponent(projectId)}/world/development`;
    const query = new URLSearchParams();
    const f = (filters ?? {}) as DevelopmentReturnFilters;
    const finding = f.finding ?? surfaceId;
    setIf(query, "finding", finding, isSafeFindingKey);
    setIf(query, "character", f.character);
    setIf(query, "importance", f.importance);
    if (f.unresolved) query.set("unresolved", "1");
    const text = query.toString();
    return text ? `${base}?${text}` : base;
  }
  const base = `/projects/${encodeURIComponent(projectId)}/world/${surface}/${encodeURIComponent(surfaceId ?? "")}`;
  if (!itemId) return base;
  const key = surface === "maps" ? "pin" : "card";
  return `${base}?${key}=${encodeURIComponent(itemId)}`;
}

/** Attach a validated return path to a record URL. Edit opens the existing editor. */
export function withCanvasReturn(recordPath: string, returnPath: string, edit = false): string {
  const url = new URL(recordPath, "http://local");
  if (edit) url.searchParams.set("edit", "1");
  url.searchParams.set("canvas", returnPath);
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Keep a validated canvas return on another link to the same record. */
export function keepCanvas(href: string, returnPath: string | null | undefined): string {
  if (!returnPath) return href;
  const hashAt = href.indexOf("#");
  const hash = hashAt >= 0 ? href.slice(hashAt) : "";
  const path = hashAt >= 0 ? href.slice(0, hashAt) : href;
  const joiner = path.includes("?") ? "&" : "?";
  return `${path}${joiner}canvas=${encodeURIComponent(returnPath)}${hash}`;
}

export function parseCanvasReturn(projectId: string, raw: string | undefined | null): ParsedCanvasReturn | null {
  if (!raw || !projectId) return null;
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  if (!decoded.startsWith("/") || decoded.startsWith("//") || decoded.includes("\\") || decoded.includes("@")) return null;
  let url: URL;
  try {
    url = new URL(decoded, "http://local");
  } catch {
    return null;
  }
  if (url.origin !== "http://local" || url.username || url.password || url.hash) return null;
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0] !== "projects" || parts[1] !== projectId) return null;

  if (parts.length === 3 && parts[2] === "continuity") {
    for (const key of url.searchParams.keys()) {
      if (key !== "finding" && key !== "category" && key !== "severity" && key !== "suppressed") return null;
    }
    const finding = url.searchParams.get("finding");
    const category = url.searchParams.get("category");
    const severity = url.searchParams.get("severity");
    const suppressed = url.searchParams.get("suppressed");
    if (finding && !isSafeFindingKey(finding)) return null;
    if (category && !FILTER_TOKEN.test(category)) return null;
    if (severity && !FILTER_TOKEN.test(severity)) return null;
    if (suppressed && suppressed !== "1") return null;
    return {
      href: canvasReturnPath(projectId, "continuity", finding ?? "", null, null, {
        finding,
        category,
        severity,
        suppressed: suppressed === "1",
      }),
      surface: "continuity",
      surfaceId: finding ?? "",
      itemId: null,
      draft: null,
    };
  }

  if (parts[2] !== "world") return null;

  if (parts.length === 4 && parts[3] === "events") {
    for (const key of url.searchParams.keys()) {
      if (key !== "event" && key !== "draft") return null;
    }
    const eventId = url.searchParams.get("event");
    const draft = url.searchParams.get("draft");
    if (eventId && !ID.test(eventId)) return null;
    if (draft && !ID.test(draft) && draft !== "unscoped") return null;
    return {
      href: canvasReturnPath(projectId, "events", eventId ?? "", null, draft),
      surface: "events",
      surfaceId: eventId ?? "",
      itemId: null,
      draft,
    };
  }

  if (parts.length === 4 && parts[3] === "development") {
    for (const key of url.searchParams.keys()) {
      if (key !== "finding" && key !== "character" && key !== "importance" && key !== "unresolved") return null;
    }
    const finding = url.searchParams.get("finding");
    const character = url.searchParams.get("character");
    const importance = url.searchParams.get("importance");
    const unresolved = url.searchParams.get("unresolved");
    if (finding && !isSafeFindingKey(finding)) return null;
    if (character && !ID.test(character)) return null;
    if (importance && !FILTER_TOKEN.test(importance)) return null;
    if (unresolved && unresolved !== "1") return null;
    return {
      href: canvasReturnPath(projectId, "development", finding ?? "", null, null, {
        finding,
        character,
        importance,
        unresolved: unresolved === "1",
      }),
      surface: "development",
      surfaceId: finding ?? "",
      itemId: null,
      draft: null,
    };
  }

  if (parts.length !== 5) return null;
  if (parts[3] !== "maps" && parts[3] !== "boards") return null;
  const surface = parts[3];
  const surfaceId = parts[4] ?? "";
  if (!ID.test(surfaceId)) return null;
  const allowed = surface === "maps" ? "pin" : "card";
  for (const key of url.searchParams.keys()) {
    if (key !== allowed) return null;
  }
  const itemId = url.searchParams.get(allowed);
  if (itemId && !ID.test(itemId)) return null;
  return {
    href: canvasReturnPath(projectId, surface, surfaceId, itemId),
    surface,
    surfaceId,
    itemId,
    draft: null,
  };
}

export function selectionStillPresent(ids: readonly string[], itemId: string | null): boolean {
  if (!itemId) return true;
  return ids.includes(itemId);
}
