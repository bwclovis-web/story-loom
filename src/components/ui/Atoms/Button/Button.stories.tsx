import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { Button, ButtonLink } from "@/components/ui/Atoms/Button";
import {
  SAMPLE_ACTION,
  SAMPLE_DANGER_ACTION,
  SAMPLE_DISABLED_ACTION,
  SAMPLE_LONG_LABEL,
  SAMPLE_SECONDARY_ACTION,
} from "@/storybook/fixtures";

const meta = {
  title: "UI/Button",
  component: Button,
  tags: ["autodocs"],
  args: {
    children: SAMPLE_ACTION,
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: SAMPLE_ACTION });
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await userEvent.keyboard("{Enter}");
  },
};

export const Secondary: Story = {
  args: { variant: "secondary", children: SAMPLE_SECONDARY_ACTION },
};

export const Danger: Story = {
  args: { variant: "danger", children: SAMPLE_DANGER_ACTION },
};

export const Outline: Story = {
  args: { variant: "outline" },
};

export const Ghost: Story = {
  args: { variant: "ghost" },
};

export const Soft: Story = {
  args: { variant: "soft" },
};

export const Brass: Story = {
  args: { variant: "brass" },
};

export const Disabled: Story = {
  args: { disabled: true, children: SAMPLE_DISABLED_ACTION },
};

export const LongLabel: Story = {
  args: { children: SAMPLE_LONG_LABEL },
  parameters: {
    viewport: { defaultViewport: "mobile1" },
  },
};

export const Link: Story = {
  render: () => <ButtonLink href="#sample-catalogue">{SAMPLE_ACTION}</ButtonLink>,
};
