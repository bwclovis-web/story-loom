import {
  formatWorldProfileFieldValue,
  worldProfileFieldValueIsEmpty,
  type WorldProfile,
  type WorldProfileFieldValue,
} from "@/domain/worldProfile";
import type { WorldProfileDefinition, WorldProfileFieldDef } from "@/world/worldProfileRegistry";

export function profileFieldValue(
  field: WorldProfileFieldDef,
  profile: WorldProfile,
  flatFields: Readonly<Record<string, unknown>>,
): WorldProfileFieldValue {
  if (field.storage === "flat") {
    const raw = flatFields[field.key];
    if (raw === undefined || raw === null) return null;
    if (typeof raw === "string" || typeof raw === "number" || typeof raw === "boolean") return raw;
    return formatWorldProfileFieldValue(raw as WorldProfileFieldValue) || null;
  }
  return profile.values[field.key] ?? null;
}

export function visibleProfileFields(
  definition: WorldProfileDefinition | null,
  profile: WorldProfile,
  flatFields: Readonly<Record<string, unknown>>,
  showEmpty: boolean,
): WorldProfileFieldDef[] {
  if (!definition) return [];
  return definition.fields.filter((field) => {
    if (showEmpty) return true;
    return !worldProfileFieldValueIsEmpty(profileFieldValue(field, profile, flatFields));
  });
}

export function displayProfileValue(value: WorldProfileFieldValue): string {
  if (worldProfileFieldValueIsEmpty(value)) return "";
  return formatWorldProfileFieldValue(value);
}
