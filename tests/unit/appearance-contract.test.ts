import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  APPEARANCE_COMPOSITION,
  ATMOSPHERES,
  DENSITIES,
  INITIAL_THEME_FAMILIES,
  THEME_FAMILIES,
  UNSET_APPEARANCE,
  parseAppearanceContract,
  parseAtmosphere,
  parseDensity,
  parseThemeFamily,
} from "@/ui/appearanceContract";
import { DEFAULT_THEME, THEME_COOKIE, parseTheme } from "@/ui/theme";

describe("appearance contract", () => {
  it("accepts the six families, three densities, and four atmospheres", () => {
    expect(THEME_FAMILIES).toEqual([
      "authors-study",
      "literary-atelier",
      "living-archive",
      "modernist",
      "creative-studio",
      "signature",
    ]);
    expect(DENSITIES).toEqual(["compact", "comfortable", "spacious"]);
    expect(ATMOSPHERES).toEqual(["minimal", "refined", "balanced", "immersive"]);
    for (const family of THEME_FAMILIES) expect(parseThemeFamily(family)).toBe(family);
    for (const density of DENSITIES) expect(parseDensity(density)).toBe(density);
    for (const atmosphere of ATMOSPHERES) expect(parseAtmosphere(atmosphere)).toBe(atmosphere);
  });

  it("normalizes missing, unknown, and invalid values to unset", () => {
    expect(parseThemeFamily(undefined)).toBe(UNSET_APPEARANCE);
    expect(parseThemeFamily("")).toBe(UNSET_APPEARANCE);
    expect(parseThemeFamily("Author's Study")).toBe(UNSET_APPEARANCE);
    expect(parseThemeFamily("SIGNATURE")).toBe(UNSET_APPEARANCE);
    expect(parseDensity(null)).toBe(UNSET_APPEARANCE);
    expect(parseDensity("cozy")).toBe(UNSET_APPEARANCE);
    expect(parseAtmosphere(1)).toBe(UNSET_APPEARANCE);
    expect(parseAtmosphere(" ornate ")).toBe(UNSET_APPEARANCE);
    expect(parseAppearanceContract()).toEqual({
      family: UNSET_APPEARANCE,
      density: UNSET_APPEARANCE,
      atmosphere: UNSET_APPEARANCE,
    });
    expect(parseAppearanceContract({ family: "nope", density: "compact", atmosphere: "balanced" })).toEqual({
      family: UNSET_APPEARANCE,
      density: "compact",
      atmosphere: "balanced",
    });
  });

  it("keeps family, density, and atmosphere separate from the live appearance contract", () => {
    expect(APPEARANCE_COMPOSITION.appearanceCookie).toBe("wordly-theme");
    expect(APPEARANCE_COMPOSITION.appearanceAttribute).toBe("data-theme");
    expect(APPEARANCE_COMPOSITION.appearanceValues).toEqual(["light", "dark", "system"]);
    expect(APPEARANCE_COMPOSITION.appearanceFallback).toBe("light");
    expect(APPEARANCE_COMPOSITION.familyAttribute).toBe("data-family");
    expect(APPEARANCE_COMPOSITION.densityAttribute).toBe("data-density");
    expect(APPEARANCE_COMPOSITION.atmosphereAttribute).toBe("data-atmosphere");
    expect(THEME_COOKIE).toBe("wordly-theme");
    expect(DEFAULT_THEME).toBe("light");
    expect(parseTheme(undefined)).toBe("light");
    expect(parseTheme("purple")).toBe("light");
  });

  it("names Signature without selecting it as a default", () => {
    expect(parseThemeFamily("signature")).toBe("signature");
    expect(INITIAL_THEME_FAMILIES).toEqual(["authors-study", "literary-atelier"]);
    expect(INITIAL_THEME_FAMILIES).not.toContain("signature");
    expect(parseAppearanceContract().family).toBe(UNSET_APPEARANCE);
    const source = readFileSync(path.join(process.cwd(), "src/ui/appearanceContract.ts"), "utf8");
    expect(source).not.toMatch(/THEME_COOKIE|document\.|cookies\(/);
    expect(source).not.toMatch(/DEFAULT_THEME_FAMILY|defaultFamily/);
  });
});
