/*
 * Browser appearance preferences for family, density, and atmosphere.
 * Light/dark/system stays in src/ui/theme.ts and the wordly-theme cookie.
 * Missing or unknown values resolve to unset, which keeps the current live
 * appearance. Signature is not a default. Comfortable and Balanced are not
 * applied unless the author chooses them.
 */

import {
  parseAppearanceContract,
  parseAtmosphere,
  parseDensity,
  parseThemeFamily,
  UNSET_APPEARANCE,
  type AppearanceContract,
  type Atmosphere,
  type Density,
  type ThemeFamily,
  type UnsetAppearance,
} from "@/ui/appearanceContract";
import { DEFAULT_THEME, parseTheme, THEME_COOKIE, type Theme } from "@/ui/theme";

export const FAMILY_COOKIE = "wordly-family";
export const DENSITY_COOKIE = "wordly-density";
export const ATMOSPHERE_COOKIE = "wordly-atmosphere";

export const DEFAULT_APPEARANCE_PREFERENCES: AppearanceContract = {
  family: UNSET_APPEARANCE,
  density: UNSET_APPEARANCE,
  atmosphere: UNSET_APPEARANCE,
};

export const RESET_APPEARANCE = {
  theme: DEFAULT_THEME,
  ...DEFAULT_APPEARANCE_PREFERENCES,
} as const;

export function parseAppearancePreferences(input?: {
  family?: string;
  density?: string;
  atmosphere?: string;
}): AppearanceContract {
  return parseAppearanceContract(input);
}

export function appearanceCookieValue(value: ThemeFamily | Density | Atmosphere | UnsetAppearance): string {
  return value;
}

export function applyAppearanceAttributes(
  root: HTMLElement,
  appearance: AppearanceContract,
  theme: Theme,
) {
  root.dataset.theme = theme;
  root.dataset.family = appearance.family;
  root.dataset.density = appearance.density;
  root.dataset.atmosphere = appearance.atmosphere;
}

export function readAppearanceCookies(cookies: {
  family?: string;
  density?: string;
  atmosphere?: string;
  theme?: string;
}): { theme: Theme; appearance: AppearanceContract } {
  return {
    theme: parseTheme(cookies.theme),
    appearance: parseAppearancePreferences(cookies),
  };
}

export { parseAtmosphere, parseDensity, parseThemeFamily, THEME_COOKIE };
