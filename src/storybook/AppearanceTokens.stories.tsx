import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Atoms/Button";
import { SAMPLE_ACTION, SAMPLE_BANNER_BODY } from "@/storybook/fixtures";

const ROLES = [
  ["Workspace", "var(--color-workspace)", "var(--color-text)"],
  ["Surface", "var(--color-surface)", "var(--color-text)"],
  ["Sunken", "var(--color-surface-sunken)", "var(--color-text)"],
  ["Muted", "var(--color-surface)", "var(--color-text-muted)"],
  ["Accent", "var(--color-accent)", "var(--color-on-accent)"],
  ["Input border", "var(--color-surface)", "var(--color-text)"],
] as const;

function AppearanceTokens() {
  return (
    <div className="flex flex-col gap-4">
      <p style={{ fontFamily: "var(--font-ui)", color: "var(--color-text)" }}>Sample UI type</p>
      <p style={{ fontFamily: "var(--font-document)", color: "var(--color-text)" }}>Sample document type</p>
      <p style={{ color: "var(--color-text-muted)" }}>Sample muted type</p>
      <div className="flex flex-wrap gap-2">
        {ROLES.map(([label, background, color]) => (
          <div
            key={label}
            style={{
              background,
              color,
              border: label === "Input border" ? "1px solid var(--color-input-border)" : "1px solid transparent",
              borderRadius: "var(--radius-sm)",
              padding: "0.5rem 0.75rem",
              minWidth: "7rem",
            }}
          >
            {label}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button>{SAMPLE_ACTION}</Button>
        <Banner title="Current tokens">{SAMPLE_BANNER_BODY}</Banner>
      </div>
      <p className="muted small">
        Author&apos;s Study and Literary Atelier use the approved core tokens. Other families keep the
        current live colours. Density and atmosphere are not complete.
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
