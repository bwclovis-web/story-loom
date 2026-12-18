import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TextField } from "@/components/ui/TextField";
import {
  SAMPLE_FIELD_HINT,
  SAMPLE_FIELD_LABEL,
  SAMPLE_FIELD_VALUE,
  SAMPLE_LONG_LABEL,
} from "@/storybook/fixtures";

const meta = {
  title: "UI/TextField",
  component: TextField,
  tags: ["autodocs"],
  args: {
    label: SAMPLE_FIELD_LABEL,
    defaultValue: SAMPLE_FIELD_VALUE,
  },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithHint: Story = {
  args: { hint: SAMPLE_FIELD_HINT },
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const Error: Story = {
  args: {
    hint: "Sample error: enter a value.",
    "aria-invalid": true,
  },
};

export const Multiline: Story = {
  args: {
    multiline: true,
    defaultValue: SAMPLE_LONG_LABEL,
  },
};

export const Narrow: Story = {
  args: { label: SAMPLE_LONG_LABEL },
  parameters: {
    viewport: { defaultViewport: "mobile1" },
  },
};
