"use client";

import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Banner } from "@/components/ui/Banner";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Button } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { EmptyState } from "@/components/ui/EmptyState";
import { RadioGroup } from "@/components/ui/RadioGroup";
import { RecordFlexRow, WorldRecordTableRow } from "@/components/ui/RecordRow";
import { TextField } from "@/components/ui/TextField";
import {
  SAMPLE_ACTION,
  SAMPLE_BANNER_BODY,
  SAMPLE_BANNER_TITLE,
  SAMPLE_CHECKBOX_LABEL,
  SAMPLE_CRUMB_CURRENT,
  SAMPLE_CRUMB_ROOT,
  SAMPLE_CRUMB_SECTION,
  SAMPLE_EMPTY,
  SAMPLE_FIELD_LABEL,
  SAMPLE_PROJECT_ID,
  SAMPLE_RADIO_LEGEND,
  SAMPLE_RADIO_OPTIONS,
  SAMPLE_RECORD_ID,
  SAMPLE_RECORD_TITLE,
} from "@/storybook/fixtures";

function SurfaceCard({
  title,
  children,
  plain = false,
}: {
  title: string;
  children: ReactNode;
  plain?: boolean;
}) {
  return (
    <section className={`appearance-card appearance-stack${plain ? " appearance-plain" : ""}`}>
      {plain ? null : <div className="appearance-texture" aria-hidden="true" />}
      {plain ? null : <p className="appearance-ornament muted small">Sample ornament</p>}
      <h2 style={{ margin: 0, fontSize: "1rem" }}>{title}</h2>
      {children}
    </section>
  );
}

function AppearanceSurfaces() {
  return (
    <div className="appearance-stack" style={{ maxWidth: "52rem" }}>
      <Breadcrumbs
        label="Sample trail"
        items={[
          { label: SAMPLE_CRUMB_ROOT, href: "#sample-library" },
          { label: SAMPLE_CRUMB_SECTION, href: "#sample-section" },
          { label: SAMPLE_CRUMB_CURRENT, current: true },
        ]}
      />
      <nav className="appearance-toolbar" aria-label="Sample navigation">
        <span className="appearance-nav-item">Sample Write</span>
        <span className="appearance-nav-item">Sample World</span>
        <span className="appearance-nav-item">Sample Series</span>
      </nav>

      <SurfaceCard title="Reference collection">
        <div className="appearance-toolbar">
          <article className="appearance-panel">Sample place card</article>
          <article className="appearance-panel">Sample custom card</article>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ minWidth: "36rem" }}>
            <tbody>
              <WorldRecordTableRow
                projectId={SAMPLE_PROJECT_ID}
                recordId={SAMPLE_RECORD_ID}
                title={SAMPLE_RECORD_TITLE}
                typeLabel="Sample type"
                authorityStatus="draft"
                currentRevision={1}
                isProtected={false}
              />
            </tbody>
          </table>
        </div>
      </SurfaceCard>

      <SurfaceCard title="Living World Profile">
        <p>Sample world summary for the catalogue.</p>
        <p className="muted small">Sample field: invented value</p>
      </SurfaceCard>

      <SurfaceCard title="Character profile">
        <p>Sample character notes for the catalogue.</p>
        <Checkbox label={SAMPLE_CHECKBOX_LABEL} defaultChecked />
      </SurfaceCard>

      <SurfaceCard title="Series books">
        <RecordFlexRow
          className="appearance-row"
          title="Sample book one"
          titleAs="strong"
          meta={<span className="muted small" style={{ marginLeft: "0.5rem" }}>Sample series</span>}
        />
        <RecordFlexRow
          className="appearance-row"
          title="Sample book two"
          titleAs="strong"
          meta={<span className="muted small" style={{ marginLeft: "0.5rem" }}>Sample series</span>}
        />
      </SurfaceCard>

      <section className="appearance-panel appearance-stack" data-manuscript="">
        <h2 style={{ margin: 0, fontSize: "1rem" }}>Manuscript workspace</h2>
        <p style={{ fontFamily: "var(--font-document)" }}>Sample manuscript sentence for the catalogue.</p>
      </section>

      <SurfaceCard title="Forms and status" plain>
        <Banner tone="info" title={SAMPLE_BANNER_TITLE}>
          {SAMPLE_BANNER_BODY}
        </Banner>
        <div className="appearance-fields">
          <TextField label={SAMPLE_FIELD_LABEL} defaultValue="Sample value" />
          <TextField label="Disabled field" defaultValue="Sample value" disabled />
        </div>
        <RadioGroup
          legend={SAMPLE_RADIO_LEGEND}
          name="surface-radio"
          value="beta"
          onValueChange={() => undefined}
          options={SAMPLE_RADIO_OPTIONS}
        />
        <div className="appearance-toolbar">
          <Button>{SAMPLE_ACTION}</Button>
          <Button variant="secondary">{SAMPLE_ACTION}</Button>
          <Button disabled>{SAMPLE_ACTION}</Button>
        </div>
        <dialog open className="appearance-panel appearance-plain" aria-label="Sample dialog">
          <p>Sample dialog copy.</p>
          <Button variant="secondary">Sample close</Button>
        </dialog>
        <EmptyState>{SAMPLE_EMPTY}</EmptyState>
      </SurfaceCard>
    </div>
  );
}

const meta = {
  title: "Appearance/Surfaces",
  component: AppearanceSurfaces,
} satisfies Meta<typeof AppearanceSurfaces>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MorningStudy: Story = {
  globals: { appearance: "light", family: "authors-study", density: "comfortable", atmosphere: "balanced" },
};

export const EveningStudy: Story = {
  globals: { appearance: "dark", family: "authors-study", density: "comfortable", atmosphere: "balanced" },
};

export const DaylightAtelier: Story = {
  globals: { appearance: "light", family: "literary-atelier", density: "comfortable", atmosphere: "balanced" },
};

export const TwilightAtelier: Story = {
  globals: { appearance: "dark", family: "literary-atelier", density: "comfortable", atmosphere: "balanced" },
};

export const Narrow: Story = {
  globals: { appearance: "light", family: "literary-atelier", density: "compact", atmosphere: "minimal" },
  render: () => (
    <div style={{ maxWidth: "22rem" }}>
      <AppearanceSurfaces />
    </div>
  ),
};
