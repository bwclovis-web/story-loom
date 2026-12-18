import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PillLabel } from "@/components/ui/Pill";
import { SAMPLE_LONG_LABEL, SAMPLE_PILL } from "@/storybook/fixtures";

const meta = {
  title: "UI/PillLabel",
  component: PillLabel,
  tags: ["autodocs"],
  args: {
    children: SAMPLE_PILL,
  },
} satisfies Meta<typeof PillLabel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongLabel: Story = {
  args: { children: SAMPLE_LONG_LABEL, title: SAMPLE_LONG_LABEL },
  parameters: {
    viewport: { defaultViewport: "mobile1" },
  },
};
