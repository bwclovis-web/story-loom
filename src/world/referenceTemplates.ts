import { listSections, splitStatusTag } from "@/writing/sections";

/*
 * Optional original outlines for World references. They are not document types:
 * a place or a magic system stays Worldbuilding (or whichever type the author
 * chose). Applying an outline only appends empty headings that are not already
 * present. Existing prose, headings, and structured fields are not rewritten.
 */

/** Worldbuilding `fields.kind` values. Character dossiers do not use these. */
export const WORLD_KIND_KEYS = [
  "place",
  "religion",
  "culture",
  "organization",
  "species",
  "magic_system",
  "object",
  "language",
] as const;

export type WorldKindKey = (typeof WORLD_KIND_KEYS)[number];

/** Category heading templates. Keys stay stable and independent of display labels. */
export const WORLD_CATEGORY_TEMPLATE_KEYS = [
  "category:geography",
  "category:locations",
  "category:magic",
  "category:peoples",
  "category:cultures",
  "category:religion",
  "category:organizations",
  "category:languages",
  "category:history",
  "category:economy",
  "category:technology",
  "category:objects",
  "category:law",
] as const;

/** Optional subcategory heading refinements. Used only when the author chooses them. */
export const WORLD_SUBCATEGORY_TEMPLATE_KEYS = [
  "geography:cities_and_settlements",
  "organizations:guilds",
  "magic:workings",
  "languages:dialects",
  "economy:professions",
  "history:historical_events",
  "technology:transportation",
] as const;

/** Heading templates for non-worldbuilding overlay types when taxonomy is unset. */
export const WORLD_TYPE_TEMPLATE_KEYS = [
  "rules_glossary",
  "research_note",
  "canon_decision",
  "continuity_note",
  "reference_note",
] as const;

/** Optional Markdown outlines for any World reference, including character dossiers. */
export const REFERENCE_TEMPLATE_KEYS = [
  "character",
  ...WORLD_KIND_KEYS,
  ...WORLD_CATEGORY_TEMPLATE_KEYS,
  ...WORLD_SUBCATEGORY_TEMPLATE_KEYS,
  ...WORLD_TYPE_TEMPLATE_KEYS,
] as const;

export type ReferenceTemplateKey = (typeof REFERENCE_TEMPLATE_KEYS)[number];

export function isWorldKindKey(value: string): value is WorldKindKey {
  return (WORLD_KIND_KEYS as readonly string[]).includes(value);
}

export interface ReferenceTemplate {
  key: ReferenceTemplateKey;
  label: string;
  sections: readonly string[];
}

export const REFERENCE_TEMPLATES: readonly ReferenceTemplate[] = [
  {
    key: "character",
    label: "Character",
    sections: [
      "Overview",
      "Appearance",
      "Role",
      "Background",
      "Personality",
      "Desire",
      "Fear",
      "Voice",
      "Dialogue",
      "Behavior",
      "Relationships",
      "Capabilities",
      "Arc",
      "Open questions",
    ],
  },
  {
    key: "place",
    label: "Place",
    sections: ["Overview", "Geography", "History", "People", "Notable features", "Open questions"],
  },
  {
    key: "religion",
    label: "Religion",
    sections: ["Overview", "Beliefs", "Practices", "Institutions", "Relations with others", "Open questions"],
  },
  {
    key: "culture",
    label: "Culture",
    sections: ["Overview", "People", "Customs", "Values", "Material life", "Open questions"],
  },
  {
    key: "organization",
    label: "Organization",
    sections: ["Overview", "Purpose", "Structure", "Members", "Resources", "Open questions"],
  },
  {
    key: "species",
    label: "Species",
    sections: ["Overview", "Appearance", "Habitat", "Society", "Abilities", "Open questions"],
  },
  {
    key: "magic_system",
    label: "Magic system",
    sections: ["Overview", "Source", "Rules", "Limits", "Costs", "Practitioners", "Open questions"],
  },
  {
    key: "object",
    label: "Object",
    sections: ["Overview", "Appearance", "Origin", "Use", "History", "Open questions"],
  },
  {
    key: "language",
    label: "Language",
    sections: ["Overview", "Speakers", "Sound", "Grammar notes", "Writing", "Sample phrases", "Open questions"],
  },
  {
    key: "category:geography",
    label: "Geography",
    sections: [
      "Overview",
      "Extent and terrain",
      "Climate",
      "Water and travel",
      "Peoples and settlements",
      "History",
      "Open questions",
    ],
  },
  {
    key: "category:locations",
    label: "Locations",
    sections: ["Overview", "Layout", "Access", "Uses", "Atmosphere", "Notable features", "History", "Open questions"],
  },
  {
    key: "category:magic",
    label: "Magic category",
    sections: ["Overview", "Source", "Rules", "Limits", "Costs", "Workings", "Practitioners", "Open questions"],
  },
  {
    key: "category:peoples",
    label: "Peoples",
    sections: ["Overview", "Appearance and physiology", "Habitat", "Lifespan", "Society", "Variation", "Open questions"],
  },
  {
    key: "category:cultures",
    label: "Culture category",
    sections: ["Overview", "People", "Values", "Customs", "Social structures", "Material life", "Open questions"],
  },
  {
    key: "category:religion",
    label: "Religion category",
    sections: [
      "Overview",
      "Beliefs",
      "Practices",
      "Institutions",
      "Sacred places",
      "Relations with others",
      "Open questions",
    ],
  },
  {
    key: "category:organizations",
    label: "Organization category",
    sections: ["Overview", "Purpose", "Structure", "Members", "Resources", "Influence", "Open questions"],
  },
  {
    key: "category:languages",
    label: "Language category",
    sections: ["Overview", "Speakers", "Sound", "Grammar notes", "Writing", "Naming", "Sample phrases", "Open questions"],
  },
  {
    key: "category:history",
    label: "History",
    sections: [
      "Overview",
      "Period and date",
      "Participants",
      "Causes",
      "Course",
      "Consequences",
      "Disputed accounts",
      "Open questions",
    ],
  },
  {
    key: "category:economy",
    label: "Economy",
    sections: ["Overview", "Exchange", "Trade", "Resources", "Livelihoods", "Pressures", "Open questions"],
  },
  {
    key: "category:technology",
    label: "Technology",
    sections: ["Overview", "Purpose", "Operation", "Availability", "Limitations", "Open questions"],
  },
  {
    key: "category:objects",
    label: "Objects",
    sections: ["Overview", "Appearance", "Origin", "Use", "Ownership", "History", "Significance", "Open questions"],
  },
  {
    key: "category:law",
    label: "Law",
    sections: ["Overview", "Jurisdiction", "Provisions", "Enforcement", "Exceptions", "Affected groups", "Open questions"],
  },
  {
    key: "geography:cities_and_settlements",
    label: "Cities and settlements",
    sections: ["Overview", "Situation", "Population", "Livelihoods", "Districts", "History", "Open questions"],
  },
  {
    key: "organizations:guilds",
    label: "Guilds",
    sections: ["Overview", "Purpose", "Admission", "Training", "Credentials", "Open questions"],
  },
  {
    key: "magic:workings",
    label: "Workings",
    sections: ["Overview", "Preconditions", "Performance", "Signs", "Failure", "Costs", "Open questions"],
  },
  {
    key: "languages:dialects",
    label: "Dialects",
    sections: ["Overview", "Parent language", "Speakers", "Sound changes", "Expressions", "Examples", "Open questions"],
  },
  {
    key: "economy:professions",
    label: "Professions",
    sections: ["Overview", "Duties", "Training", "Tools", "Standing", "Open questions"],
  },
  {
    key: "history:historical_events",
    label: "Historical events",
    sections: ["Overview", "Date", "Place", "Participants", "Causes", "Consequences", "Open questions"],
  },
  {
    key: "technology:transportation",
    label: "Transportation",
    sections: ["Overview", "Route", "Stops", "Journey", "Service", "Open questions"],
  },
  {
    key: "rules_glossary",
    label: "Rules and glossary",
    sections: ["Overview", "Terms", "Usage", "Open questions"],
  },
  {
    key: "research_note",
    label: "Research note",
    sections: ["Overview", "Sources", "Notes", "Open questions"],
  },
  {
    key: "canon_decision",
    label: "Canon decision",
    sections: ["Overview", "Decision", "Reasons", "Open questions"],
  },
  {
    key: "continuity_note",
    label: "Continuity note",
    sections: ["Overview", "Observation", "Evidence", "Open questions"],
  },
  {
    key: "reference_note",
    label: "Reference note",
    sections: ["Overview", "Notes", "Open questions"],
  },
];

const BY_KEY = new Map(REFERENCE_TEMPLATES.map((t) => [t.key, t]));

export function isReferenceTemplateKey(value: string): value is ReferenceTemplateKey {
  return (REFERENCE_TEMPLATE_KEYS as readonly string[]).includes(value);
}

export function referenceTemplate(key: ReferenceTemplateKey): ReferenceTemplate {
  const found = BY_KEY.get(key);
  if (!found) throw new Error(`Unknown outline ${key}`);
  return found;
}

export interface TemplateMapping {
  templateKey: ReferenceTemplateKey;
  templateLabel: string;
  /** Headings already in the document, matched by title. Their text is kept. */
  matched: Array<{ templateSection: string; heading: string }>;
  /** Headings that are not part of this outline. Kept word for word. */
  keptHeadings: string[];
  /** True when the document has text before its first heading, or no headings at all. */
  freeformKept: boolean;
  /** Outline headings that would be appended, empty. */
  missing: string[];
  /** Structured-field keys. Apply never adds, changes, or removes them. */
  fieldKeys: string[];
  /** Saved body with missing headings appended. Identical to the saved body when nothing is missing. */
  proposedBody: string;
  changesBody: boolean;
}

export function normalizeOutlineTitle(title: string): string {
  const { title: bare } = splitStatusTag(title);
  return bare.normalize("NFC").trim().toLocaleLowerCase().replace(/\s+/g, " ");
}

/** Empty `##` headings, for a new World reference the author left blank. */
export function scaffoldBody(template: ReferenceTemplate): string {
  return template.sections.map((section) => `## ${section}\n`).join("\n");
}

function appendMissing(body: string, missing: readonly string[]): string {
  if (!missing.length) return body;
  const block = missing.map((section) => `## ${section}\n`).join("\n");
  if (!body) return block;
  const sep = body.endsWith("\n\n") ? "" : body.endsWith("\n") ? "\n" : "\n\n";
  return body + sep + block;
}

/**
 * Reviewed mapping. Does not write. Existing text stays a prefix of the
 * proposed body; unknown headings and every field key are reported as kept.
 */
export function reviewTemplateMapping(template: ReferenceTemplate, body: string, fieldKeys: readonly string[]): TemplateMapping {
  const sections = listSections(body);
  const used = new Set<number>();
  const matched: TemplateMapping["matched"] = [];
  const missing: string[] = [];
  for (const name of template.sections) {
    const want = normalizeOutlineTitle(name);
    const index = sections.findIndex((section, i) => !used.has(i) && normalizeOutlineTitle(section.title) === want);
    if (index === -1) missing.push(name);
    else {
      used.add(index);
      matched.push({ templateSection: name, heading: sections[index]!.title });
    }
  }
  const keptHeadings = sections.filter((_, i) => !used.has(i)).map((section) => section.title);
  const proposedBody = appendMissing(body, missing);
  return {
    templateKey: template.key,
    templateLabel: template.label,
    matched,
    keptHeadings,
    freeformKept: body.length > 0 && (sections.length === 0 || sections[0]!.start > 0),
    missing,
    fieldKeys: [...fieldKeys],
    proposedBody,
    changesBody: proposedBody !== body,
  };
}
