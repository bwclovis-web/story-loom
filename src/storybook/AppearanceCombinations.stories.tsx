import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AppearanceComposition } from "./AppearanceComposition.stories";

const meta = {
  title: "Appearance/Combinations",
  component: AppearanceComposition,
} satisfies Meta<typeof AppearanceComposition>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Current: Story = {
  globals: {
    appearance: "light",
    family: "authors-study",
    density: "comfortable",
    atmosphere: "balanced",
  },
};
