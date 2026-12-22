import { CHARACTER_DEVELOPMENT as LABELS } from "@/ui/labels";

const GROUP_LABELS = {
  identity: LABELS.identityTab,
  psychology: LABELS.psychology,
  voice: LABELS.voiceTab,
  behavior: LABELS.behaviorTab,
  lived: LABELS.livedTab,
  capabilities: LABELS.capabilitiesTab,
} as const;

/** Section name for a character-profile region. */
export function characterFieldGroupLabel(group: string): string {
  return GROUP_LABELS[group as keyof typeof GROUP_LABELS] ?? humanize(group);
}

/** Author-facing name for a profile field. Never returns the stored path. */
export function characterFieldLabel(path: string): string {
  if (path === "importance") return LABELS.importance;
  if (path === "narrativeRole") return LABELS.narrativeRole;
  if (path === "archetypes") return LABELS.archetypes;
  if (path === "foundation") return LABELS.foundation;
  if (path === "voice") return LABELS.voiceTab;
  if (path === "behavior") return LABELS.behaviorTab;
  const dot = path.indexOf(".");
  const root = dot === -1 ? "" : path.slice(0, dot);
  const key = dot === -1 ? path : path.slice(dot + 1);
  return lookup(root, key) ?? humanize(key);
}

function lookup(root: string, key: string): string | undefined {
  if (key === "enneagram") return LABELS.enneagram;
  if (key === "wing") return LABELS.wing;
  if (root === "foundation" || root === "") {
    const foundation = LABELS.foundationFields[key as keyof typeof LABELS.foundationFields];
    if (foundation) return foundation;
  }
  if (root === "psychology" || root === "") {
    const field = LABELS.fields[key as keyof typeof LABELS.fields];
    if (field) return field;
  }
  if (root === "voice") {
    const field = LABELS.voiceFields[key as keyof typeof LABELS.voiceFields];
    if (field) return field;
  }
  if (root === "behavior") {
    const field = LABELS.behaviorFields[key as keyof typeof LABELS.behaviorFields];
    if (field) return field;
  }
  if (root === "lived" || root === "") {
    const field = LABELS.livedFields[key as keyof typeof LABELS.livedFields];
    if (field) return field;
  }
  if (root === "capabilities" || root === "") {
    const field = LABELS.capabilitiesFields[key as keyof typeof LABELS.capabilitiesFields];
    if (field) return field;
  }
  if (root === "") {
    const voice = LABELS.voiceFields[key as keyof typeof LABELS.voiceFields];
    if (voice) return voice;
    const behavior = LABELS.behaviorFields[key as keyof typeof LABELS.behaviorFields];
    if (behavior) return behavior;
  }
  return undefined;
}

function humanize(key: string): string {
  const spaced = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replaceAll("_", " ")
    .replaceAll(".", " ")
    .trim();
  if (!spaced) return key;
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
