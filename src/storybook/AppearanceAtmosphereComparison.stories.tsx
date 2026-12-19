import type { Meta, StoryObj } from "@storybook/nextjs-vite";

function AtmospherePanel({
  atmosphere,
}: {
  atmosphere: "minimal" | "refined" | "balanced" | "immersive";
}) {
  return (
    <section
      className="appearance-panel appearance-stack"
      data-preview-family="authors-study"
      data-preview-density="comfortable"
      data-preview-atmosphere={atmosphere}
    >
      <strong>{atmosphere}</strong>
      <div className="appearance-texture" aria-hidden="true" />
      <p className="appearance-ornament muted small">Sample ornament</p>
      <article className="appearance-card">Sample card</article>
      <section className="appearance-panel" data-manuscript="">
        Sample manuscript
      </section>
    </section>
  );
}

function AtmosphereComparison() {
  return (
    <div className="appearance-toolbar" style={{ alignItems: "stretch" }}>
      <AtmospherePanel atmosphere="minimal" />
      <AtmospherePanel atmosphere="refined" />
      <AtmospherePanel atmosphere="balanced" />
      <AtmospherePanel atmosphere="immersive" />
    </div>
  );
}

const meta = {
  title: "Appearance/AtmosphereComparison",
  component: AtmosphereComparison,
} satisfies Meta<typeof AtmosphereComparison>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SideBySide: Story = {
  globals: { appearance: "light", family: "authors-study", density: "comfortable", atmosphere: "unset" },
};
