"use client";

import { Button } from "@/components/ui/Atoms/Button";
import { RadioGroup } from "@/components/ui/RadioGroup";
import type { CharacterDevelopment } from "@/domain/characterDevelopment";
import {
  isEligibleFieldPath,
  usesFieldInheritance,
  type FieldInheritanceState,
  type InheritanceResolution,
} from "@/domain/characterInheritance";
import { characterFieldLabel } from "./characterFieldLabel";

const COPY = {
  inherit: "Inherit this field",
  local: "Keep local",
  override: "Override locally",
  empty: "Intentionally empty",
  suppress: "Suppress",
  extend: "Extend",
  reset: "Reset to inheritance",
  unset: "Leave unset",
  origin: "Inherited from",
  effective: "Effective value",
};

const TEXT_OPTIONS: Array<{ value: FieldInheritanceState | "unset"; label: string }> = [
  { value: "unset", label: COPY.unset },
  { value: "inherited", label: COPY.inherit },
  { value: "local", label: COPY.local },
  { value: "overridden", label: COPY.override },
  { value: "intentionally_empty", label: COPY.empty },
  { value: "suppressed", label: COPY.suppress },
  { value: "extended", label: COPY.extend },
];

const SCALAR_OPTIONS = TEXT_OPTIONS.filter((item) => item.value !== "extended");

export function InheritanceFieldControls({
  path,
  profile,
  resolution,
  onChange,
}: {
  path: string;
  profile: CharacterDevelopment;
  resolution: InheritanceResolution | null;
  onChange: (next: CharacterDevelopment) => void;
}) {
  if (!profile.variant || !usesFieldInheritance(profile.variant) || !isEligibleFieldPath(path)) return null;
  const field = resolution?.fields.find((item) => item.path === path);
  const current = profile.variant.fieldInheritance?.[path]?.state ?? (field?.state === "local" ? "local" : "unset");
  const kind = field?.kind ?? "text";
  const options = kind === "text" || kind === "archetypes" ? TEXT_OPTIONS : SCALAR_OPTIONS;

  const setState = (state: FieldInheritanceState | "unset") => {
    const fieldInheritance = { ...(profile.variant?.fieldInheritance ?? {}) };
    if (state === "unset") delete fieldInheritance[path];
    else fieldInheritance[path] = { state, ...(state === "extended" ? { extension: fieldInheritance[path]?.extension ?? "" } : {}) };
    onChange({
      ...profile,
      variant: profile.variant ? { ...profile.variant, fieldInheritance, inheritanceMode: "field" } : null,
    });
  };

  return (
    <details className="stack">
      <summary className="small">
        {characterFieldLabel(path)} · {String(current).replaceAll("_", " ")}
        {field?.effectiveDisplay ? ` · ${COPY.effective}: ${field.effectiveDisplay.slice(0, 60)}` : ""}
      </summary>
      {field?.originTitle ? (
        <p className="small muted">
          {COPY.origin} {field.originTitle} ({field.originRecordId})
        </p>
      ) : null}
      {resolution && !resolution.foundationAvailable ? (
        <p className="small">Foundation unavailable. Local values stay. Inherited values are not shown.</p>
      ) : null}
      <RadioGroup
        legend={characterFieldLabel(path)}
        name={`inherit-${path}`}
        value={current}
        onValueChange={(value) => setState(value as FieldInheritanceState | "unset")}
        options={options}
      />
      {current === "extended" ? (
        <label className="small">
          Local extension
          <textarea
            value={profile.variant.fieldInheritance?.[path]?.extension ?? ""}
            onChange={(event) =>
              onChange({
                ...profile,
                variant: profile.variant
                  ? {
                      ...profile.variant,
                      fieldInheritance: {
                        ...(profile.variant.fieldInheritance ?? {}),
                        [path]: { state: "extended", extension: event.target.value },
                      },
                    }
                  : null,
              })
            }
          />
        </label>
      ) : null}
      {current !== "inherited" && current !== "unset" ? (
        <Button type="button" variant="secondary" onClick={() => setState("inherited")}>
          {COPY.reset}
        </Button>
      ) : null}
    </details>
  );
}
