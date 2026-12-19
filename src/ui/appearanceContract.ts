/*
 * Typed appearance contracts for theme family, density, and atmosphere.
 *
 * These axes stay separate from the existing light/dark/system appearance in
 * src/ui/theme.ts. This module does not read or write cookies and does not set
 * data-theme. Missing, unknown, or invalid values resolve to unset. Unset
 * means the current data-theme appearance remains the rendered appearance.
 *
 * Signature is a known family name. It is not selected as a default.
 */

export const UNSET_APPEARANCE = "unset" as const;
export type UnsetAppearance = typeof UNSET_APPEARANCE;

export const THEME_FAMILIES = [
  "authors-study",
  "literary-atelier",
  "living-archive",
  "modernist",
  "creative-studio",
  "signature",
] as const;
export type ThemeFamily = (typeof THEME_FAMILIES)[number];

/** Families named for the first later rollout. This list is not a default selection. */
export const INITIAL_THEME_FAMILIES = ["authors-study", "literary-atelier"] as const;

export const DENSITIES = ["compact", "comfortable", "spacious"] as const;
export type Density = (typeof DENSITIES)[number];

export const ATMOSPHERES = ["minimal", "refined", "balanced", "immersive"] as const;
export type Atmosphere = (typeof ATMOSPHERES)[number];

/**
 * Existing appearance axis. Parsing and the Light fallback stay in theme.ts.
 * Family, density, and atmosphere do not replace data-theme.
 */
export const APPEARANCE_COMPOSITION = {
  appearanceCookie: "wordly-theme",
  appearanceAttribute: "data-theme",
  appearanceValues: ["light", "dark", "system"],
  appearanceFallback: "light",
  familyAttribute: "data-family",
  densityAttribute: "data-density",
  atmosphereAttribute: "data-atmosphere",
} as const;

export interface AppearanceContract {
  family: ThemeFamily | UnsetAppearance;
  density: Density | UnsetAppearance;
  atmosphere: Atmosphere | UnsetAppearance;
}

export const UNSET_APPEARANCE_CONTRACT: AppearanceContract = {
  family: UNSET_APPEARANCE,
  density: UNSET_APPEARANCE,
  atmosphere: UNSET_APPEARANCE,
};

function parseKnown<T extends string>(allowed: readonly T[], value: unknown): T | UnsetAppearance {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : UNSET_APPEARANCE;
}

export function parseThemeFamily(value: unknown): ThemeFamily | UnsetAppearance {
  return parseKnown(THEME_FAMILIES, value);
}

export function parseDensity(value: unknown): Density | UnsetAppearance {
  return parseKnown(DENSITIES, value);
}

export function parseAtmosphere(value: unknown): Atmosphere | UnsetAppearance {
  return parseKnown(ATMOSPHERES, value);
}

export function parseAppearanceContract(input?: {
  family?: unknown;
  density?: unknown;
  atmosphere?: unknown;
}): AppearanceContract {
  if (!input) return UNSET_APPEARANCE_CONTRACT;
  return {
    family: parseThemeFamily(input.family),
    density: parseDensity(input.density),
    atmosphere: parseAtmosphere(input.atmosphere),
  };
}
