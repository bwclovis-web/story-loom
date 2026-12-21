/**
 * Client-safe Living World Profile definition registry.
 * Built-in kinds map flat WORLD_KIND_FIELD_SPECS without duplicating values into
 * worldProfile.values. Custom WorldKindTemplate specs add typed fields/collections.
 * No DB imports — callers pass available template views.
 */

import type {
  WorldProfile,
  WorldProfileCalendarDate,
  WorldProfileFieldValue,
  WorldProfileProblem,
} from "@/domain/worldProfile";
import { readWorldProfileFieldValue } from "@/domain/worldProfile";
import type { KindTemplateField, KindTemplateView } from "@/world/kindTemplates";
import { WORLD_TAXONOMY_CATEGORIES, type TaxonomyCategoryId } from "@/world/taxonomy";
import {
  WORLD_KIND_FIELD_SPECS,
  worldbuildingKindFromFields,
  worldbuildingKindRaw,
} from "@/world/worldKinds";
import { WORLD_KIND_KEYS, type WorldKindKey } from "@/world/referenceTemplates";

export const WORLD_PROFILE_FIELD_TYPES = [
  "short_text",
  "long_text",
  "number",
  "boolean",
  "select",
  "multi_select",
  "calendar_date",
  "record_ref",
  "record_refs",
  "ordered_list",
  "quantity",
  "glossed_lines",
] as const;
export type WorldProfileFieldType = (typeof WORLD_PROFILE_FIELD_TYPES)[number];

export type WorldProfileFieldStorage = "flat" | "profile";

export interface WorldProfileFieldOption {
  id: string;
  label: string;
}

export interface WorldProfileQuantityConfig {
  allowUnit?: boolean;
  unitSuggestions?: readonly string[];
  integerOnly?: boolean;
  allowQualifiers?: boolean;
}

/** Labels for a glossed_lines editor. recordLabel enables an optional Record.id on each row. */
export interface WorldProfileGlossedConfig {
  lineLabel: string;
  glossLabel: string;
  addLabel: string;
  removeLabel: string;
  moveUpLabel: string;
  moveDownLabel: string;
  recordLabel?: string;
}

export interface WorldProfileFieldDef {
  key: string;
  label: string;
  description?: string;
  type: WorldProfileFieldType;
  /** flat = top-level fields[key]; profile = worldProfile.values[key]. */
  storage: WorldProfileFieldStorage;
  multiline?: boolean;
  optional?: boolean;
  options?: readonly WorldProfileFieldOption[];
  placeholder?: string;
  quantityConfig?: WorldProfileQuantityConfig;
  glossedConfig?: WorldProfileGlossedConfig;
  /**
   * descriptive = prose or a sample utterance. Continuity may show it, but it
   * is not an assertable contradiction rule.
   */
  continuity?: "descriptive";
}

export interface WorldSubcategorySectionDef {
  id: string;
  categoryId: string;
  subcategoryId: string;
  label: string;
  description: string;
  fields: readonly WorldProfileFieldDef[];
}

export interface WorldProfileCollectionDef {
  key: string;
  label: string;
  description?: string;
  fields: readonly WorldProfileFieldDef[];
}

export interface WorldProfileDefinition {
  id: string;
  label: string;
  description: string;
  /** Built-in kind key when this definition mirrors WORLD_KIND_FIELD_SPECS. */
  kindKey?: WorldKindKey;
  categorySlug?: string;
  subcategorySlug?: string;
  fields: readonly WorldProfileFieldDef[];
  collections: readonly WorldProfileCollectionDef[];
  /** When loaded from a sibling book template. */
  homeProjectId?: string | null;
  homeLabel?: string | null;
  source: "builtin" | "template";
  templateId?: string;
  kind?: string;
}

/**
 * Non-character Hub categories that ship a Living World Profile definition.
 * Characters stay on `fields.characterDevelopment`.
 */
export const WORLD_PROFILE_CATEGORY_IDS = [
  "geography",
  "locations",
  "magic",
  "peoples",
  "cultures",
  "religion",
  "organizations",
  "languages",
  "history",
  "economy",
  "technology",
  "objects",
  "law",
] as const satisfies readonly TaxonomyCategoryId[];

export type WorldProfileCategoryId = (typeof WORLD_PROFILE_CATEGORY_IDS)[number];

function profileField(
  key: string,
  label: string,
  type: WorldProfileFieldType,
  description?: string,
): WorldProfileFieldDef {
  return {
    key,
    label,
    type,
    storage: "profile",
    optional: true,
    multiline: type === "long_text",
    description,
  };
}

function profileRef(key: string, label: string, description?: string): WorldProfileFieldDef {
  return profileField(key, label, "record_ref", description);
}

function profileRefs(key: string, label: string, description?: string): WorldProfileFieldDef {
  return profileField(key, label, "record_refs", description);
}

function profileDate(key: string, label: string, description?: string): WorldProfileFieldDef {
  return profileField(key, label, "calendar_date", description);
}

function profileQuantity(
  key: string,
  label: string,
  description: string,
  quantityConfig: WorldProfileQuantityConfig,
): WorldProfileFieldDef {
  return {
    key,
    label,
    description,
    type: "quantity",
    storage: "profile",
    optional: true,
    quantityConfig,
  };
}

/**
 * Category definitions reuse flat WORLD_KIND_FIELD_SPECS where a kind already
 * owns the concept (climate, goal, speakers, …). New keys are profile-only.
 */
const CATEGORY_BASELINE_FIELDS: Record<WorldProfileCategoryId, readonly WorldProfileFieldDef[]> = {
  geography: [
    ...builtinFlatFields("place"),
    profileField("terrain", "Terrain", "long_text", "Landforms, ground cover, and physical character."),
    profileField("boundaries", "Boundaries", "long_text", "Borders, frontiers, and edges of the region."),
    profileField("waterways", "Waterways", "long_text", "Rivers, coasts, lakes, and crossings."),
    profileField("travelConstraints", "Travel constraints", "long_text", "Passes, seasons, hazards, and routes."),
    profileField("climateNotes", "Climate notes", "long_text", "Optional climate detail. Does not replace the flat Climate field."),
    profileField("hazards", "Hazards", "long_text", "Natural or constructed hazards."),
    profileRefs("neighboringRegions", "Neighboring regions", "Citations of neighboring places. Part of remains the graph."),
    profileRefs("notableSettlements", "Notable settlements", "Citations of settlements in this area."),
    profileRef("governingPower", "Governing power", "Citation of a governing organization or place. Governed by remains the graph."),
  ],
  locations: [
    ...builtinFlatFields("place"),
    profileField("layout", "Layout", "long_text", "Rooms, wings, floors, and how space is arranged."),
    profileField("atmosphere", "Atmosphere", "long_text", "Mood, sensory detail, and feel of the place."),
    profileField("access", "Access", "long_text", "How people enter, leave, or are kept out."),
    profileField("uses", "Uses", "long_text", "What the place is for day to day."),
    profileField("distinctiveFeatures", "Distinctive features", "long_text", "Details that make it recognizable."),
    profileRefs("occupants", "Occupants", "People or organizations currently associated with the place."),
    profileRef("controllingOrganization", "Controlling organization", "Citation of the organization that controls the place."),
    profileField("placeCondition", "Condition", "short_text", "Genre-neutral state of the place."),
    profileField("sensoryNotes", "Sensory notes", "long_text", "Optional sensory detail. May also stay in Markdown."),
  ],
  magic: [
    ...builtinFlatFields("magic_system"),
    profileField("workings", "Workings", "long_text", "How the magic is performed or operates."),
    profileField("costs", "Costs", "long_text", "Price, toll, or consequence of use."),
    profileField("exceptions", "Exceptions", "long_text", "Cases that break the usual rules."),
    profileRefs("practitioners", "Practitioners", "Citations of people, peoples, or organizations that use this magic."),
    profileRefs("traditionsOrSchools", "Traditions or schools", "Citations of related magical traditions."),
    profileField("detection", "Detection", "long_text", "How use can be noticed, if at all."),
    profileField("interactionWithTechnology", "Interaction with technology", "long_text", "How this magic meets tools, crafts, or machines."),
    profileField("socialStatusOfUsers", "Social status of users", "long_text", "How practitioners are regarded."),
  ],
  peoples: [
    ...builtinFlatFields("species"),
    profileField("ancestry", "Ancestry", "long_text", "Heritage, bloodlines, and origin stories."),
    profileField("physiology", "Physiology", "long_text", "Bodies, senses, and biology."),
    profileField("lifespan", "Lifespan", "short_text", "Typical age span or life stages."),
    profileField("variation", "Variation within a population", "long_text", "How individuals differ."),
    profileField("senses", "Senses", "long_text", "Senses and perception, including differences from other peoples."),
    profileField("reproductionOrLifeCycle", "Reproduction or life cycle", "long_text", "Genre-neutral life-cycle notes."),
    profileField("diet", "Diet", "long_text", "What they eat or otherwise sustain themselves with."),
    profileField("communication", "Communication", "long_text", "Speech, gesture, or other communication."),
    profileRefs("relatedPeoples", "Related peoples", "Citations of related species, ancestries, or peoples."),
    profileRefs("culturalAssociations", "Cultural associations", "Citations of associated cultures."),
  ],
  cultures: [
    ...builtinFlatFields("culture"),
    profileField("values", "Values", "long_text", "What the culture prizes or forbids."),
    profileField("customs", "Customs", "long_text", "Everyday practices and traditions."),
    profileField("etiquette", "Etiquette", "long_text", "Courtesy, taboos, and social expectations."),
    profileField("socialStructures", "Social structures", "long_text", "Classes, castes, roles, and kinship."),
    profileField("regionalVariation", "Regional variation", "long_text", "How customs differ by place."),
    profileRefs("languagesSpoken", "Languages spoken", "Citations of languages used by this culture."),
    profileRefs("faithsPracticed", "Faiths practiced", "Citations of faiths practiced by this culture."),
    profileField("artsAndCrafts", "Arts and crafts", "long_text", "Making, performance, and skilled work."),
    profileField("comingOfAge", "Coming of age", "long_text", "Optional notes on adulthood or membership rites."),
    profileField("conflictWithNeighbors", "Conflict with neighbors", "long_text", "Tensions with neighboring peoples or cultures."),
  ],
  religion: [
    ...builtinFlatFields("religion"),
    profileField("beliefs", "Beliefs", "long_text", "Doctrine, cosmology, and core tenets."),
    profileField("denominations", "Denominations", "long_text", "Sects, orders, and internal branches."),
    profileField("rituals", "Rituals", "long_text", "Rites, observances, and ceremonies."),
    profileField("sacredPlaces", "Sacred places", "long_text", "Temples, shrines, and holy ground."),
    profileField("internalDisputes", "Internal disputes", "long_text", "Schisms, controversies, and debates."),
    profileRefs("deityRecords", "Deities", "Citations of deity records. Does not create those records."),
    profileField("clergyStructure", "Clergy structure", "long_text", "Offices, ranks, and religious authority."),
    profileRefs("holyTexts", "Holy texts", "Citations of documents or objects treated as holy texts."),
    profileField("relationsWithOtherFaiths", "Relations with other faiths", "long_text", "Alliance, rivalry, or coexistence with other beliefs."),
  ],
  organizations: [
    ...builtinFlatFields("organization"),
    profileField("leadershipStructure", "Leadership structure", "long_text", "Ranks, councils, and decision paths."),
    profileField("membership", "Membership", "long_text", "Who belongs and how people join."),
    profileField("resources", "Resources", "long_text", "Wealth, holdings, and capabilities."),
    profileField("influence", "Influence", "long_text", "Reach, allies, and political weight."),
    profileDate("founding", "Founding", "Story-calendar date or freeform date text."),
    profileRef("parentOrganization", "Parent organization", "Citation. Member of remains the relationship graph."),
    profileRefs("alliedOrganizations", "Allied organizations", "Citations of allied groups."),
    profileRefs("rivalOrganizations", "Rival organizations", "Citations of rival groups."),
    profileField("publicFace", "Public face", "long_text", "How outsiders see the group."),
    profileField("secretAims", "Secret aims", "long_text", "Author-only notes. Never treated as reader-facing fact by default."),
  ],
  languages: [
    ...builtinFlatFields("language"),
    profileField("pronunciation", "Pronunciation", "long_text", "Sounds, stress, and speaking notes."),
    profileField("grammar", "Grammar", "long_text", "Word order, morphology, and structure."),
    profileField("namingConventions", "Naming conventions", "long_text", "How people and places are named."),
    profileRef("parentLanguage", "Parent language", "Language this speech comes from, when it is a descendant or dialect family."),
    profileRefs("relatedLanguages", "Related languages", "Citations of related languages."),
    profileField("languageStatus", "Status", "short_text", "Author wording such as official, liturgical, trade, or endangered."),
    {
      ...profileField(
        "sampleLexicon",
        "Sample lexicon",
        "glossed_lines",
        "Word and gloss pairs. These are not glossary-term identities.",
      ),
      continuity: "descriptive",
      glossedConfig: {
        lineLabel: "Word",
        glossLabel: "Gloss",
        addLabel: "Add word",
        removeLabel: "Remove word",
        moveUpLabel: "Move word up",
        moveDownLabel: "Move word down",
      },
    },
  ],
  history: [
    profileField("period", "Period", "short_text", "Era name or span of the event."),
    profileField("date", "Date", "calendar_date", "Story-calendar date or freeform date text."),
    profileField("participants", "Participants", "long_text", "People, peoples, and factions involved."),
    profileField("causes", "Causes", "long_text", "What led to the event."),
    profileField("consequences", "Consequences", "long_text", "Outcomes and lasting effects."),
    profileField(
      "timelineEvents",
      "Timeline event notes",
      "ordered_list",
      "Titles or record IDs of related story-timeline events (picker UI deferred).",
    ),
    profileRef("eventLocation", "Location", "Citation of the place where this history is set."),
    profileRefs("factions", "Factions", "Citations of organizations, peoples, or other factions involved."),
    profileRefs("precedingEvents", "Preceding events", "Citations of earlier history records. Timeline identity stays on the timeline."),
    profileRefs("followingEvents", "Following events", "Citations of later history records."),
    profileField("disputedAccounts", "Disputed accounts", "long_text", "Differing accounts. Difference is not automatically a contradiction."),
  ],
  economy: [
    profileField("currencies", "Currencies", "long_text", "Money, credit, and units of exchange."),
    profileField("trade", "Trade", "long_text", "Routes, markets, and exchange patterns."),
    profileField("resources", "Resources", "long_text", "Raw materials and scarce goods."),
    profileField("professions", "Professions", "long_text", "Common work and specialized trades."),
    profileField("economicPressures", "Economic pressures", "long_text", "Famines, tariffs, shortages, and shocks."),
  ],
  technology: [
    profileField("purpose", "Purpose", "long_text", "What the technology is for."),
    profileField("operatingRequirements", "Operating requirements", "long_text", "Fuel, skill, conditions, and upkeep."),
    profileField("availability", "Availability", "long_text", "Who can obtain or afford it."),
    profileField("limitations", "Limitations", "long_text", "Failure modes and hard constraints."),
    profileField("inventorOrOrigin", "Inventor or origin", "short_text", "Who made it or where it came from. A name is enough when no record exists."),
    profileField("techMaterials", "Materials", "long_text", "Materials used to make or run it."),
    profileField("techMaintenance", "Maintenance", "long_text", "Upkeep, repair, and skilled care."),
    profileRefs("relatedInfrastructure", "Related infrastructure", "Citations of related systems or sites."),
  ],
  objects: [
    ...builtinFlatFields("object"),
    profileField("appearance", "Appearance", "long_text", "Look, materials, and distinctive marks."),
    profileField("function", "Function", "long_text", "What it does when used."),
    profileField("ownership", "Ownership", "long_text", "Who claims or controls it beyond the current holder."),
    profileField("significance", "Significance", "long_text", "Symbolic, plot, or cultural weight."),
    profileField("objectMaterials", "Materials", "long_text", "What the object is made of."),
    profileField("objectCondition", "Condition", "short_text", "Genre-neutral state of the object."),
    profileRef("creator", "Creator", "Citation of the maker, when a record exists."),
    profileRef("currentLocation", "Current location", "Citation of the place where it is now."),
    profileRef("associatedMagic", "Associated magic", "Citation of a related magic record."),
  ],
  law: [
    profileField("jurisdiction", "Jurisdiction", "short_text", "Where the rule applies."),
    profileField("provisions", "Provisions", "long_text", "What the law requires or forbids."),
    profileField("enforcement", "Enforcement", "long_text", "Who enforces it and how."),
    profileField("exceptions", "Exceptions", "long_text", "Exemptions and edge cases."),
    profileField("affectedGroups", "Affected groups", "long_text", "Who is bound or protected."),
    profileRef("issuingBody", "Issuing body", "Citation of the organization or institution that issued it."),
    profileField("penalties", "Penalties", "long_text", "Consequences of breach."),
    profileRefs("relatedLaws", "Related laws", "Citations of related law records."),
  ],
};

/**
 * Optional built-in collections from LWP expansion §4.17. Definitions ship
 * these empty; stored overlay collections stay on fields.worldProfile.
 * No glossary-term collections.
 */
const NAMED_FEATURES_COLLECTION: WorldProfileCollectionDef = {
  key: "namedFeatures",
  label: "Named features",
  description: "Optional named features of this place or region. Empty until items are saved.",
  fields: [
    profileField("name", "Name", "short_text", "Feature name."),
    profileField("note", "Note", "long_text", "Optional note about the feature."),
    profileRef("placeRef", "Place", "Optional citation of an existing place record. Part of remains the graph."),
  ],
};

const OFFICES_COLLECTION: WorldProfileCollectionDef = {
  key: "offices",
  label: "Offices",
  description: "Optional offices or titles. Empty until items are saved.",
  fields: [
    profileField("title", "Title", "short_text", "Office or title."),
    profileRef("holderRef", "Holder", "Optional citation of the holder record. Member of remains the graph."),
    profileField("note", "Note", "long_text", "Optional note about the office."),
  ],
};

const ACCOUNTS_COLLECTION: WorldProfileCollectionDef = {
  key: "accounts",
  label: "Accounts",
  description: "Optional sourced claims. Differing accounts are not automatically contradictions.",
  fields: [
    profileField("source", "Source", "short_text", "Who or what the account comes from."),
    profileField("claim", "Claim", "long_text", "What that source claims."),
  ],
};

const SAMPLE_LINES_COLLECTION: WorldProfileCollectionDef = {
  key: "sampleLines",
  label: "Sample lines",
  description: "Optional sample utterances with glosses. These are not glossary-term identities.",
  fields: [
    {
      ...profileField("line", "Line", "short_text", "Sample utterance."),
      continuity: "descriptive",
    },
    {
      ...profileField("gloss", "Gloss", "long_text", "Gloss or translation of the sample line."),
      continuity: "descriptive",
    },
  ],
};

const CATEGORY_COLLECTIONS: Partial<Record<WorldProfileCategoryId, readonly WorldProfileCollectionDef[]>> = {
  geography: [NAMED_FEATURES_COLLECTION],
  locations: [NAMED_FEATURES_COLLECTION],
  organizations: [OFFICES_COLLECTION],
  history: [ACCOUNTS_COLLECTION],
  languages: [SAMPLE_LINES_COLLECTION],
};

function builtinFlatFields(kind: WorldKindKey): WorldProfileFieldDef[] {
  return WORLD_KIND_FIELD_SPECS[kind].map((spec) => ({
    key: spec.key,
    label: spec.label,
    type: spec.multiline ? "long_text" : "short_text",
    storage: "flat" as const,
    multiline: spec.multiline === true,
    optional: true,
    placeholder: spec.placeholder,
  }));
}

function builtinKindDefinition(kind: WorldKindKey): WorldProfileDefinition {
  const labels: Record<WorldKindKey, string> = {
    place: "Place",
    religion: "Religion",
    culture: "Culture",
    organization: "Organization",
    species: "Species",
    magic_system: "Magic system",
    object: "Object",
    language: "Language",
  };
  const categoryByKind: Record<WorldKindKey, TaxonomyCategoryId> = {
    place: "locations",
    religion: "religion",
    culture: "cultures",
    organization: "organizations",
    species: "peoples",
    magic_system: "magic",
    object: "objects",
    language: "languages",
  };
  return {
    id: `builtin:${kind}`,
    label: labels[kind],
    description: `Built-in ${labels[kind].toLowerCase()} profile fields.`,
    kindKey: kind,
    categorySlug: categoryByKind[kind],
    fields: builtinFlatFields(kind),
    collections: [],
    source: "builtin",
  };
}

function isWorldProfileCategoryId(value: string): value is WorldProfileCategoryId {
  return (WORLD_PROFILE_CATEGORY_IDS as readonly string[]).includes(value);
}

function builtinCategoryDefinition(categoryId: WorldProfileCategoryId): WorldProfileDefinition | null {
  const category = WORLD_TAXONOMY_CATEGORIES.find((item) => item.id === categoryId);
  if (!category) return null;
  const fields = CATEGORY_BASELINE_FIELDS[categoryId];
  if (!fields.length) return null;
  return {
    id: `category:${categoryId}`,
    label: category.label,
    description: category.description,
    categorySlug: categoryId,
    fields: [...fields],
    collections: [...(CATEGORY_COLLECTIONS[categoryId] ?? [])],
    source: "builtin",
  };
}

export const BUILTIN_WORLD_PROFILE_DEFINITIONS: readonly WorldProfileDefinition[] = [
  ...WORLD_KIND_KEYS.map(builtinKindDefinition),
  ...WORLD_PROFILE_CATEGORY_IDS.map((id) => builtinCategoryDefinition(id)).filter(
    (d): d is WorldProfileDefinition => d !== null,
  ),
];

const BUILTIN_BY_ID = new Map(BUILTIN_WORLD_PROFILE_DEFINITIONS.map((d) => [d.id, d]));

export function isWorldProfileFieldType(value: string): value is WorldProfileFieldType {
  return (WORLD_PROFILE_FIELD_TYPES as readonly string[]).includes(value);
}

export function parseProfileSpecJson(raw: unknown): {
  fields: WorldProfileFieldDef[];
  collections: WorldProfileCollectionDef[];
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { fields: [], collections: [] };
  const row = raw as Record<string, unknown>;
  const fields: WorldProfileFieldDef[] = [];
  const collections: WorldProfileCollectionDef[] = [];
  if (Array.isArray(row.fields)) {
    for (const item of row.fields) {
      if (!item || typeof item !== "object") continue;
      const field = item as Record<string, unknown>;
      const key = typeof field.key === "string" ? field.key.trim() : "";
      const label = typeof field.label === "string" ? field.label.trim() : "";
      const type = typeof field.type === "string" && isWorldProfileFieldType(field.type) ? field.type : null;
      if (!key || !label || !type) continue;
      const options = Array.isArray(field.options)
        ? field.options.flatMap((opt) => {
            if (!opt || typeof opt !== "object") return [];
            const o = opt as Record<string, unknown>;
            const id = typeof o.id === "string" ? o.id.trim() : "";
            const optLabel = typeof o.label === "string" ? o.label.trim() : id;
            return id ? [{ id, label: optLabel || id }] : [];
          })
        : undefined;
      fields.push({
        key,
        label,
        type,
        storage: field.storage === "flat" ? "flat" : "profile",
        multiline: field.multiline === true || type === "long_text",
        optional: field.optional !== false,
        description: typeof field.description === "string" ? field.description : undefined,
        placeholder: typeof field.placeholder === "string" ? field.placeholder : undefined,
        options,
      });
      if (fields.length >= 48) break;
    }
  }
  if (Array.isArray(row.collections)) {
    for (const item of row.collections) {
      if (!item || typeof item !== "object") continue;
      const col = item as Record<string, unknown>;
      const key = typeof col.key === "string" ? col.key.trim() : "";
      const label = typeof col.label === "string" ? col.label.trim() : "";
      if (!key || !label) continue;
      const nested = parseProfileSpecJson({ fields: col.fields }).fields.map((f) => ({
        ...f,
        storage: "profile" as const,
      }));
      collections.push({
        key,
        label,
        description: typeof col.description === "string" ? col.description : undefined,
        fields: nested,
      });
      if (collections.length >= 16) break;
    }
  }
  return { fields, collections };
}

function fieldsFromLegacyTemplate(fields: readonly KindTemplateField[]): WorldProfileFieldDef[] {
  return fields.map((field) => ({
    key: field.key,
    label: field.label,
    type: field.multiline ? "long_text" : "short_text",
    storage: "flat" as const,
    multiline: field.multiline,
    optional: true,
  }));
}

export function definitionFromKindTemplate(template: KindTemplateView & { profileSpecJson?: string | null }): WorldProfileDefinition {
  const parsedSpec =
    template.profileSpecJson && template.profileSpecJson.trim()
      ? (() => {
          try {
            return parseProfileSpecJson(JSON.parse(template.profileSpecJson));
          } catch {
            return { fields: [] as WorldProfileFieldDef[], collections: [] as WorldProfileCollectionDef[] };
          }
        })()
      : { fields: [] as WorldProfileFieldDef[], collections: [] as WorldProfileCollectionDef[] };
  const legacyFlat = fieldsFromLegacyTemplate(template.fields);
  const typedKeys = new Set(parsedSpec.fields.map((f) => f.key));
  const mergedFields = [...legacyFlat.filter((f) => !typedKeys.has(f.key)), ...parsedSpec.fields];
  return {
    id: template.definitionId?.trim() || `kind:${template.kind}`,
    label: template.label?.trim() || template.kind,
    description: template.description ?? "",
    categorySlug: template.categorySlug ?? undefined,
    subcategorySlug: template.subcategorySlug ?? undefined,
    fields: mergedFields,
    collections: parsedSpec.collections,
    homeProjectId: template.home?.projectId ?? null,
    homeLabel: template.home ? template.home.bookName?.trim() || template.home.title : null,
    source: "template",
    templateId: template.id,
    kind: template.kind,
  };
}

export function listBuiltinWorldProfileDefinitions(): readonly WorldProfileDefinition[] {
  return BUILTIN_WORLD_PROFILE_DEFINITIONS;
}

export function getBuiltinWorldProfileDefinition(id: string): WorldProfileDefinition | null {
  return BUILTIN_BY_ID.get(id) ?? null;
}

export function listAvailableWorldProfileDefinitions(
  templates: readonly (KindTemplateView & { profileSpecJson?: string | null; definitionId?: string | null; label?: string | null; description?: string; categorySlug?: string | null; subcategorySlug?: string | null })[],
): WorldProfileDefinition[] {
  const custom = templates.map((template) => definitionFromKindTemplate(template));
  const customIds = new Set(custom.map((d) => d.id));
  const customKinds = new Set(custom.map((d) => d.kind).filter(Boolean));
  const builtins = BUILTIN_WORLD_PROFILE_DEFINITIONS.filter(
    (d) => !customIds.has(d.id) && !(d.kindKey && customKinds.has(d.kindKey)),
  );
  return [...builtins, ...custom];
}

export type WorldProfileTemplateInput = KindTemplateView & {
  profileSpecJson?: string | null;
  definitionId?: string | null;
  label?: string | null;
  description?: string;
  categorySlug?: string | null;
  subcategorySlug?: string | null;
};

/**
 * Built-ins and templates that could fit this record. Explicit selection is not
 * required for listing; taxonomy memberships and kind all contribute. Changing
 * tags or secondary categories never removes a previously selected definitionId.
 */
export function listPlausibleWorldProfileDefinitions(input: {
  fields: Readonly<Record<string, unknown>>;
  profile?: WorldProfile | null;
  templates?: readonly WorldProfileTemplateInput[];
  recordProjectId?: string;
  categorySlugs?: readonly string[];
}): WorldProfileDefinition[] {
  const available = listAvailableWorldProfileDefinitions(input.templates ?? []);
  const byId = new Map(available.map((item) => [item.id, item]));
  const out: WorldProfileDefinition[] = [];
  const seen = new Set<string>();
  const push = (definition: WorldProfileDefinition | null | undefined) => {
    if (!definition || seen.has(definition.id)) return;
    seen.add(definition.id);
    out.push(definition);
  };

  const explicitId = input.profile?.definitionId ?? null;
  if (explicitId) {
    push(byId.get(explicitId) ?? getBuiltinWorldProfileDefinition(explicitId));
  }

  const kind = worldbuildingKindRaw(input.fields);
  if (kind && input.recordProjectId && input.templates?.length) {
    const home = input.templates.find((t) => t.projectId === input.recordProjectId && t.kind === kind);
    if (home) push(definitionFromKindTemplate(home));
    else {
      const any = input.templates.find((t) => t.kind === kind);
      if (any) push(definitionFromKindTemplate(any));
    }
  }

  const known = worldbuildingKindFromFields(input.fields);
  if (known) push(getBuiltinWorldProfileDefinition(`builtin:${known}`));

  const categories = input.categorySlugs?.length
    ? input.categorySlugs
    : [];
  for (const slug of categories) {
    if (!isWorldProfileCategoryId(slug)) continue;
    push(byId.get(`category:${slug}`) ?? getBuiltinWorldProfileDefinition(`category:${slug}`));
  }

  return out;
}

/**
 * Resolve the profile definition for a record.
 * 1. Explicit `worldProfile.definitionId` (sticky across taxonomy edits).
 * 2. Home-project custom template for the record kind.
 * 3. Single plausible built-in (kind or primary category).
 * When several built-ins are plausible and nothing is selected, return null so
 * the author can choose — never auto-switch on read or tag changes.
 */
export function resolveWorldProfileDefinition(input: {
  fields: Readonly<Record<string, unknown>>;
  profile?: WorldProfile | null;
  templates?: readonly WorldProfileTemplateInput[];
  recordProjectId?: string;
  categorySlug?: string | null;
  categorySlugs?: readonly string[];
}): WorldProfileDefinition | null {
  const available = listAvailableWorldProfileDefinitions(input.templates ?? []);
  const definitionId = input.profile?.definitionId ?? null;
  if (definitionId) {
    const found = available.find((d) => d.id === definitionId) ?? getBuiltinWorldProfileDefinition(definitionId);
    if (found) return found;
  }

  const kind = worldbuildingKindRaw(input.fields);
  if (kind && input.recordProjectId && input.templates?.length) {
    const home = input.templates.find((t) => t.projectId === input.recordProjectId && t.kind === kind);
    if (home) return definitionFromKindTemplate(home);
    const any = input.templates.find((t) => t.kind === kind);
    if (any) return definitionFromKindTemplate(any);
  }

  const categorySlugs = [
    ...(input.categorySlugs ?? []),
    ...(input.categorySlug ? [input.categorySlug] : []),
  ];
  const plausible = listPlausibleWorldProfileDefinitions({
    fields: input.fields,
    profile: null,
    templates: input.templates,
    recordProjectId: input.recordProjectId,
    categorySlugs,
  });

  // Without an explicit choice: auto-pick only when exactly one candidate remains.
  if (plausible.length === 1) return plausible[0]!;
  return null;
}

function calendarLooksValid(value: WorldProfileCalendarDate): boolean {
  if (value.freeText?.trim()) return true;
  return value.year != null || value.monthPosition != null || value.day != null || value.eraId != null;
}

/** Shared across cities_and_settlements and regions; each record stores its own value. */
export const POPULATION_ESTIMATE_FIELD: WorldProfileFieldDef = {
  key: "populationEstimate",
  label: "Population estimate",
  description: "Qualified headcount. Leave blank for unknown; enter 0 for a documented zero.",
  type: "quantity",
  storage: "profile",
  optional: true,
  quantityConfig: {
    allowUnit: false,
    integerOnly: true,
    allowQualifiers: true,
  },
};

const AREA_UNIT_SUGGESTIONS = ["sq mi", "km²", "acres", "hectares", "leagues²"] as const;
const LENGTH_UNIT_SUGGESTIONS = ["miles", "km", "leagues"] as const;
const TIME_UNIT_SUGGESTIONS = ["minutes", "hours", "days"] as const;

export const WORLD_SUBCATEGORY_SECTIONS: readonly WorldSubcategorySectionDef[] = [
  {
    id: "geography:cities_and_settlements",
    categoryId: "geography",
    subcategoryId: "cities_and_settlements",
    label: "Cities and settlements",
    description: "Population and industries for towns, cities, and villages.",
    fields: [
      POPULATION_ESTIMATE_FIELD,
      profileField(
        "principalIndustries",
        "Principal industries",
        "ordered_list",
        "Main trades and industries, one per line.",
      ),
    ],
  },
  {
    id: "geography:regions",
    categoryId: "geography",
    subcategoryId: "regions",
    label: "Regions",
    description: "Population and land area for provinces, biomes, and named areas.",
    fields: [
      POPULATION_ESTIMATE_FIELD,
      {
        key: "landArea",
        label: "Land area",
        description: "Qualified area with a unit. Leave blank for unknown; enter 0 for a documented zero.",
        type: "quantity",
        storage: "profile",
        optional: true,
        quantityConfig: {
          allowUnit: true,
          unitSuggestions: AREA_UNIT_SUGGESTIONS,
          allowQualifiers: true,
        },
      },
    ],
  },
  {
    id: "geography:waterways",
    categoryId: "geography",
    subcategoryId: "waterways",
    label: "Waterways",
    description: "Length, source, outlet, and navigable stretches for rivers, seas, and coasts.",
    fields: [
      {
        key: "length",
        label: "Length",
        description: "Qualified length with a unit. Leave blank for unknown; enter 0 for a documented zero.",
        type: "quantity",
        storage: "profile",
        optional: true,
        quantityConfig: {
          allowUnit: true,
          unitSuggestions: LENGTH_UNIT_SUGGESTIONS,
          allowQualifiers: true,
        },
      },
      profileField(
        "waterwaySource",
        "Source",
        "short_text",
        "Headwaters or origin (text). Distinct from magic-system Source.",
      ),
      {
        key: "outlet",
        label: "Outlet",
        description:
          "Where the waterway flows. Prefer a Place relationship (flows into) when the outlet is a known record.",
        type: "short_text",
        storage: "profile",
        optional: true,
        placeholder: "Free text, or use Flows into for a known place",
      },
      profileField(
        "navigableStretches",
        "Navigable stretches",
        "long_text",
        "Which reaches are navigable and under what conditions.",
      ),
    ],
  },
  {
    id: "organizations:guilds",
    categoryId: "organizations",
    subcategoryId: "guilds",
    label: "Guilds",
    description: "Admission, apprenticeship, and credentials. Membership stays on the Organizations profile.",
    fields: [
      {
        ...profileField(
          "admissionRequirements",
          "Admission requirements",
          "long_text",
          "What a person must do or bring to be admitted. Distinct from Membership.",
        ),
        continuity: "descriptive",
      },
      {
        ...profileField(
          "apprenticeshipStages",
          "Apprenticeship stages",
          "ordered_list",
          "Stages in the order an apprentice proceeds. One stage per line.",
        ),
        continuity: "descriptive",
      },
      {
        ...profileField(
          "credentialsIssued",
          "Credentials issued",
          "ordered_list",
          "Credentials the guild grants. One credential per line.",
        ),
        continuity: "descriptive",
      },
    ],
  },
  {
    id: "religion:rituals",
    categoryId: "religion",
    subcategoryId: "rituals",
    label: "Rituals",
    description: "Occasion, roles, ordered steps, and variations for one rite. General rite notes stay on Rituals in the Religion profile.",
    fields: [
      {
        ...profileField(
          "ritualOccasion",
          "Ritual occasion",
          "short_text",
          "When this rite is held.",
        ),
        continuity: "descriptive",
      },
      {
        ...profileField(
          "participantRoles",
          "Participant roles",
          "ordered_list",
          "Roles people take in the rite. One role per line.",
        ),
        continuity: "descriptive",
      },
      {
        ...profileField(
          "ritualSteps",
          "Ritual steps",
          "ordered_list",
          "Steps in the order they are performed. One step per line.",
        ),
        continuity: "descriptive",
      },
      {
        ...profileField(
          "ritualVariations",
          "Ritual variations",
          "long_text",
          "Accepted differences in how the rite is performed.",
        ),
        continuity: "descriptive",
      },
    ],
  },
  {
    id: "languages:dialects",
    categoryId: "languages",
    subcategoryId: "dialects",
    label: "Dialects",
    description: "Parent language, sound changes, expressions, and glossed examples.",
    fields: [
      {
        key: "parentLanguage",
        label: "Parent language",
        description:
          "Language this dialect comes from. Stored as a Living World Profile record reference. Language records are not Place or Record relationship endpoints.",
        type: "record_ref",
        storage: "profile",
        optional: true,
        placeholder: "Record id of the parent language",
      },
      {
        ...profileField(
          "regionalSoundChanges",
          "Regional sound changes",
          "long_text",
          "Sound changes that mark this dialect.",
        ),
        continuity: "descriptive",
      },
      {
        ...profileField(
          "distinctiveExpressions",
          "Distinctive expressions",
          "ordered_list",
          "Phrases that mark the dialect. One expression per line.",
        ),
        continuity: "descriptive",
      },
      {
        ...profileField(
          "exampleLines",
          "Example lines",
          "glossed_lines",
          "Sample lines, each kept with its gloss.",
        ),
        continuity: "descriptive",
      },
    ],
  },
  {
    id: "locations:buildings",
    categoryId: "locations",
    subcategoryId: "buildings",
    label: "Buildings",
    description:
      "Entrances and exits, and where each one leads. Layout, access, uses, atmosphere, and distinctive features stay on the Locations profile. Containment stays a Part of place relationship.",
    fields: [
      {
        ...profileField(
          "entrances",
          "Entrances and exits",
          "glossed_lines",
          "Name each opening and where it leads. An alley, landing, or street can stay a description. Add a record id when the destination is an existing place.",
        ),
        continuity: "descriptive",
        glossedConfig: {
          lineLabel: "Entrance",
          glossLabel: "Leads to",
          addLabel: "Add entrance",
          removeLabel: "Remove entrance",
          moveUpLabel: "Move entrance up",
          moveDownLabel: "Move entrance down",
          recordLabel: "Place record id",
        },
      },
    ],
  },
  {
    id: "locations:rooms",
    categoryId: "locations",
    subcategoryId: "rooms",
    label: "Rooms",
    description:
      "Doorways and what a viewpoint can see. Layout, access, uses, atmosphere, and distinctive features stay on the Locations profile. Containment stays a Part of place relationship.",
    fields: [
      {
        ...profileField(
          "doorways",
          "Doorways and connections",
          "glossed_lines",
          "Name each doorway and where it connects. A landing or passage can stay a description. Add a record id when it opens onto an existing place.",
        ),
        continuity: "descriptive",
        glossedConfig: {
          lineLabel: "Doorway",
          glossLabel: "Connects to",
          addLabel: "Add doorway",
          removeLabel: "Remove doorway",
          moveUpLabel: "Move doorway up",
          moveDownLabel: "Move doorway down",
          recordLabel: "Place record id",
        },
      },
      {
        ...profileField(
          "sightlines",
          "Sightlines",
          "glossed_lines",
          "A viewpoint and what is visible from it.",
        ),
        continuity: "descriptive",
        glossedConfig: {
          lineLabel: "Viewpoint",
          glossLabel: "Visible",
          addLabel: "Add sightline",
          removeLabel: "Remove sightline",
          moveUpLabel: "Move sightline up",
          moveDownLabel: "Move sightline down",
        },
      },
    ],
  },
  {
    id: "magic:workings",
    categoryId: "magic",
    subcategoryId: "workings",
    label: "Workings",
    description:
      "Preconditions, observable signs, and signs of failure for one working. Source, limits, costs, exceptions, and the Workings overview stay on the Magic profile.",
    fields: [
      {
        ...profileField(
          "preconditions",
          "Preconditions",
          "long_text",
          "What must already be true for this working to take effect.",
        ),
        continuity: "descriptive",
      },
      {
        ...profileField(
          "observableSigns",
          "Observable signs",
          "long_text",
          "What someone present could see, hear, feel, or otherwise perceive when it works. Perception does not mean a character noticed or understood it.",
        ),
        continuity: "descriptive",
      },
      {
        ...profileField(
          "signsOfFailure",
          "Signs of failure",
          "long_text",
          "What someone might notice if the working fails or is interrupted.",
        ),
        continuity: "descriptive",
      },
    ],
  },
  {
    id: "objects:documents",
    categoryId: "objects",
    subcategoryId: "documents",
    label: "Documents",
    description:
      "Issuer, recipient, and what the document says. Origin, current holder, appearance (including seals, signatures, and alterations), ownership, and significance stay on the Objects profile.",
    fields: [
      {
        ...profileField(
          "issuedBy",
          "Issued by",
          "short_text",
          "The person or institution identified as the issuer. Enter a name even when no World record exists.",
        ),
      },
      {
        ...profileField(
          "issuedTo",
          "Issued to",
          "short_text",
          "The named recipient. A document may name a recipient different from its current holder.",
        ),
      },
      {
        ...profileField(
          "documentSays",
          "What the document says",
          "long_text",
          "The author's transcription or summary of its contents. An approved value establishes what the document says; establishing that the described event happened needs separate evidence.",
        ),
        continuity: "descriptive",
      },
    ],
  },
  {
    id: "technology:transportation",
    categoryId: "technology",
    subcategoryId: "transportation",
    label: "Route and service",
    description:
      "Stops in travel order, typical end-to-end journey time, and how often this service runs. Purpose, operating requirements, availability, and limitations stay on the Technology profile. A station can keep a Locations profile when Transportation is only a secondary tag.",
    fields: [
      {
        ...profileField(
          "routeStops",
          "Stops in travel order",
          "glossed_lines",
          "Stops in the order traveled. Repeat a stop for a loop. Leave the notes blank for a plain stop, or add a place record id when the stop is an existing place.",
        ),
        glossedConfig: {
          lineLabel: "Stop",
          glossLabel: "Notes (optional)",
          addLabel: "Add stop",
          removeLabel: "Remove stop",
          moveUpLabel: "Move stop up",
          moveDownLabel: "Move stop down",
          recordLabel: "Place record id",
        },
      },
      {
        key: "typicalJourneyTime",
        label: "Typical end-to-end journey time",
        description:
          "Qualified duration for the whole route. Leave blank for unknown. Does not invent times between individual stops.",
        type: "quantity",
        storage: "profile",
        optional: true,
        quantityConfig: {
          allowUnit: true,
          unitSuggestions: TIME_UNIT_SUGGESTIONS,
          allowQualifiers: true,
        },
      },
      {
        ...profileField(
          "servicePattern",
          "Service pattern",
          "short_text",
          "How often this service runs, as author guidance (for example twice on market mornings). Not a timetable calculator.",
        ),
        continuity: "descriptive",
      },
    ],
  },
  {
    id: "cultures:customs",
    categoryId: "cultures",
    subcategoryId: "customs",
    label: "Custom in practice",
    description:
      "Occasion, expected conduct, and how a breach may be read for one named custom. The Customs overview, etiquette, social structures, and regional variation stay on the Cultures profile. Use Rituals for an ordered ceremony.",
    fields: [
      {
        ...profileField(
          "occasion",
          "Occasion",
          "long_text",
          "When or where this expectation applies. Observers may disagree about the boundaries.",
        ),
        continuity: "descriptive",
      },
      {
        ...profileField(
          "expectedConduct",
          "Expected conduct",
          "long_text",
          "What someone familiar with the custom would ordinarily do. A character may knowingly break it, misunderstand it, or omit it from dialogue without that alone becoming a continuity finding.",
        ),
        continuity: "descriptive",
      },
      {
        ...profileField(
          "breachReading",
          "How a breach may be read",
          "long_text",
          "What others might infer if someone departs from it. Readings can differ among observers and do not establish the character's intent.",
        ),
        continuity: "descriptive",
      },
    ],
  },
  {
    id: "geography:nations",
    categoryId: "geography",
    subcategoryId: "nations",
    label: "Nations",
    description: "Seat, ruling organization, and official languages. Terrain and government stay on their category profiles.",
    fields: [
      profileRef("governmentSeat", "Government seat", "Citation of the seat of government."),
      profileRef("rulingOrganization", "Ruling organization", "Citation of the ruling body."),
      profileRefs("officialLanguages", "Official languages", "Citations of official languages."),
    ],
  },
  {
    id: "geography:landforms",
    categoryId: "geography",
    subcategoryId: "landforms",
    label: "Landforms",
    description: "Kind, extent, and access for mountains, deserts, islands, and similar.",
    fields: [
      profileField("landformKind", "Landform kind", "short_text", "Author wording for the landform."),
      profileQuantity("landformExtent", "Extent", "Qualified extent with a unit. Leave blank for unknown.", {
        allowUnit: true,
        unitSuggestions: AREA_UNIT_SUGGESTIONS,
        allowQualifiers: true,
      }),
      profileField("landformAccess", "Access notes", "long_text", "How the landform can be reached or crossed."),
    ],
  },
  {
    id: "geography:ecosystems",
    categoryId: "geography",
    subcategoryId: "ecosystems",
    label: "Ecosystems",
    description: "Dominant life and seasonal change. Habitat notes on Peoples stay separate.",
    fields: [
      profileField("dominantLife", "Dominant life", "long_text", "Plants, animals, or other life that characterize the zone."),
      profileField("seasonalChange", "Seasonal change", "long_text", "How the ecosystem changes through the year."),
    ],
  },
  {
    id: "geography:worlds",
    categoryId: "geography",
    subcategoryId: "worlds",
    label: "Worlds",
    description: "Cosmology and calendar notes for a named world. Story-calendar definitions stay on the calendar tools.",
    fields: [
      profileField("cosmologyNotes", "Cosmology notes", "long_text", "How this world sits in a larger cosmology, if that matters."),
      profileField("calendarNotes", "Calendar notes", "long_text", "Author notes about local timekeeping."),
    ],
  },
  {
    id: "geography:districts",
    categoryId: "geography",
    subcategoryId: "districts",
    label: "Districts",
    description: "Character of a neighborhood or quarter. Settlement population stays on Cities and settlements.",
    fields: [
      profileField("districtCharacter", "District character", "long_text", "What marks this district apart."),
    ],
  },
  {
    id: "locations:landmarks",
    categoryId: "locations",
    subcategoryId: "landmarks",
    label: "Landmarks",
    description: "Visibility and local name. Layout and distinctive features stay on the Locations profile.",
    fields: [
      profileField("landmarkVisibility", "Visibility", "long_text", "From where the landmark can be seen or recognized."),
      profileField("localName", "Local name", "short_text", "A local or older name, if different from the record title."),
    ],
  },
  {
    id: "locations:venues",
    categoryId: "locations",
    subcategoryId: "venues",
    label: "Venues",
    description: "Capacity and typical use for a public gathering place.",
    fields: [
      profileQuantity("venueCapacity", "Capacity", "Qualified capacity. Leave blank for unknown; enter 0 for a documented zero.", {
        allowUnit: false,
        integerOnly: true,
        allowQualifiers: true,
      }),
      profileField("typicalUse", "Typical use", "long_text", "What usually happens here."),
    ],
  },
  {
    id: "locations:sacred_sites",
    categoryId: "locations",
    subcategoryId: "sacred_sites",
    label: "Sacred sites",
    description: "Associated faith and observances. A sacred site that is also a place stays a Locations record.",
    fields: [
      profileRef("associatedFaith", "Associated faith", "Citation of the related religion record."),
      profileField("observances", "Observances", "long_text", "What is practiced at this site."),
    ],
  },
  {
    id: "locations:infrastructure_sites",
    categoryId: "locations",
    subcategoryId: "infrastructure_sites",
    label: "Infrastructure sites",
    description: "Kind, served places, and operating organization. Built sites stay Locations.",
    fields: [
      profileField("infrastructureKind", "Infrastructure kind", "short_text", "Port, road, bridge, or other works."),
      profileRefs("servedPlaces", "Served places", "Citations of places this site serves."),
      profileRef("operatingOrganization", "Operating organization", "Citation of the operator."),
    ],
  },
  {
    id: "organizations:government",
    categoryId: "organizations",
    subcategoryId: "government",
    label: "Government",
    description: "Jurisdiction places and succession. Goal and leadership stay on the Organizations profile.",
    fields: [
      profileRefs("jurisdictionPlaces", "Jurisdiction places", "Citations of places under this government."),
      profileField("succession", "Succession", "long_text", "How authority passes."),
    ],
  },
  {
    id: "organizations:military",
    categoryId: "organizations",
    subcategoryId: "military",
    label: "Military",
    description: "Strength estimate and doctrine.",
    fields: [
      profileQuantity("strengthEstimate", "Strength estimate", "Qualified headcount. Leave blank for unknown; enter 0 for a documented zero.", {
        allowUnit: false,
        integerOnly: true,
        allowQualifiers: true,
      }),
      profileField("doctrine", "Doctrine", "long_text", "How the force prefers to act."),
    ],
  },
  {
    id: "organizations:institutions",
    categoryId: "organizations",
    subcategoryId: "institutions",
    label: "Institutions",
    description: "Charter and services. Law institutions stay a Law subcategory.",
    fields: [
      profileField("charter", "Charter", "long_text", "Founding charge or mandate."),
      profileField("institutionServices", "Services", "ordered_list", "Services the institution provides. One per line."),
    ],
  },
  {
    id: "organizations:criminal_groups",
    categoryId: "organizations",
    subcategoryId: "criminal_groups",
    label: "Criminal groups",
    description: "Territory and methods.",
    fields: [
      profileField("territory", "Territory", "long_text", "Where the group operates."),
      profileField("methods", "Methods", "long_text", "How the group works."),
    ],
  },
  {
    id: "organizations:associations",
    categoryId: "organizations",
    subcategoryId: "associations",
    label: "Associations",
    description: "Purpose notes for clubs, cabals, and loose groups.",
    fields: [profileField("purposeNotes", "Purpose notes", "long_text", "What the association is for.")],
  },
  {
    id: "cultures:traditions",
    categoryId: "cultures",
    subcategoryId: "traditions",
    label: "Traditions",
    description: "Occasion, practice, and variation for a named tradition. Everyday customs stay on Customs.",
    fields: [
      {
        ...profileField("traditionOccasion", "Tradition occasion", "long_text", "When or where the tradition applies."),
        continuity: "descriptive",
      },
      {
        ...profileField("traditionPractice", "Practice", "long_text", "What people ordinarily do."),
        continuity: "descriptive",
      },
      {
        ...profileField("traditionVariation", "Variation", "long_text", "Accepted differences in how it is kept."),
        continuity: "descriptive",
      },
    ],
  },
  {
    id: "cultures:clothing",
    categoryId: "cultures",
    subcategoryId: "clothing",
    label: "Clothing",
    description: "Garments, materials, and status markers.",
    fields: [
      profileField("garments", "Garments", "long_text", "Typical dress."),
      profileField("clothingMaterials", "Materials", "long_text", "Cloth, hide, metal, or other materials."),
      profileField("statusMarkers", "Status markers", "long_text", "Dress that signals rank, office, or belonging."),
    ],
  },
  {
    id: "cultures:cuisine",
    categoryId: "cultures",
    subcategoryId: "cuisine",
    label: "Cuisine",
    description: "Staples, taboos, and hospitality.",
    fields: [
      profileField("staples", "Staples", "long_text", "Everyday food and drink."),
      profileField("foodTaboos", "Food taboos", "long_text", "Foods or practices that are forbidden or avoided."),
      profileField("hospitality", "Hospitality", "long_text", "How guests are fed and received."),
    ],
  },
  {
    id: "cultures:arts",
    categoryId: "cultures",
    subcategoryId: "arts",
    label: "Arts",
    description: "Forms, patrons, and occasions.",
    fields: [
      profileField("artForms", "Art forms", "long_text", "Music, visual arts, performance, and related forms."),
      profileField("patrons", "Patrons", "long_text", "Who supports the arts."),
      profileField("artOccasions", "Occasions", "long_text", "When the arts are practiced or shown."),
    ],
  },
  {
    id: "cultures:social_structures",
    categoryId: "cultures",
    subcategoryId: "social_structures",
    label: "Social structures",
    description: "Ranks, mobility, and kinship. The category Social structures overview stays on the Cultures profile.",
    fields: [
      profileField("ranks", "Ranks", "long_text", "Named ranks or classes, in the author's wording."),
      profileField("mobility", "Mobility", "long_text", "How people can change standing."),
      profileField("kinship", "Kinship", "long_text", "Family and belonging. No single kinship model is required."),
    ],
  },
  {
    id: "peoples:species",
    categoryId: "peoples",
    subcategoryId: "species",
    label: "Species",
    description: "Range and wild or domestic status. Creatures stay under Peoples / Species.",
    fields: [
      profileField("speciesRange", "Range", "long_text", "Where this species is found."),
      profileField("wildOrDomestic", "Wild or domestic", "short_text", "Author wording for wild, domestic, or mixed status."),
    ],
  },
  {
    id: "peoples:ancestry",
    categoryId: "peoples",
    subcategoryId: "ancestry",
    label: "Ancestry",
    description: "Lineage claims. The Ancestry overview stays on the Peoples profile.",
    fields: [profileField("lineageClaims", "Lineage claims", "long_text", "Claimed descent or origin stories.")],
  },
  {
    id: "peoples:lineages",
    categoryId: "peoples",
    subcategoryId: "lineages",
    label: "Lineages",
    description: "Founding figure and seat of a named line.",
    fields: [
      profileRef("foundingFigure", "Founding figure", "Citation of a character or historical figure, when a record exists."),
      profileRef("lineageSeat", "Seat", "Citation of the lineage seat."),
    ],
  },
  {
    id: "peoples:physiology",
    categoryId: "peoples",
    subcategoryId: "physiology",
    label: "Physiology",
    description: "Bodily adaptations. The Physiology overview stays on the Peoples profile.",
    fields: [profileField("bodilyAdaptations", "Bodily adaptations", "long_text", "Adaptations of body, sense, or biology.")],
  },
  {
    id: "magic:abilities",
    categoryId: "magic",
    subcategoryId: "abilities",
    label: "Abilities",
    description: "Who can use an ability, its tell, and cost notes. Source and limits stay on the Magic profile.",
    fields: [
      profileField("whoCanUse", "Who can use", "long_text", "Who can use this ability."),
      {
        ...profileField("abilityTell", "Tell", "long_text", "What someone present might notice."),
        continuity: "descriptive",
      },
      profileField("costNotes", "Cost notes", "long_text", "Cost of this ability. Category Costs stay on the Magic profile."),
    ],
  },
  {
    id: "magic:rules",
    categoryId: "magic",
    subcategoryId: "rules",
    label: "Rules",
    description: "A stated rule and its scope.",
    fields: [
      profileField("ruleStatement", "Rule statement", "long_text", "The rule in the author's words."),
      profileField("ruleScope", "Scope", "long_text", "Where or to whom the rule applies."),
    ],
  },
  {
    id: "magic:magical_artifacts",
    categoryId: "magic",
    subcategoryId: "magical_artifacts",
    label: "Magical artifacts",
    description: "Enchantment notes. Object appearance and ownership stay on the Objects profile when that membership is also used.",
    fields: [profileField("enchantmentNotes", "Enchantment notes", "long_text", "How the artifact is enchanted or constrained.")],
  },
  {
    id: "economy:professions",
    categoryId: "economy",
    subcategoryId: "professions",
    label: "Professions",
    description: "Duties, training, tools, and standing. The Professions overview stays on the Economy profile.",
    fields: [
      profileField("typicalDuties", "Typical duties", "long_text", "What the work usually involves."),
      profileField("requiredSkills", "Required skills", "ordered_list", "Skills or knowledge. One per line."),
      profileRefs("toolsOrGear", "Tools or gear", "Citations of object records when they exist."),
      profileField("trainingPath", "Training path", "long_text", "How someone learns the work."),
      profileField("socialStanding", "Social standing", "long_text", "How the work is regarded."),
      profileRefs("associatedOrganizations", "Associated organizations", "Citations of guilds or employers."),
      profileField("compensation", "Compensation", "long_text", "Pay, barter, or other return. Genre-neutral."),
    ],
  },
  {
    id: "objects:artifacts",
    categoryId: "objects",
    subcategoryId: "artifacts",
    label: "Artifacts",
    description: "Uniqueness and powers or uses. Appearance and significance stay on the Objects profile.",
    fields: [
      profileField("uniqueness", "Uniqueness", "short_text", "Whether the item is unique, rare, or one of a kind."),
      profileField("powersOrUses", "Powers or uses", "long_text", "What the artifact can do."),
    ],
  },
  {
    id: "objects:possessions",
    categoryId: "objects",
    subcategoryId: "possessions",
    label: "Possessions",
    description: "Personal notes. Holder and ownership stay on the Objects profile.",
    fields: [profileField("possessionNotes", "Possession notes", "long_text", "Why this belonging matters to its holder.")],
  },
  {
    id: "objects:equipment",
    categoryId: "objects",
    subcategoryId: "equipment",
    label: "Equipment",
    description: "Wearer or user, and maintenance.",
    fields: [
      profileRef("wearerOrUser", "Wearer or user", "Citation of the person or group that uses it."),
      profileField("equipmentMaintenance", "Maintenance", "long_text", "Care and repair."),
    ],
  },
  {
    id: "history:eras",
    categoryId: "history",
    subcategoryId: "eras",
    label: "Eras",
    description: "Start, end, and defining traits. Undated current values are not earlier story truth.",
    fields: [
      profileDate("startDate", "Start date", "Story-calendar date or freeform date text."),
      profileDate("endDate", "End date", "Story-calendar date or freeform date text."),
      profileField("definingTraits", "Defining traits", "long_text", "What marks the era."),
    ],
  },
  {
    id: "history:historical_events",
    categoryId: "history",
    subcategoryId: "historical_events",
    label: "Historical events",
    description: "Course of the event. Date, participants, causes, and consequences stay on the History profile.",
    fields: [profileField("eventCourse", "Course", "long_text", "What happened, in the author's wording.")],
  },
  {
    id: "history:conflicts",
    categoryId: "history",
    subcategoryId: "conflicts",
    label: "Conflicts",
    description: "Belligerents and outcome.",
    fields: [
      profileRefs("belligerents", "Belligerents", "Citations of parties to the conflict."),
      profileField("conflictOutcome", "Outcome", "long_text", "How the conflict ended, if it has."),
    ],
  },
  {
    id: "history:treaties",
    categoryId: "history",
    subcategoryId: "treaties",
    label: "Treaties",
    description: "Parties and terms.",
    fields: [
      profileRefs("treatyParties", "Parties", "Citations of parties to the treaty."),
      profileField("treatyTerms", "Terms", "long_text", "What the treaty requires or grants."),
    ],
  },
  {
    id: "history:historical_figures",
    categoryId: "history",
    subcategoryId: "historical_figures",
    label: "Historical figures",
    description: "Citation of the person. Character psychology stays on the character dossier.",
    fields: [
      profileRef("subjectCharacter", "Subject character", "Citation of the character dossier, when one exists."),
    ],
  },
  {
    id: "religion:denominations",
    categoryId: "religion",
    subcategoryId: "denominations",
    label: "Denominations",
    description: "Parent faith. Denomination notes stay on the Religion profile.",
    fields: [profileRef("parentFaith", "Parent faith", "Citation of the parent religion record.")],
  },
  {
    id: "religion:deities",
    categoryId: "religion",
    subcategoryId: "deities",
    label: "Deities",
    description: "Domains and symbols.",
    fields: [
      profileField("deityDomains", "Domains", "ordered_list", "Domains or concerns. One per line."),
      profileField("deitySymbols", "Symbols", "long_text", "Signs, animals, colors, or other symbols."),
    ],
  },
  {
    id: "religion:sacred_places",
    categoryId: "religion",
    subcategoryId: "sacred_places",
    label: "Sacred places",
    description: "Citation of the site. A place record stays a Locations record.",
    fields: [profileRef("sacredSite", "Site", "Citation of the place record.")],
  },
  {
    id: "religion:beliefs",
    categoryId: "religion",
    subcategoryId: "beliefs",
    label: "Beliefs",
    description: "Cosmology notes. The Beliefs overview stays on the Religion profile.",
    fields: [profileField("faithCosmology", "Cosmology", "long_text", "Cosmology or metaphysical claims.")],
  },
  {
    id: "religion:faiths",
    categoryId: "religion",
    subcategoryId: "faiths",
    label: "Faiths",
    description: "Public identity of the faith. Central belief stays on the flat Focus field.",
    fields: [profileField("faithIdentity", "Faith identity", "long_text", "How the faith names and presents itself.")],
  },
  {
    id: "languages:languages",
    categoryId: "languages",
    subcategoryId: "languages",
    label: "Languages",
    description: "Family notes. Speakers and writing stay on the Language profile. Dialects keep Parent language.",
    fields: [profileField("languageFamily", "Language family", "short_text", "Author wording for a family or grouping.")],
  },
  {
    id: "technology:communications",
    categoryId: "technology",
    subcategoryId: "communications",
    label: "Communications",
    description: "Means and reach. Purpose and limitations stay on the Technology profile.",
    fields: [
      profileField("communicationMeans", "Means", "long_text", "How messages or signals travel."),
      profileField("communicationReach", "Reach", "long_text", "How far or to whom communication extends."),
    ],
  },
  {
    id: "technology:infrastructure",
    categoryId: "technology",
    subcategoryId: "infrastructure",
    label: "Infrastructure",
    description: "Network extent and served places. Built sites stay Locations / Infrastructure sites.",
    fields: [
      profileField("networkExtent", "Network extent", "long_text", "How far the system reaches."),
      profileRefs("networkServedPlaces", "Served places", "Citations of places the network serves."),
    ],
  },
  {
    id: "technology:engineering",
    categoryId: "technology",
    subcategoryId: "engineering",
    label: "Engineering",
    description: "Engineering notes. Operating requirements stay on the Technology profile.",
    fields: [profileField("engineeringNotes", "Engineering notes", "long_text", "Construction, mechanism, or design notes.")],
  },
  {
    id: "technology:crafts",
    categoryId: "technology",
    subcategoryId: "crafts",
    label: "Crafts",
    description: "Craft methods.",
    fields: [profileField("craftMethods", "Craft methods", "long_text", "How the craft is practiced.")],
  },
  {
    id: "law:legislation",
    categoryId: "law",
    subcategoryId: "legislation",
    label: "Legislation",
    description: "Citation. Provisions stay on the Law profile.",
    fields: [profileField("lawCitation", "Citation", "short_text", "How the law is cited or numbered.")],
  },
  {
    id: "law:institutions",
    categoryId: "law",
    subcategoryId: "institutions",
    label: "Legal institutions",
    description: "Court seat. Organization institutions stay under Organizations.",
    fields: [profileRef("courtSeat", "Court seat", "Citation of the place where the institution sits.")],
  },
  {
    id: "law:rights",
    categoryId: "law",
    subcategoryId: "rights",
    label: "Rights",
    description: "Who holds the right.",
    fields: [profileField("rightsHolders", "Rights holders", "long_text", "Who holds or claims the right.")],
  },
  {
    id: "law:jurisdiction",
    categoryId: "law",
    subcategoryId: "jurisdiction",
    label: "Jurisdiction",
    description: "Places of jurisdiction. The Jurisdiction overview stays on the Law profile.",
    fields: [profileRefs("lawPlaces", "Places", "Citations of places where the law applies.")],
  },
  {
    id: "law:enforcement",
    categoryId: "law",
    subcategoryId: "enforcement",
    label: "Enforcement",
    description: "Enforcement practice. The Enforcement overview stays on the Law profile.",
    fields: [profileField("enforcementPractice", "Enforcement practice", "long_text", "How enforcement is carried out.")],
  },
];

const SUBCATEGORY_SECTION_BY_ID = new Map(WORLD_SUBCATEGORY_SECTIONS.map((section) => [section.id, section]));

const DESCRIPTIVE_SUBCATEGORY_FIELD_KEYS = new Set(
  WORLD_SUBCATEGORY_SECTIONS.flatMap((section) =>
    section.fields.filter((field) => field.continuity === "descriptive").map((field) => field.key),
  ),
);

/** Prose and sample utterances. Structuring them does not make them contradiction rules. */
export function isDescriptiveSubcategoryField(fieldKey: string): boolean {
  return DESCRIPTIVE_SUBCATEGORY_FIELD_KEYS.has(fieldKey);
}

export function getSubcategorySection(id: string): WorldSubcategorySectionDef | null {
  return SUBCATEGORY_SECTION_BY_ID.get(id) ?? null;
}

export function listAllSubcategorySections(): readonly WorldSubcategorySectionDef[] {
  return WORLD_SUBCATEGORY_SECTIONS;
}

/** Sections suggested by primary/secondary taxonomy placements (read-only suggestions). */
export function listSubcategorySectionsForTaxonomy(input: {
  primary?: { category: string; subcategory?: string | null } | null;
  secondary?: readonly { category: string; subcategory?: string | null }[];
}): WorldSubcategorySectionDef[] {
  const keys = new Set<string>();
  const placements = [
    ...(input.primary ? [input.primary] : []),
    ...(input.secondary ?? []),
  ];
  for (const placement of placements) {
    if (!placement.subcategory) continue;
    keys.add(`${placement.category}:${placement.subcategory}`);
  }
  return WORLD_SUBCATEGORY_SECTIONS.filter((section) => keys.has(section.id));
}

function sectionHasStoredValues(section: WorldSubcategorySectionDef, profile: WorldProfile): boolean {
  for (const field of section.fields) {
    const value = profile.values[field.key];
    if (value !== undefined && value !== null && value !== "") return true;
    const historyHit = profile.fieldHistory.some(
      (change) =>
        change.fieldPath === `values.${field.key}` ||
        change.fieldPath === field.key ||
        change.fieldPath.endsWith(`.${field.key}`),
    );
    if (historyHit) return true;
  }
  return false;
}

/**
 * Sections that stay discoverable: enabled on the profile, or carrying saved
 * values / fieldHistory even after taxonomy no longer matches.
 */
export function listSubcategorySectionsWithStoredValues(profile: WorldProfile): WorldSubcategorySectionDef[] {
  const enabled = new Set(profile.enabledSections);
  const out: WorldSubcategorySectionDef[] = [];
  const seen = new Set<string>();
  for (const section of WORLD_SUBCATEGORY_SECTIONS) {
    if (seen.has(section.id)) continue;
    if (enabled.has(section.id) || sectionHasStoredValues(section, profile)) {
      seen.add(section.id);
      out.push(section);
    }
  }
  return out;
}

function validateFieldValue(
  field: WorldProfileFieldDef,
  raw: unknown,
  path: string,
  problems: WorldProfileProblem[],
): void {
  if (raw === undefined || raw === null || raw === "") {
    if (field.optional === false) {
      problems.push({ path, message: `${field.label} is required.` });
    }
    return;
  }
  const value = readWorldProfileFieldValue(raw);
  if (value === null && raw !== null) {
    problems.push({ path, message: `${field.label} has an unsupported value shape.` });
    return;
  }
  switch (field.type) {
    case "short_text":
    case "long_text":
    case "select":
      // Outlet may store a Place record ref from flows_into reuse, or free text.
      if (
        field.key === "outlet" &&
        value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        "recordId" in value
      ) {
        break;
      }
      if (typeof value !== "string") {
        problems.push({ path, message: `${field.label} must be text.` });
      } else if (field.type === "select" && field.options?.length && !field.options.some((o) => o.id === value)) {
        problems.push({ path, message: `${field.label} must be one of the allowed options.` });
      }
      break;
    case "number":
      if (typeof value !== "number") problems.push({ path, message: `${field.label} must be a number.` });
      break;
    case "boolean":
      if (typeof value !== "boolean") problems.push({ path, message: `${field.label} must be true or false.` });
      break;
    case "glossed_lines":
      if (typeof value === "string") break;
      if (Array.isArray(value) && value.length === 0) break;
      if (
        !Array.isArray(value) ||
        value.some(
          (item) =>
            !item ||
            typeof item !== "object" ||
            Array.isArray(item) ||
            typeof (item as { line?: unknown }).line !== "string" ||
            typeof (item as { gloss?: unknown }).gloss !== "string",
        )
      ) {
        problems.push({ path, message: `${field.label} must be example lines paired with glosses.` });
      }
      break;
    case "multi_select":
    case "ordered_list":
    case "record_refs":
      if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
        problems.push({ path, message: `${field.label} must be a list of strings.` });
      } else if (
        field.type === "multi_select" &&
        field.options?.length &&
        value.some((item) => !field.options!.some((o) => o.id === item))
      ) {
        problems.push({ path, message: `${field.label} contains an unknown option.` });
      }
      break;
    case "record_ref":
      if (typeof value === "string") break;
      if (!value || typeof value !== "object" || Array.isArray(value) || !("recordId" in value)) {
        problems.push({ path, message: `${field.label} must reference a record.` });
      }
      break;
    case "calendar_date":
      if (
        !value ||
        typeof value !== "object" ||
        Array.isArray(value) ||
        "recordId" in value ||
        "amount" in value
      ) {
        problems.push({ path, message: `${field.label} must be a calendar date.` });
      } else if (!calendarLooksValid(value as WorldProfileCalendarDate)) {
        problems.push({ path, message: `${field.label} needs a date or free-text date.` });
      }
      break;
    case "quantity":
      if (
        !value ||
        typeof value !== "object" ||
        Array.isArray(value) ||
        !("amount" in value) ||
        typeof (value as { amount: unknown }).amount !== "number" ||
        !Number.isFinite((value as { amount: number }).amount)
      ) {
        problems.push({ path, message: `${field.label} must be a quantity with a finite amount.` });
      } else if (
        field.quantityConfig?.integerOnly &&
        !Number.isInteger((value as { amount: number }).amount)
      ) {
        problems.push({ path, message: `${field.label} must be a whole number.` });
      }
      break;
    default:
      break;
  }
}

export function validateProfileValuesAgainstDefinition(
  definition: WorldProfileDefinition,
  profile: WorldProfile,
  flatFields: Readonly<Record<string, unknown>>,
): WorldProfileProblem[] {
  const problems: WorldProfileProblem[] = [];
  for (const field of definition.fields) {
    const raw = field.storage === "flat" ? flatFields[field.key] : profile.values[field.key];
    validateFieldValue(field, raw, field.key, problems);
  }
  for (const collection of definition.collections) {
    const items = profile.collections[collection.key] ?? [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i]!;
      for (const field of collection.fields) {
        const raw = item.fields[field.key];
        if (raw === undefined || raw === null || raw === "") continue;
        const value = readWorldProfileFieldValue(raw);
        if (value === null && raw !== null) {
          problems.push({
            path: `collections.${collection.key}[${i}].${field.key}`,
            message: `${collection.label}: ${field.label} has an unsupported value shape.`,
          });
        }
      }
    }
  }
  return problems;
}

export function validateSubcategorySectionValues(
  profile: WorldProfile,
  sectionIds: readonly string[] = profile.enabledSections,
): WorldProfileProblem[] {
  const problems: WorldProfileProblem[] = [];
  for (const id of sectionIds) {
    const section = getSubcategorySection(id);
    if (!section) continue;
    for (const field of section.fields) {
      validateFieldValue(field, profile.values[field.key], `values.${field.key}`, problems);
    }
  }
  return problems;
}

export function profileFieldValueForDisplay(
  definition: WorldProfileDefinition | null,
  key: string,
  profile: WorldProfile,
  flatFields: Readonly<Record<string, unknown>>,
): WorldProfileFieldValue {
  const field = definition?.fields.find((item) => item.key === key);
  if (field?.storage === "flat") return readWorldProfileFieldValue(flatFields[key]);
  if (key in profile.values) return profile.values[key] ?? null;
  return readWorldProfileFieldValue(flatFields[key]);
}
