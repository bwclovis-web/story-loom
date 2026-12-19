"use client";

import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Atoms/Button";
import { RadioGroup } from "@/components/ui/RadioGroup";
import { useAppearance } from "@/components/shell/AppearanceContext";
import { UNSET_APPEARANCE } from "@/ui/appearanceContract";
import { APPEARANCE, THEME } from "@/ui/labels";
import { THEMES } from "@/ui/theme";

export function AppearanceSettings() {
  const { theme, appearance, setTheme, setAppearance, resetAppearance } = useAppearance();

  return (
    <div className="stack">
      <p className="small muted">{APPEARANCE.lead}</p>
      <RadioGroup
        legend={APPEARANCE.family}
        name="appearance-family"
        value={appearance.family}
        onValueChange={(family) => setAppearance({ family: family as typeof appearance.family })}
        options={[
          { value: UNSET_APPEARANCE, label: APPEARANCE.currentFamily },
          { value: "authors-study", label: APPEARANCE.authorsStudy },
          { value: "literary-atelier", label: APPEARANCE.literaryAtelier },
        ]}
      />
      <RadioGroup
        legend={APPEARANCE.appearance}
        name="appearance-theme"
        value={theme}
        onValueChange={(next) => setTheme(next as typeof theme)}
        options={THEMES.map((value) => ({ value, label: THEME.names[value] }))}
      />
      <RadioGroup
        legend={APPEARANCE.density}
        name="appearance-density"
        value={appearance.density}
        onValueChange={(density) => setAppearance({ density: density as typeof appearance.density })}
        options={[
          { value: UNSET_APPEARANCE, label: APPEARANCE.currentDensity },
          { value: "compact", label: APPEARANCE.compact },
          { value: "comfortable", label: APPEARANCE.comfortable },
          { value: "spacious", label: APPEARANCE.spacious },
        ]}
      />
      <RadioGroup
        legend={APPEARANCE.atmosphere}
        name="appearance-atmosphere"
        value={appearance.atmosphere}
        onValueChange={(atmosphere) => setAppearance({ atmosphere: atmosphere as typeof appearance.atmosphere })}
        options={[
          { value: UNSET_APPEARANCE, label: APPEARANCE.currentAtmosphere },
          { value: "minimal", label: APPEARANCE.minimal },
          { value: "refined", label: APPEARANCE.refined },
          { value: "balanced", label: APPEARANCE.balanced },
          { value: "immersive", label: APPEARANCE.immersive },
        ]}
      />
      <div className="appearance-preview" aria-live="polite">
        <strong>{APPEARANCE.preview}</strong>
        <p className="small muted">
          {APPEARANCE.previewStatus(
            appearance.family === UNSET_APPEARANCE ? APPEARANCE.currentFamily : appearance.family === "authors-study" ? APPEARANCE.authorsStudy : APPEARANCE.literaryAtelier,
            THEME.names[theme],
            appearance.density === UNSET_APPEARANCE ? APPEARANCE.currentDensity : APPEARANCE[appearance.density],
            appearance.atmosphere === UNSET_APPEARANCE ? APPEARANCE.currentAtmosphere : APPEARANCE[appearance.atmosphere],
          )}
        </p>
        <Banner tone="info">{APPEARANCE.previewBanner}</Banner>
      </div>
      <div className="row">
        <Button type="button" variant="secondary" size="sm" onClick={resetAppearance}>
          {APPEARANCE.reset}
        </Button>
      </div>
    </div>
  );
}
