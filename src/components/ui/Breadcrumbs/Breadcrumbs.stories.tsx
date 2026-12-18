import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import {
  SAMPLE_CRUMB_CURRENT,
  SAMPLE_CRUMB_ROOT,
  SAMPLE_CRUMB_SECTION,
  SAMPLE_LONG_LABEL,
} from "@/storybook/fixtures";

const meta = {
  title: "UI/Breadcrumbs",
  component: Breadcrumbs,
  tags: ["autodocs"],
  args: {
    label: "Sample trail",
    items: [
      { label: SAMPLE_CRUMB_ROOT, href: "#sample-library" },
      { label: SAMPLE_CRUMB_SECTION, href: "#sample-section" },
      { label: SAMPLE_CRUMB_CURRENT, current: true },
    ],
  },
} satisfies Meta<typeof Breadcrumbs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongLabels: Story = {
  args: {
    items: [
      { label: SAMPLE_LONG_LABEL, href: "#sample-library" },
      { label: SAMPLE_CRUMB_CURRENT, current: true },
    ],
  },
  parameters: {
    viewport: { defaultViewport: "mobile1" },
  },
};
