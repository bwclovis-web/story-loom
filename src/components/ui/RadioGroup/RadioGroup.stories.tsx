"use client";

import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { RadioGroup } from "@/components/ui/RadioGroup";
import { SAMPLE_RADIO_LEGEND, SAMPLE_RADIO_OPTIONS } from "@/storybook/fixtures";

function SampleRadioGroup({
  initialValue,
  disabledOption,
}: {
  initialValue: string;
  disabledOption?: boolean;
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <RadioGroup
      legend={SAMPLE_RADIO_LEGEND}
      name="sample-radio"
      value={value}
      onValueChange={setValue}
      options={SAMPLE_RADIO_OPTIONS.map((option) =>
        option.value === "gamma" ? { ...option, disabled: disabledOption ?? option.disabled } : option,
      )}
      hint="Invented radio hint."
    />
  );
}

const meta = {
  title: "UI/RadioGroup",
  component: RadioGroup,
  tags: ["autodocs"],
  args: {
    legend: SAMPLE_RADIO_LEGEND,
    name: "sample-radio",
    value: "alpha",
    onValueChange: () => undefined,
    options: SAMPLE_RADIO_OPTIONS,
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => <SampleRadioGroup initialValue="alpha" />,
  play: async ({ canvas, userEvent }) => {
    const beta = canvas.getByRole("radio", { name: "Sample beta" });
    await userEvent.click(beta);
    await expect(beta).toBeChecked();
  },
};

export const Selected: Story = {
  render: () => <SampleRadioGroup initialValue="beta" />,
};

export const DisabledOption: Story = {
  render: () => <SampleRadioGroup initialValue="alpha" disabledOption />,
};
