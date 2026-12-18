"use client";

import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { RadioGroup } from "@/components/ui/RadioGroup";
import { TextField } from "@/components/ui/TextField";
import {
  SAMPLE_ACTION,
  SAMPLE_CHECKBOX_LABEL,
  SAMPLE_FIELD_LABEL,
  SAMPLE_RADIO_LEGEND,
  SAMPLE_RADIO_OPTIONS,
} from "@/storybook/fixtures";

function AppearanceStates() {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Button>{SAMPLE_ACTION}</Button>
        <Button variant="secondary">{SAMPLE_ACTION}</Button>
        <Button disabled>{SAMPLE_ACTION}</Button>
      </div>
      <TextField label={SAMPLE_FIELD_LABEL} defaultValue="Sample value" />
      <TextField label="Disabled field" defaultValue="Sample value" disabled />
      <Checkbox label={SAMPLE_CHECKBOX_LABEL} defaultChecked />
      <Checkbox label="Disabled option" disabled defaultChecked />
      <RadioGroup
        legend={SAMPLE_RADIO_LEGEND}
        name="appearance-states"
        value="beta"
        onValueChange={() => undefined}
        options={SAMPLE_RADIO_OPTIONS}
      />
      <p className="muted small">
        Selected checkboxes follow the family accent. Radio selection still uses the live brass
        token. Disabled controls use the current opacity treatment. Focus follows the family accent.
      </p>
    </div>
  );
}

const meta = {
  title: "Appearance/States",
  component: AppearanceStates,
} satisfies Meta<typeof AppearanceStates>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MorningStudy: Story = {
  globals: { appearance: "light", family: "authors-study" },
};

export const EveningStudy: Story = {
  globals: { appearance: "dark", family: "authors-study" },
};

export const DaylightAtelier: Story = {
  globals: { appearance: "light", family: "literary-atelier" },
};

export const TwilightAtelier: Story = {
  globals: { appearance: "dark", family: "literary-atelier" },
};
