"use client";

import { createContext, useContext } from "react";
import type { AppearanceContract } from "@/ui/appearanceContract";
import type { Theme } from "@/ui/theme";

export interface AppearanceControls {
  theme: Theme;
  appearance: AppearanceContract;
  setTheme: (theme: Theme) => void;
  setAppearance: (patch: Partial<AppearanceContract>) => void;
  resetAppearance: () => void;
}

export const AppearanceContext = createContext<AppearanceControls | null>(null);

export function useAppearance(): AppearanceControls {
  const value = useContext(AppearanceContext);
  if (!value) {
    throw new Error("Appearance controls are available inside the application shell.");
  }
  return value;
}
