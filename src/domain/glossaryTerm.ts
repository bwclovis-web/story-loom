/**
 * Structured glossary-term payload stored on `fields.glossaryTerm`.
 * Version stays at 1. Unknown keys are kept on save. An unsupported version
 * refuses the write. Empty optional fields stay empty. Pronunciation is never
 * invented.
 */

import type { JsonObject, JsonValue } from "@/domain/json";

export const GLOSSARY_TERM_KEY = "glossaryTerm";
export const GLOSSARY_TERM_VERSION = 1 as const;
export const GLOSSARY_TERM_TYPE = "glossary_term" as const;

export const GLOSSARY_VISIBILITIES = ["author", "restricted", "public"] as const;
export type GlossaryVisibility = (typeof GLOSSARY_VISIBILITIES)[number];

export const GLOSSARY_EXAMPLE_KINDS = ["usage", "dialogue"] as const;
export type GlossaryExampleKind = (typeof GLOSSARY_EXAMPLE_KINDS)[number];

export const GLOSSARY_ASSOCIATION_KINDS = ["professional", "cultural", "regional"] as const;
export type GlossaryAssociationKind = (typeof GLOSSARY_ASSOCIATION_KINDS)[number];

export interface GlossaryExample {
  kind: GlossaryExampleKind;
  text: string;
}

export interface GlossaryAssociation {
  kind: GlossaryAssociationKind;
  recordId?: string;
  label?: string;
}

export interface GlossaryTermV1 {
  version: typeof GLOSSARY_TERM_VERSION;
  definition: string;
  alternatives: string[];
  pronunciation: string;
  examples: GlossaryExample[];
  categories: string[];
  associations: GlossaryAssociation[];
  citations: string[];
  visibility: GlossaryVisibility;
}

export interface GlossaryWriteProblem {
  path: string;
  message: string;
}

export function isGlossaryTermType(type: string): boolean {
  return type === GLOSSARY_TERM_TYPE;
}

export function isGlossaryVisibility(value: string): value is GlossaryVisibility {
  return (GLOSSARY_VISIBILITIES as readonly string[]).includes(value);
}

export function emptyGlossaryTerm(): GlossaryTermV1 {
  return {
    version: GLOSSARY_TERM_VERSION,
    definition: "",
    alternatives: [],
    pronunciation: "",
    examples: [],
    categories: [],
    associations: [],
    citations: [],
    visibility: "author",
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function stringList(value: unknown, path: string, problems: GlossaryWriteProblem[]): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    problems.push({ path, message: `${path} must be a list of text.` });
    return [];
  }
  const out: string[] = [];
  value.forEach((item, index) => {
    if (typeof item !== "string") {
      problems.push({ path: `${path}.${index}`, message: `${path} entries must be text.` });
      return;
    }
    const trimmed = item.trim();
    if (trimmed) out.push(trimmed);
  });
  return out;
}

export function glossaryTermWriteProblems(value: unknown): GlossaryWriteProblem[] {
  const problems: GlossaryWriteProblem[] = [];
  if (!isPlainObject(value)) {
    return [{ path: GLOSSARY_TERM_KEY, message: "Glossary term fields must be an object." }];
  }
  if (value.version !== GLOSSARY_TERM_VERSION) {
    problems.push({
      path: `${GLOSSARY_TERM_KEY}.version`,
      message: `Glossary term version ${String(value.version)} is not supported.`,
    });
    return problems;
  }
  if (value.definition !== undefined && typeof value.definition !== "string") {
    problems.push({ path: `${GLOSSARY_TERM_KEY}.definition`, message: "Definition must be text." });
  }
  if (value.pronunciation !== undefined && typeof value.pronunciation !== "string") {
    problems.push({ path: `${GLOSSARY_TERM_KEY}.pronunciation`, message: "Pronunciation must be text." });
  }
  if (value.visibility !== undefined) {
    if (typeof value.visibility !== "string" || !isGlossaryVisibility(value.visibility)) {
      problems.push({
        path: `${GLOSSARY_TERM_KEY}.visibility`,
        message: "Visibility must be author, restricted, or public.",
      });
    }
  }
  stringList(value.alternatives, `${GLOSSARY_TERM_KEY}.alternatives`, problems);
  stringList(value.categories, `${GLOSSARY_TERM_KEY}.categories`, problems);
  stringList(value.citations, `${GLOSSARY_TERM_KEY}.citations`, problems);
  if (value.examples !== undefined) {
    if (!Array.isArray(value.examples)) {
      problems.push({ path: `${GLOSSARY_TERM_KEY}.examples`, message: "Examples must be a list." });
    } else {
      value.examples.forEach((item, index) => {
        if (!isPlainObject(item)) {
          problems.push({ path: `${GLOSSARY_TERM_KEY}.examples.${index}`, message: "Each example must be an object." });
          return;
        }
        if (item.kind !== "usage" && item.kind !== "dialogue") {
          problems.push({
            path: `${GLOSSARY_TERM_KEY}.examples.${index}.kind`,
            message: "Example kind must be usage or dialogue.",
          });
        }
        if (typeof item.text !== "string") {
          problems.push({
            path: `${GLOSSARY_TERM_KEY}.examples.${index}.text`,
            message: "Example text must be text.",
          });
        }
      });
    }
  }
  if (value.associations !== undefined) {
    if (!Array.isArray(value.associations)) {
      problems.push({ path: `${GLOSSARY_TERM_KEY}.associations`, message: "Associations must be a list." });
    } else {
      value.associations.forEach((item, index) => {
        if (!isPlainObject(item)) {
          problems.push({
            path: `${GLOSSARY_TERM_KEY}.associations.${index}`,
            message: "Each association must be an object.",
          });
          return;
        }
        if (item.kind !== "professional" && item.kind !== "cultural" && item.kind !== "regional") {
          problems.push({
            path: `${GLOSSARY_TERM_KEY}.associations.${index}.kind`,
            message: "Association kind must be professional, cultural, or regional.",
          });
        }
        const recordId = typeof item.recordId === "string" ? item.recordId.trim() : "";
        const label = typeof item.label === "string" ? item.label.trim() : "";
        if (item.recordId !== undefined && typeof item.recordId !== "string") {
          problems.push({
            path: `${GLOSSARY_TERM_KEY}.associations.${index}.recordId`,
            message: "Association record identity must be text.",
          });
        }
        if (item.label !== undefined && typeof item.label !== "string") {
          problems.push({
            path: `${GLOSSARY_TERM_KEY}.associations.${index}.label`,
            message: "Association label must be text.",
          });
        }
        if (!recordId && !label) {
          problems.push({
            path: `${GLOSSARY_TERM_KEY}.associations.${index}`,
            message: "An association needs a World record or a short label.",
          });
        }
      });
    }
  }
  return problems;
}

export function glossaryTermOnUnsupportedTypeProblems(type: string, fields: JsonObject): GlossaryWriteProblem[] {
  if (!(GLOSSARY_TERM_KEY in fields)) return [];
  if (isGlossaryTermType(type)) return [];
  return [
    {
      path: GLOSSARY_TERM_KEY,
      message: "Glossary term fields belong only on a glossary term.",
    },
  ];
}

export function readGlossaryTerm(fields: JsonObject | unknown): GlossaryTermV1 {
  const empty = emptyGlossaryTerm();
  if (!isPlainObject(fields)) return empty;
  const raw = (fields as JsonObject)[GLOSSARY_TERM_KEY];
  if (!isPlainObject(raw) || raw.version !== GLOSSARY_TERM_VERSION) return empty;
  const problems: GlossaryWriteProblem[] = [];
  return {
    ...raw,
    version: GLOSSARY_TERM_VERSION,
    definition: typeof raw.definition === "string" ? raw.definition : "",
    alternatives: stringList(raw.alternatives, "alternatives", problems),
    pronunciation: typeof raw.pronunciation === "string" ? raw.pronunciation : "",
    examples: Array.isArray(raw.examples)
      ? raw.examples.flatMap((item) => {
          if (!isPlainObject(item) || (item.kind !== "usage" && item.kind !== "dialogue") || typeof item.text !== "string") {
            return [];
          }
          const text = item.text.trim();
          return text ? [{ kind: item.kind, text }] : [];
        })
      : [],
    categories: stringList(raw.categories, "categories", problems),
    associations: Array.isArray(raw.associations)
      ? raw.associations.flatMap((item) => {
          if (!isPlainObject(item)) return [];
          if (item.kind !== "professional" && item.kind !== "cultural" && item.kind !== "regional") return [];
          const recordId = typeof item.recordId === "string" ? item.recordId.trim() : "";
          const label = typeof item.label === "string" ? item.label.trim() : "";
          if (!recordId && !label) return [];
          return [{ kind: item.kind, ...(recordId ? { recordId } : {}), ...(label ? { label } : {}) }];
        })
      : [],
    citations: stringList(raw.citations, "citations", problems),
    visibility: typeof raw.visibility === "string" && isGlossaryVisibility(raw.visibility) ? raw.visibility : "author",
  };
}

export function withGlossaryTerm(fields: JsonObject, term: GlossaryTermV1): JsonObject {
  const previous = isPlainObject(fields[GLOSSARY_TERM_KEY]) ? (fields[GLOSSARY_TERM_KEY] as JsonObject) : {};
  const next: JsonObject = {
    ...previous,
    version: GLOSSARY_TERM_VERSION,
    definition: term.definition,
    alternatives: term.alternatives,
    pronunciation: term.pronunciation,
    examples: term.examples as unknown as JsonValue,
    categories: term.categories,
    associations: term.associations as unknown as JsonValue,
    citations: term.citations,
    visibility: term.visibility,
  };
  return {
    ...fields,
    [GLOSSARY_TERM_KEY]: next,
    aliases: term.alternatives,
  };
}

export function glossaryTermApprovalProblems(fields: JsonObject, authorityStatus: string): GlossaryWriteProblem[] {
  if (authorityStatus !== "approved") return [];
  const term = readGlossaryTerm(fields);
  if (term.definition.trim()) return [];
  return [{ path: `${GLOSSARY_TERM_KEY}.definition`, message: "Approval requires a definition." }];
}

export function glossaryCitationIds(fields: JsonObject | unknown): string[] {
  const term = readGlossaryTerm(fields);
  const ids = new Set<string>();
  for (const id of term.citations) ids.add(id);
  for (const association of term.associations) {
    if (association.recordId) ids.add(association.recordId);
  }
  return [...ids];
}

/** Restore remap: walk association and citation identities, or report a refusal. */
export function glossaryTermRemapProblems(fields: JsonObject, type?: string): GlossaryWriteProblem[] {
  const glossaryRecord = type === GLOSSARY_TERM_TYPE;
  if (!(GLOSSARY_TERM_KEY in fields)) {
    if (!glossaryRecord) return [];
    return [{ path: GLOSSARY_TERM_KEY, message: "A glossary term requires fields.glossaryTerm before restore." }];
  }
  const raw = fields[GLOSSARY_TERM_KEY];
  if (!isPlainObject(raw)) {
    return [{ path: GLOSSARY_TERM_KEY, message: "Glossary term fields must be an object before citation remap." }];
  }
  const problems: GlossaryWriteProblem[] = [];
  if (glossaryRecord && raw.version !== GLOSSARY_TERM_VERSION) {
    problems.push({
      path: `${GLOSSARY_TERM_KEY}.version`,
      message: `Glossary term version ${String(raw.version)} is not supported.`,
    });
  }
  if (raw.citations !== undefined) {
    if (!Array.isArray(raw.citations) || raw.citations.some((item) => typeof item !== "string")) {
      problems.push({
        path: `${GLOSSARY_TERM_KEY}.citations`,
        message: "Glossary citations must be record identities so restore can remap them.",
      });
    }
  }
  if (raw.associations !== undefined) {
    if (!Array.isArray(raw.associations)) {
      problems.push({
        path: `${GLOSSARY_TERM_KEY}.associations`,
        message: "Glossary associations must be a list so restore can remap them.",
      });
    } else {
      raw.associations.forEach((item, index) => {
        if (!isPlainObject(item)) {
          problems.push({
            path: `${GLOSSARY_TERM_KEY}.associations.${index}`,
            message: "Glossary associations must be objects so restore can remap them.",
          });
          return;
        }
        if (item.recordId !== undefined && typeof item.recordId !== "string") {
          problems.push({
            path: `${GLOSSARY_TERM_KEY}.associations.${index}.recordId`,
            message: "Glossary association identities must be text so restore can remap them.",
          });
        }
      });
    }
  }
  return problems;
}

export function remapGlossaryTermFields(fields: JsonObject, map: ReadonlyMap<string, string>): JsonObject {
  if (!(GLOSSARY_TERM_KEY in fields)) return fields;
  const raw = fields[GLOSSARY_TERM_KEY];
  if (!isPlainObject(raw)) return fields;
  const remapId = (value: string) => map.get(value) ?? value;
  const associations = Array.isArray(raw.associations)
    ? raw.associations.map((item) => {
        if (!isPlainObject(item)) return item;
        if (typeof item.recordId !== "string" || !item.recordId.trim()) return item;
        return { ...item, recordId: remapId(item.recordId) };
      })
    : raw.associations;
  const citations = Array.isArray(raw.citations)
    ? raw.citations.map((item) => (typeof item === "string" ? remapId(item) : item))
    : raw.citations;
  return {
    ...fields,
    [GLOSSARY_TERM_KEY]: {
      ...raw,
      ...(associations !== undefined ? { associations } : {}),
      ...(citations !== undefined ? { citations } : {}),
    },
  };
}
