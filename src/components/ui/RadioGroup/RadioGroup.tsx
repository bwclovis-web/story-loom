import type { ReactNode } from "react";
import { cn } from "@/ui/cn";
import { radioGroupVariants, type RadioGroupVariantProps } from "./radioGroupVariants";

export type RadioOption = {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  mark?: ReactNode;
  disabled?: boolean;
};

export function RadioGroup({
  legend,
  name,
  value,
  onValueChange,
  options,
  hint,
  layout,
  selectedLabel,
  className,
}: RadioGroupVariantProps & {
  legend: ReactNode;
  name: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly RadioOption[];
  hint?: ReactNode;
  selectedLabel?: ReactNode;
  className?: string;
}) {
  const cards = layout === "cards";

  return (
    <fieldset className={cn(radioGroupVariants({ layout }), className)}>
      <legend>
        <span className="field-caption">{legend}</span>
      </legend>
      <div className="radio-group-options">
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <label key={option.value} className={cn("radio-option", cards && "radio-option-card")}>
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                disabled={option.disabled}
                className={cards ? "sr-only" : undefined}
                onChange={() => onValueChange(option.value)}
              />
              {cards && option.mark ? (
                <span className="radio-option-mark" aria-hidden="true">
                  {option.mark}
                </span>
              ) : null}
              {cards ? (
                <span className="radio-option-copy">
                  <span className="radio-option-label">{option.label}</span>
                  {option.description ? <span className="radio-option-description">{option.description}</span> : null}
                </span>
              ) : (
                option.label
              )}
              {cards && selected && selectedLabel ? (
                <span className="radio-option-selected">{selectedLabel}</span>
              ) : null}
            </label>
          );
        })}
      </div>
      {hint ? <p className="small muted radio-group-hint">{hint}</p> : null}
    </fieldset>
  );
}
