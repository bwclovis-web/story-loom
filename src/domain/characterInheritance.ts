import {
  BEHAVIOR_TEXT_KEYS,
  FOUNDATION_TEXT_KEYS,
  INHERITABLE_KEYS,
  PSYCHOLOGY_TEXT_KEYS,
  VOICE_TEXT_KEYS,
  fieldMetaOf,
  inheritedTraits,
  type ArchetypeAssignment,
  type CharacterDevelopment,
  type EnneagramChoice,
  type EnneagramNumber,
  type FieldAuthorityMeta,
  type ImportanceLevel,
  type InheritableKey,
  type NarrativeRole,
  type VariantLink,
} from "@/domain/characterDevelopment";

/**
 * Field-level inheritance for identity variants. Same-identity book voice
 * layering stays in `effectiveVoice` and is applied after this resolver.
 * Knowledge, lived experience, capabilities, arcs, names, and book presence
 * never enter this eligible set.
 */

export const INHERITANCE_STATES = [
  "unset",
  "inherited",
  "local",
  "overridden",
  "intentionally_empty",
  "suppressed",
  "extended",
] as const;
export type InheritanceState = (typeof INHERITANCE_STATES)[number];

export const FIELD_INHERITANCE_STATES = [
  "inherited",
  "local",
  "overridden",
  "intentionally_empty",
  "suppressed",
  "extended",
] as const;
export type FieldInheritanceState = (typeof FIELD_INHERITANCE_STATES)[number];

export type EligibleFieldKind = "text" | "enum" | "enneagram" | "wing" | "archetypes";

export interface EligibleFieldDef {
  path: string;
  kind: EligibleFieldKind;
  group: "identity" | "psychology" | "voice" | "behavior";
}

export const ELIGIBLE_FIELD_PATHS: readonly EligibleFieldDef[] = [
  { path: "importance", kind: "enum", group: "identity" },
  { path: "narrativeRole", kind: "enum", group: "identity" },
  ...FOUNDATION_TEXT_KEYS.map((key) => ({ path: `foundation.${key}`, kind: "text" as const, group: "identity" as const })),
  { path: "archetypes", kind: "archetypes", group: "psychology" },
  ...PSYCHOLOGY_TEXT_KEYS.map((key) => ({ path: `psychology.${key}`, kind: "text" as const, group: "psychology" as const })),
  { path: "psychology.enneagram", kind: "enneagram", group: "psychology" },
  { path: "psychology.wing", kind: "wing", group: "psychology" },
  ...VOICE_TEXT_KEYS.map((key) => ({ path: `voice.${key}`, kind: "text" as const, group: "voice" as const })),
  ...BEHAVIOR_TEXT_KEYS.map((key) => ({ path: `behavior.${key}`, kind: "text" as const, group: "behavior" as const })),
];

const ELIGIBLE_PATH_SET = new Set(ELIGIBLE_FIELD_PATHS.map((item) => item.path));

export interface FieldInheritanceEntry {
  state: FieldInheritanceState;
  /** Local addition for `extended` text fields. Never written to the foundation. */
  extension?: string;
}

export interface AcceptedInheritedValue {
  value: string;
  originRecordId: string;
  originTitle: string;
}

export interface FoundationHop {
  recordId: string;
  title: string;
  profile: CharacterDevelopment;
  revision: number;
}

export interface FoundationChain {
  available: boolean;
  unavailableReason: "missing" | "trashed" | "inaccessible" | null;
  hops: FoundationHop[];
}

export interface ResolvedField {
  path: string;
  kind: EligibleFieldKind;
  group: EligibleFieldDef["group"];
  state: InheritanceState;
  localDisplay: string;
  baselineDisplay: string;
  effectiveDisplay: string;
  originRecordId: string | null;
  originTitle: string | null;
  originApproval: FieldAuthorityMeta["approval"] | null;
  localApproval: FieldAuthorityMeta["approval"];
  provenanceOrigin: string;
  pendingProtected: boolean;
  previousAcceptedDisplay: string | null;
  proposedDisplay: string | null;
}

export interface InheritanceResolution {
  mode: "none" | "legacy" | "field";
  foundationAvailable: boolean;
  foundationUnavailableReason: FoundationChain["unavailableReason"];
  fields: ResolvedField[];
  pendingProtected: ResolvedField[];
}

export function isEligibleFieldPath(path: string): boolean {
  return ELIGIBLE_PATH_SET.has(path);
}

export function usesFieldInheritance(variant: VariantLink | null | undefined): boolean {
  return !!variant && variant.fieldInheritance !== undefined;
}

export function emptyFieldInheritance(): Record<string, FieldInheritanceEntry> {
  return {};
}

export function readFieldInheritance(raw: unknown): Record<string, FieldInheritanceEntry> | undefined {
  if (raw === undefined) return undefined;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const next: Record<string, FieldInheritanceEntry> = {};
  for (const [path, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!isEligibleFieldPath(path)) continue;
    const row = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
    if (!row) continue;
    const state = FIELD_INHERITANCE_STATES.find((item) => item === row.state);
    if (!state) continue;
    const entry: FieldInheritanceEntry = { state };
    if (typeof row.extension === "string" && row.extension.trim()) entry.extension = row.extension;
    next[path] = entry;
  }
  return next;
}

export function readAcceptedInherited(raw: unknown): Record<string, AcceptedInheritedValue> | undefined {
  if (raw === undefined) return undefined;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const next: Record<string, AcceptedInheritedValue> = {};
  for (const [path, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!isEligibleFieldPath(path)) continue;
    const row = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
    if (!row || typeof row.value !== "string" || typeof row.originRecordId !== "string") continue;
    next[path] = {
      value: row.value,
      originRecordId: row.originRecordId,
      originTitle: typeof row.originTitle === "string" ? row.originTitle : row.originRecordId,
    };
  }
  return next;
}

function textValue(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

export function localFieldDisplay(profile: CharacterDevelopment, path: string): string {
  if (path === "importance") return profile.importance ?? "";
  if (path === "narrativeRole") return profile.narrativeRole ?? "";
  if (path === "archetypes") {
    return profile.archetypes.map((item) => `${item.rank}: ${item.name}`).join("; ");
  }
  if (path === "psychology.enneagram") {
    return profile.psychology.enneagram == null ? "" : String(profile.psychology.enneagram);
  }
  if (path === "psychology.wing") {
    return profile.psychology.wing == null ? "" : String(profile.psychology.wing);
  }
  const [root, key] = path.split(".");
  if (root === "foundation" && key) return textValue(profile.foundation[key as keyof typeof profile.foundation]);
  if (root === "voice" && key) return textValue(profile.voice[key as keyof typeof profile.voice]);
  if (root === "behavior" && key) return textValue(profile.behavior[key as keyof typeof profile.behavior]);
  if (root === "psychology" && key) return textValue(profile.psychology[key as keyof typeof profile.psychology]);
  return "";
}

function localHasValue(profile: CharacterDevelopment, path: string): boolean {
  if (path === "archetypes") return profile.archetypes.length > 0;
  if (path === "psychology.enneagram") return profile.psychology.enneagram != null;
  if (path === "psychology.wing") return profile.psychology.wing != null;
  if (path === "importance") return profile.importance != null;
  if (path === "narrativeRole") return profile.narrativeRole != null;
  return localFieldDisplay(profile, path).trim() !== "";
}

function fieldKind(path: string): EligibleFieldKind {
  return ELIGIBLE_FIELD_PATHS.find((item) => item.path === path)?.kind ?? "text";
}

function canExtend(path: string): boolean {
  const kind = fieldKind(path);
  return kind === "text" || kind === "archetypes";
}

function combineExtension(path: string, baseline: string, extension: string, local: string): string {
  if (fieldKind(path) === "archetypes") {
    const extra = extension.trim() || local.trim();
    if (!baseline.trim()) return extra;
    if (!extra) return baseline;
    return `${baseline}; ${extra}`;
  }
  const extra = extension.trim() || local.trim();
  if (!baseline.trim()) return extra;
  if (!extra) return baseline;
  return `${baseline}\n${extra}`;
}

function approvalFor(profile: CharacterDevelopment, path: string): FieldAuthorityMeta["approval"] {
  if (path === "archetypes") {
    if (!profile.archetypes.length) return "draft";
    return profile.archetypes.every((item) => item.approval === "approved") ? "approved" : "draft";
  }
  return fieldMetaOf(profile, path).approval;
}

function provenanceFor(profile: CharacterDevelopment, path: string): string {
  if (path === "archetypes") return profile.archetypes[0]?.provenance.origin ?? "author";
  return fieldMetaOf(profile, path).provenance.origin;
}

function isProtectedEffective(input: {
  recordProtected: boolean;
  localApproval: FieldAuthorityMeta["approval"];
  originApproval: FieldAuthorityMeta["approval"] | null;
  inheriting: boolean;
}): boolean {
  if (input.recordProtected) return true;
  if (input.localApproval === "approved") return true;
  if (input.inheriting && input.originApproval === "approved") return true;
  return false;
}

function legacyGroupKey(path: string): InheritableKey | null {
  if (path === "importance" || path === "narrativeRole" || path === "archetypes") return path;
  if (path === "psychology.enneagram") return "enneagram";
  if (path === "psychology.wing") return "wing";
  if (path.startsWith("psychology.")) {
    const key = path.slice("psychology.".length);
    if ((PSYCHOLOGY_TEXT_KEYS as readonly string[]).includes(key)) return key as InheritableKey;
  }
  if (path.startsWith("foundation.")) return "foundation";
  if (path.startsWith("voice.")) return "voice";
  if (path.startsWith("behavior.")) return "behavior";
  return null;
}

/**
 * Propose field-level states from legacy `inheritedKeys` without writing.
 * Group keys keep the current whole-group override rule in the "current"
 * column; the proposal lists each field so the author can confirm.
 */
export function proposeFieldInheritanceFromLegacy(
  profile: CharacterDevelopment,
  foundation: CharacterDevelopment | null,
): {
  current: ReturnType<typeof inheritedTraits>;
  proposed: Record<string, FieldInheritanceEntry>;
  affected: Array<{ path: string; current: string; proposed: string }>;
} {
  const variant = profile.variant;
  const current = inheritedTraits(profile, foundation);
  const proposed: Record<string, FieldInheritanceEntry> = {};
  if (!variant) return { current, proposed, affected: [] };
  for (const key of variant.inheritedKeys) {
    if (key === "foundation" || key === "voice" || key === "behavior") {
      const keys =
        key === "foundation" ? FOUNDATION_TEXT_KEYS : key === "voice" ? VOICE_TEXT_KEYS : BEHAVIOR_TEXT_KEYS;
      const groupHasLocal = keys.some((item) => localHasValue(profile, `${key}.${item}`));
      for (const item of keys) {
        const path = `${key}.${item}`;
        if (groupHasLocal && localHasValue(profile, path)) proposed[path] = { state: "overridden" };
        else if (groupHasLocal) proposed[path] = { state: "local" };
        else proposed[path] = { state: "inherited" };
      }
      continue;
    }
    const path =
      key === "enneagram" ? "psychology.enneagram" : key === "wing" ? "psychology.wing" : key === "archetypes" || key === "importance" || key === "narrativeRole" ? key : `psychology.${key}`;
    if (!isEligibleFieldPath(path) && (PSYCHOLOGY_TEXT_KEYS as readonly string[]).includes(key)) {
      // psychology keys are stored without the prefix in inheritedKeys
    }
    const resolvedPath = (INHERITABLE_KEYS as readonly string[]).includes(key) && (PSYCHOLOGY_TEXT_KEYS as readonly string[]).includes(key)
      ? `psychology.${key}`
      : path;
    if (!isEligibleFieldPath(resolvedPath)) continue;
    proposed[resolvedPath] = localHasValue(profile, resolvedPath) ? { state: "overridden" } : { state: "inherited" };
  }
  const previewProfile: CharacterDevelopment = {
    ...profile,
    variant: variant
      ? { ...variant, fieldInheritance: proposed, inheritanceMode: "field" }
      : null,
  };
  const resolved = resolveCharacterInheritance({
    recordId: "preview",
    title: "preview",
    profile: previewProfile,
    chain: foundation
      ? { available: true, unavailableReason: null, hops: [{ recordId: variant.foundationRecordId, title: "Foundation", profile: foundation, revision: 0 }] }
      : { available: false, unavailableReason: "missing", hops: [] },
    recordProtected: false,
  });
  const affected = resolved.fields
    .filter((field) => proposed[field.path])
    .map((field) => ({
      path: field.path,
      current: localFieldDisplay(profile, field.path) || current.find((trait) => trait.key === legacyGroupKey(field.path))?.value || "",
      proposed: field.effectiveDisplay,
    }));
  return { current, proposed, affected };
}

function resolveFoundationField(
  path: string,
  chain: FoundationChain,
  seen: Set<string>,
): { display: string; origin: FoundationHop | null } {
  if (!chain.available || !chain.hops.length) return { display: "", origin: null };
  const hop = chain.hops[0]!;
  if (seen.has(hop.recordId)) return { display: "", origin: null };
  seen.add(hop.recordId);
  const nested = hop.profile.variant;
  if (nested && usesFieldInheritance(nested) && chain.hops.length > 1) {
    const nestedChain: FoundationChain = { available: true, unavailableReason: null, hops: chain.hops.slice(1) };
    const nestedResolved = resolveCharacterInheritance({
      recordId: hop.recordId,
      title: hop.title,
      profile: hop.profile,
      chain: nestedChain,
      recordProtected: false,
      seen,
    });
    const field = nestedResolved.fields.find((item) => item.path === path);
    if (field && field.effectiveDisplay.trim()) {
      return {
        display: field.effectiveDisplay,
        origin: field.originRecordId
          ? chain.hops.find((item) => item.recordId === field.originRecordId) ?? hop
          : hop,
      };
    }
  }
  if (nested && !usesFieldInheritance(nested) && nested.inheritedKeys.length && chain.hops.length > 1) {
    const group = legacyGroupKey(path);
    if (group && nested.inheritedKeys.includes(group)) {
      const parent = chain.hops[1]!;
      const parentDisplay = localFieldDisplay(parent.profile, path);
      if (!localHasValue(hop.profile, path) && parentDisplay.trim()) {
        return { display: parentDisplay, origin: parent };
      }
    }
  }
  const display = localFieldDisplay(hop.profile, path);
  return { display, origin: hop };
}

export function resolveCharacterInheritance(input: {
  recordId: string;
  title: string;
  profile: CharacterDevelopment;
  chain: FoundationChain;
  recordProtected: boolean;
  seen?: Set<string>;
}): InheritanceResolution {
  const variant = input.profile.variant;
  if (!variant) {
    return {
      mode: "none",
      foundationAvailable: true,
      foundationUnavailableReason: null,
      fields: ELIGIBLE_FIELD_PATHS.map((def) => localResolved(input.profile, def, input.recordId, input.title)),
      pendingProtected: [],
    };
  }

  const mode = usesFieldInheritance(variant) ? "field" : "legacy";
  const fields: ResolvedField[] = [];
  const seen = input.seen ?? new Set<string>([input.recordId]);

  for (const def of ELIGIBLE_FIELD_PATHS) {
    const localDisplay = localFieldDisplay(input.profile, def.path);
    const localApproval = approvalFor(input.profile, def.path);
    const provenanceOrigin = provenanceFor(input.profile, def.path);
    const baseline = input.chain.available
      ? resolveFoundationField(def.path, input.chain, new Set(seen))
      : { display: "", origin: null };
    const originApproval = baseline.origin ? approvalFor(baseline.origin.profile, def.path) : null;

    let state: InheritanceState = "unset";
    if (mode === "legacy") {
      const key = legacyGroupKey(def.path);
      const opted = !!(key && variant.inheritedKeys.includes(key));
      if (!opted) state = localHasValue(input.profile, def.path) ? "local" : "unset";
      else if (key === "foundation" || key === "voice" || key === "behavior") {
        const keys = key === "foundation" ? FOUNDATION_TEXT_KEYS : key === "voice" ? VOICE_TEXT_KEYS : BEHAVIOR_TEXT_KEYS;
        const groupLocal = keys.some((item) => localHasValue(input.profile, `${key}.${item}`));
        state = groupLocal ? (localHasValue(input.profile, def.path) ? "overridden" : "local") : "inherited";
      } else {
        state = localHasValue(input.profile, def.path) ? "overridden" : "inherited";
      }
    } else {
      const entry = variant.fieldInheritance?.[def.path];
      if (!entry) state = localHasValue(input.profile, def.path) ? "local" : "unset";
      else state = entry.state === "extended" && !canExtend(def.path) ? "overridden" : entry.state;
    }

    const inheriting = state === "inherited" || state === "overridden" || state === "extended" || state === "suppressed";
    let effectiveDisplay = localDisplay;
    let originRecordId: string | null = input.recordId;
    let originTitle: string | null = input.title;

    if (!input.chain.available && inheriting && mode === "field") {
      effectiveDisplay = state === "inherited" || state === "suppressed" ? (state === "suppressed" ? "" : localDisplay) : localDisplay;
      originRecordId = localHasValue(input.profile, def.path) ? input.recordId : null;
      originTitle = originRecordId ? input.title : null;
    } else if (state === "inherited") {
      effectiveDisplay = mode === "legacy" && (legacyGroupKey(def.path) === "foundation" || legacyGroupKey(def.path) === "voice" || legacyGroupKey(def.path) === "behavior")
        ? localDisplay
        : baseline.display;
      originRecordId = baseline.origin?.recordId ?? null;
      originTitle = baseline.origin?.title ?? null;
    } else if (state === "extended") {
      const extension = variant.fieldInheritance?.[def.path]?.extension ?? localDisplay;
      effectiveDisplay = combineExtension(def.path, baseline.display, extension, localDisplay);
      originRecordId = baseline.origin?.recordId ?? input.recordId;
      originTitle = baseline.origin?.title ?? input.title;
    } else if (state === "suppressed") {
      effectiveDisplay = "";
      originRecordId = baseline.origin?.recordId ?? null;
      originTitle = baseline.origin?.title ?? null;
    } else if (state === "intentionally_empty") {
      effectiveDisplay = "";
    } else if (state === "overridden" || state === "local") {
      effectiveDisplay = localDisplay;
    }

    const accepted = variant.acceptedInherited?.[def.path];
    const protectedField = isProtectedEffective({
      recordProtected: input.recordProtected,
      localApproval,
      originApproval,
      inheriting: state === "inherited" || state === "extended",
    });
    const proposedDisplay = state === "inherited" || state === "extended" ? (state === "extended" ? combineExtension(def.path, baseline.display, variant.fieldInheritance?.[def.path]?.extension ?? localDisplay, localDisplay) : baseline.display) : effectiveDisplay;
    const pendingProtected =
      mode === "field" &&
      input.chain.available &&
      protectedField &&
      (state === "inherited" || state === "extended") &&
      !!accepted &&
      accepted.value !== proposedDisplay;

    if (pendingProtected && accepted) {
      effectiveDisplay = accepted.value;
      originRecordId = accepted.originRecordId;
      originTitle = accepted.originTitle;
    }

    fields.push({
      path: def.path,
      kind: def.kind,
      group: def.group,
      state,
      localDisplay,
      baselineDisplay: input.chain.available ? baseline.display : "",
      effectiveDisplay,
      originRecordId,
      originTitle,
      originApproval,
      localApproval,
      provenanceOrigin,
      pendingProtected,
      previousAcceptedDisplay: pendingProtected ? accepted?.value ?? null : null,
      proposedDisplay: pendingProtected ? proposedDisplay : null,
    });
  }

  return {
    mode,
    foundationAvailable: input.chain.available,
    foundationUnavailableReason: input.chain.unavailableReason,
    fields,
    pendingProtected: fields.filter((field) => field.pendingProtected),
  };
}

function localResolved(
  profile: CharacterDevelopment,
  def: EligibleFieldDef,
  recordId: string,
  title: string,
): ResolvedField {
  const localDisplay = localFieldDisplay(profile, def.path);
  return {
    path: def.path,
    kind: def.kind,
    group: def.group,
    state: localHasValue(profile, def.path) ? "local" : "unset",
    localDisplay,
    baselineDisplay: "",
    effectiveDisplay: localDisplay,
    originRecordId: recordId,
    originTitle: title,
    originApproval: null,
    localApproval: approvalFor(profile, def.path),
    provenanceOrigin: provenanceFor(profile, def.path),
    pendingProtected: false,
    previousAcceptedDisplay: null,
    proposedDisplay: null,
  };
}

function writeDisplay(profile: CharacterDevelopment, path: string, display: string, source: CharacterDevelopment | null): void {
  if (path === "importance") {
    profile.importance = (display || null) as ImportanceLevel | null;
    return;
  }
  if (path === "narrativeRole") {
    profile.narrativeRole = (display || null) as NarrativeRole | null;
    return;
  }
  if (path === "archetypes") {
    if (source) profile.archetypes = source.archetypes.map((item) => ({ ...item }));
    else if (!display.trim()) profile.archetypes = [];
    return;
  }
  if (path === "psychology.enneagram") {
    if (!display) profile.psychology.enneagram = null;
    else if (display === "unknown" || display === "undecided" || display === "not_applicable") {
      profile.psychology.enneagram = display;
    } else {
      const numeric = Number(display);
      profile.psychology.enneagram = (numeric >= 1 && numeric <= 9 ? numeric : null) as EnneagramChoice | null;
    }
    return;
  }
  if (path === "psychology.wing") {
    const numeric = Number(display);
    profile.psychology.wing = display && numeric >= 1 && numeric <= 9 ? (numeric as EnneagramNumber) : null;
    return;
  }
  const [root, key] = path.split(".");
  if (!root || !key) return;
  if (root === "foundation") profile.foundation = { ...profile.foundation, [key]: display };
  if (root === "voice") profile.voice = { ...profile.voice, [key]: display };
  if (root === "behavior") profile.behavior = { ...profile.behavior, [key]: display };
  if (root === "psychology" && key !== "frameworks") {
    (profile.psychology as unknown as Record<string, unknown>)[key] = display;
  }
}

/**
 * Display/context clone. Never persist this object as the authoritative overlay.
 * Legacy variants keep stored local fields so existing effective behavior is unchanged.
 */
export function profileWithEffectiveInheritance(
  profile: CharacterDevelopment,
  resolution: InheritanceResolution,
  chain: FoundationChain,
): CharacterDevelopment {
  if (resolution.mode !== "field") return profile;
  const next: CharacterDevelopment = JSON.parse(JSON.stringify(profile)) as CharacterDevelopment;
  for (const field of resolution.fields) {
    if (field.state === "inherited" || field.state === "extended" || field.state === "suppressed" || field.state === "intentionally_empty") {
      const source =
        field.state === "inherited" && field.originRecordId
          ? chain.hops.find((hop) => hop.recordId === field.originRecordId)?.profile ?? chain.hops[0]?.profile ?? null
          : null;
      writeDisplay(next, field.path, field.effectiveDisplay, field.path === "archetypes" && field.state === "inherited" ? source : null);
      if (field.path === "archetypes" && field.state === "extended") {
        const inherited = source?.archetypes ?? chain.hops[0]?.profile.archetypes ?? [];
        const extra = profile.archetypes.filter((item) => !inherited.some((base) => base.id === item.id));
        next.archetypes = [...inherited.map((item) => ({ ...item })), ...extra];
      }
      if (field.path === "archetypes" && (field.state === "suppressed" || field.state === "intentionally_empty")) {
        next.archetypes = [];
      }
    }
  }
  return next;
}

export function snapshotAcceptedInherited(resolution: InheritanceResolution): Record<string, AcceptedInheritedValue> {
  const next: Record<string, AcceptedInheritedValue> = {};
  for (const field of resolution.fields) {
    if (field.state !== "inherited" && field.state !== "extended") continue;
    if (!field.originRecordId) continue;
    next[field.path] = {
      value: field.proposedDisplay ?? field.effectiveDisplay,
      originRecordId: field.originRecordId,
      originTitle: field.originTitle ?? field.originRecordId,
    };
  }
  return next;
}

export function previewInheritanceChange(
  before: InheritanceResolution,
  after: InheritanceResolution,
): Array<{ path: string; from: string; to: string; fromState: InheritanceState; toState: InheritanceState }> {
  return after.fields.flatMap((field) => {
    const previous = before.fields.find((item) => item.path === field.path);
    if (!previous) return [];
    if (previous.effectiveDisplay === field.effectiveDisplay && previous.state === field.state) return [];
    return [
      {
        path: field.path,
        from: previous.effectiveDisplay,
        to: field.effectiveDisplay,
        fromState: previous.state,
        toState: field.state,
      },
    ];
  });
}

export function inheritanceExportLines(resolution: InheritanceResolution): string[] {
  if (resolution.mode === "none") return [];
  const lines: string[] = [];
  if (!resolution.foundationAvailable) {
    lines.push("Foundation unavailable. Local values are unchanged. Inherited values are not shown.");
  }
  for (const field of resolution.fields) {
    if (field.state === "unset" || field.state === "local") continue;
    const origin = field.originTitle ? ` from ${field.originTitle} (${field.originRecordId})` : "";
    const pending = field.pendingProtected ? " (pending review)" : "";
    lines.push(`- ${field.path} [${field.state}]${origin}${pending}: ${field.effectiveDisplay || "(empty)"}`);
  }
  return lines;
}

export function neverInheritedDomains(): readonly string[] {
  return [
    "knowledge",
    "secrets",
    "memories",
    "stateChanges",
    "bookStates",
    "relationships",
    "livedExperience",
    "capabilities",
    "arcs",
    "fieldMeta.approval",
    "seriesPlan",
    "bookImportance",
    "name",
    "aliases",
    "images",
    "body",
  ];
}
