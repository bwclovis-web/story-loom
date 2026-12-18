"use client";

import { useEffect, type ReactNode } from "react";
import {
  parseAppearanceContract,
  type AppearanceContract,
} from "@/ui/appearanceContract";
import { parseTheme, type Theme } from "@/ui/theme";

const DENSITY_CANVAS_CLASS: Record<AppearanceContract["density"], string> = {
  unset: "p-4",
  compact: "p-2",
  comfortable: "p-4",
  spacious: "p-6",
};

export function AppearancePreview({
  appearance,
  family,
  density,
  atmosphere,
  children,
}: {
  appearance: unknown;
  family: unknown;
  density: unknown;
  atmosphere: unknown;
  children: ReactNode;
}) {
  const theme: Theme = parseTheme(typeof appearance === "string" ? appearance : undefined);
  const contract = parseAppearanceContract({ family, density, atmosphere });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  return (
    <div
      data-preview-family={contract.family}
      data-preview-density={contract.density}
      data-preview-atmosphere={contract.atmosphere}
      className={DENSITY_CANVAS_CLASS[contract.density]}
      style={{
        minHeight: "100vh",
        background: "var(--color-workspace)",
        color: "var(--color-text)",
        fontFamily: "var(--font-ui)",
      }}
    >
      <p className="muted small" style={{ marginTop: 0 }}>
        Preview only. Appearance {theme}. Family {contract.family}. Density {contract.density}.
        Atmosphere {contract.atmosphere}. Author&apos;s Study and Literary Atelier recolour this
        canvas and map field, success, and information tokens. Other families keep the current live
        colours. Density and atmosphere do not change colours. Live cookies are not read or written.
      </p>
      {children}
    </div>
  );
}
