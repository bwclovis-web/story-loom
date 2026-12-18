import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Atoms/Button";
import { SAMPLE_ACTION, SAMPLE_BANNER_BODY } from "@/storybook/fixtures";

function AppearanceTokens() {
  return (
    <div className="flex flex-col gap-4">
      <p style={{ fontFamily: "var(--font-ui)", color: "var(--color-text)" }}>Sample UI type</p>
      <p style={{ fontFamily: "var(--font-document)", color: "var(--color-text)" }}>Sample document type</p>
      <p style={{ color: "var(--color-text-muted)" }}>Sample muted type</p>
      <div className="flex flex-wrap gap-2">
        <Button>{SAMPLE_ACTION}</Button>
        <Banner title="Current tokens">{SAMPLE_BANNER_BODY}</Banner>
      </div>
      <p className="muted small">
        These stories use the current live `--color-*` tokens. UI-04 palettes are not applied.
      </p>
    </div>
  );
}

const meta = {
  title: "Appearance/Tokens",
  component: AppearanceTokens,
  tags: ["autodocs"],
} satisfies Meta<typeof AppearanceTokens>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CurrentTokens: Story = {};
