import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AppearanceComposition } from "./AppearanceComposition.stories";

/**
 * One story per approved UI-04 appearance.
 * The composition story owns the sample controls. These stories only select the toolbar globals.
 */
const meta = {
  title: "Appearance/PaletteMatrix",
  component: AppearanceComposition,
} satisfies Meta;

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
