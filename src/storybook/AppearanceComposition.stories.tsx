import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Atoms/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PillLabel } from "@/components/ui/Pill";
import {
  SAMPLE_ACTION,
  SAMPLE_BANNER_BODY,
  SAMPLE_EMPTY,
  SAMPLE_PILL,
} from "@/storybook/fixtures";

function AppearanceComposition() {
  return (
    <div className="flex flex-col gap-3">
      <PillLabel>{SAMPLE_PILL}</PillLabel>
      <Banner title="Sample composition">{SAMPLE_BANNER_BODY}</Banner>
      <Button>{SAMPLE_ACTION}</Button>
      <EmptyState>{SAMPLE_EMPTY}</EmptyState>
      <p className="muted small">
        Family, density, and atmosphere toolbars change preview host state only. Unset keeps the
        current live appearance. Signature is a known family name and is not the default.
      </p>
    </div>
  );
}

const meta = {
  title: "Appearance/Composition",
  component: AppearanceComposition,
  tags: ["autodocs"],
} satisfies Meta<typeof AppearanceComposition>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
