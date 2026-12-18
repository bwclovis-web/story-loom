import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Select } from "@/components/ui/Select";
import { SAMPLE_SELECT_LABEL, SAMPLE_SELECT_OPTIONS } from "@/storybook/fixtures";

const meta = {
  title: "UI/Select",
  component: Select,
  tags: ["autodocs"],
  args: {
    label: SAMPLE_SELECT_LABEL,
    defaultValue: "one",
    children: SAMPLE_SELECT_OPTIONS.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    )),
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Selected: Story = {
  args: { defaultValue: "two" },
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const Error: Story = {
  args: {
    hint: "Sample error: choose a value.",
    "aria-invalid": true,
  },
};
