import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Atoms/Button";
import { TextField } from "@/components/ui/TextField";
import { EmptyState } from "@/components/ui/EmptyState";
import { PillLabel } from "@/components/ui/Pill";
import {
  SAMPLE_ACTION,
  SAMPLE_BANNER_BODY,
  SAMPLE_BANNER_TITLE,
  SAMPLE_EMPTY,
  SAMPLE_FIELD_LABEL,
  SAMPLE_PILL,
} from "@/storybook/fixtures";

export function AppearanceComposition() {
  return (
    <div className="flex max-w-xl flex-col gap-3">
      <PillLabel>{SAMPLE_PILL}</PillLabel>
      <Banner tone="ok" title={SAMPLE_BANNER_TITLE}>
        {SAMPLE_BANNER_BODY}
      </Banner>
      <Banner tone="warn" title={SAMPLE_BANNER_TITLE}>
        {SAMPLE_BANNER_BODY}
      </Banner>
      <Banner tone="error" title={SAMPLE_BANNER_TITLE}>
        {SAMPLE_BANNER_BODY}
      </Banner>
      <Banner tone="info" title={SAMPLE_BANNER_TITLE}>
        {SAMPLE_BANNER_BODY}
      </Banner>
      <div className="flex flex-wrap gap-2">
        <Button>{SAMPLE_ACTION}</Button>
        <Button variant="secondary">{SAMPLE_ACTION}</Button>
        <Button variant="danger">{SAMPLE_ACTION}</Button>
        <Button disabled>{SAMPLE_ACTION}</Button>
      </div>
      <TextField label={SAMPLE_FIELD_LABEL} defaultValue="Sample value" />
      <EmptyState>{SAMPLE_EMPTY}</EmptyState>
      <p className="muted small">
        Field borders, success banners, and information banners use the approved tokens on
        Author&apos;s Study and Literary Atelier. Hover, active, selected, and separator candidates
        are Storybook evaluation only. Density changes spacing. Atmosphere changes ornament only.
      </p>
    </div>
  );
}

const meta = {
  title: "Appearance/Composition",
  component: AppearanceComposition,
  excludeStories: ["AppearanceComposition"],
  tags: ["autodocs"],
} satisfies Meta<typeof AppearanceComposition>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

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
