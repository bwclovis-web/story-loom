import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@/components/ui/Atoms/Button";
import { SAMPLE_ACTION } from "@/storybook/fixtures";

function DensityPanel({ density }: { density: "compact" | "comfortable" | "spacious" }) {
  return (
    <section
      className="appearance-panel appearance-stack"
      data-preview-family="literary-atelier"
      data-preview-density={density}
      data-preview-atmosphere="minimal"
    >
      <strong>{density}</strong>
      <article className="appearance-card">Sample card</article>
      <div className="appearance-row">Sample row</div>
      <span className="appearance-nav-item">Sample nav</span>
      <Button>{SAMPLE_ACTION}</Button>
    </section>
  );
}

function DensityComparison() {
  return (
    <div className="appearance-toolbar" style={{ alignItems: "stretch" }}>
      <DensityPanel density="compact" />
      <DensityPanel density="comfortable" />
      <DensityPanel density="spacious" />
    </div>
  );
}

const meta = {
  title: "Appearance/DensityComparison",
  component: DensityComparison,
} satisfies Meta<typeof DensityComparison>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SideBySide: Story = {
  globals: { appearance: "light", family: "literary-atelier", density: "unset", atmosphere: "minimal" },
};
