import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { HelpPopover } from "@/components/ui/HelpPopover";
import { SAMPLE_HELP_BODY, SAMPLE_HELP_LABEL } from "@/storybook/fixtures";

const meta = {
  title: "UI/HelpPopover",
  component: HelpPopover,
  tags: ["autodocs"],
  args: {
    label: SAMPLE_HELP_LABEL,
    children: SAMPLE_HELP_BODY,
  },
} satisfies Meta<typeof HelpPopover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole("button", { name: SAMPLE_HELP_LABEL });
    trigger.focus();
    await expect(trigger).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByText(SAMPLE_HELP_BODY)).toBeVisible();
    await userEvent.keyboard("{Escape}");
  },
};
