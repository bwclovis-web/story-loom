import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { UNSET_APPEARANCE } from "@/ui/appearanceContract";
import {
  ATMOSPHERE_COOKIE,
  DENSITY_COOKIE,
  DEFAULT_APPEARANCE_PREFERENCES,
  FAMILY_COOKIE,
  RESET_APPEARANCE,
  parseAppearancePreferences,
} from "@/ui/appearancePreferences";
import { DEFAULT_THEME, THEME_COOKIE } from "@/ui/theme";

describe("appearance preferences", () => {
  it("falls back to unset family, density, and atmosphere", () => {
    expect(parseAppearancePreferences()).toEqual(DEFAULT_APPEARANCE_PREFERENCES);
    expect(parseAppearancePreferences({ family: "signature", density: "cozy", atmosphere: "ornate" })).toEqual({
      family: "signature",
      density: UNSET_APPEARANCE,
      atmosphere: UNSET_APPEARANCE,
    });
    expect(FAMILY_COOKIE).toBe("wordly-family");
    expect(DENSITY_COOKIE).toBe("wordly-density");
    expect(ATMOSPHERE_COOKIE).toBe("wordly-atmosphere");
    expect(THEME_COOKIE).toBe("wordly-theme");
  });

  it("resets to Light and the current appearance fallback", () => {
    expect(RESET_APPEARANCE).toEqual({
      theme: DEFAULT_THEME,
      family: UNSET_APPEARANCE,
      density: UNSET_APPEARANCE,
      atmosphere: UNSET_APPEARANCE,
    });
    expect(DEFAULT_THEME).toBe("light");
  });

  it("keeps accepted live palette values and does not invent remaining families", () => {
    const css = readFileSync(path.join(process.cwd(), "src/app/appearance.css"), "utf8");
    expect(css).toContain("#f5ebdd");
    expect(css).toContain("#211a14");
    expect(css).toContain("#f4f2e8");
    expect(css).toContain("#232c25");
    expect(css).toContain("#724d2c");
    expect(css).toContain("#456541");
    expect(css).not.toMatch(/living-archive|modernist|creative-studio|signature/);
    const layout = readFileSync(path.join(process.cwd(), "src/app/layout.tsx"), "utf8");
    expect(layout).toContain('data-family={appearance.family}');
    expect(layout).toContain("./appearance.css");
  });
});
