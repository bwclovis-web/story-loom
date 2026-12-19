import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import type { ReferencePickerEntry } from "@/domain/referencePicker";
import { ReferencePicker, type ReferencePickerProps } from "./ReferencePicker";

const HARBOR: ReferencePickerEntry = {
  id: "rec_sample_harbor",
  title: "Sample Harbor",
  type: "worldbuilding",
  typeLabel: "Worldbuilding",
  category: "Place",
  aliases: ["Sample quay"],
  availability: "this-book",
  homeLabel: null,
  excerpt: "Invented harbor note for the catalogue.",
};

const HARBOR_VARIANT: ReferencePickerEntry = {
  id: "rec_sample_harbor_north",
  title: "Sample Harbor",
  type: "character_dossier",
  typeLabel: "Character dossier",
  category: "Characters",
  aliases: ["North"],
  availability: "series",
  homeLabel: "Sample sibling",
  excerpt: "Invented variant note. The record id is the stable name.",
};

const LAMP: ReferencePickerEntry = {
  id: "rec_sample_lamp",
  title: "Sample Lamp",
  type: "worldbuilding",
  typeLabel: "Worldbuilding",
  category: "Objects",
  aliases: [],
  availability: "this-book",
  homeLabel: null,
  excerpt: "",
};

function Frame({
  initialPreview,
  ...props
}: ReferencePickerProps & { initialPreview?: ReferencePickerEntry | null }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [preview, setPreview] = useState<ReferencePickerEntry | null>(initialPreview ?? null);
  return (
    <ReferencePicker
      {...props}
      open
      linkedIds={selected ? [selected, ...props.linkedIds] : props.linkedIds}
      preview={preview}
      previewState={preview ? "ready" : props.previewState}
      onClose={() => undefined}
      onSelect={(entry) => setSelected(entry.id)}
      onPreview={(entry) => setPreview(entry)}
    />
  );
}

const meta = {
  title: "References/ReferencePicker",
  component: ReferencePicker,
} satisfies Meta<typeof ReferencePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

const baseArgs: ReferencePickerProps = {
  open: true,
  projectId: "prj_sample_picker",
  entries: [HARBOR, HARBOR_VARIANT, LAMP],
  loading: false,
  error: false,
  seriesMember: true,
  linkedIds: [],
  preview: null,
  previewState: "idle",
  onClose: () => undefined,
  onSelect: () => undefined,
  onPreview: () => undefined,
};

export const Results: Story = {
  args: baseArgs,
  render: (args) => <Frame {...args} />,
};

export const Standalone: Story = {
  args: { ...baseArgs, entries: [HARBOR, LAMP], seriesMember: false },
  render: (args) => <Frame {...args} />,
};

export const Loading: Story = {
  args: { ...baseArgs, entries: [], loading: true },
  render: (args) => <Frame {...args} />,
};

export const Empty: Story = {
  args: { ...baseArgs, entries: [], seriesMember: false, createHref: "#sample-create" },
  render: (args) => <Frame {...args} />,
};

export const LoadError: Story = {
  args: { ...baseArgs, entries: [], error: true },
  render: (args) => <Frame {...args} />,
};

export const AlreadyLinked: Story = {
  args: { ...baseArgs, linkedIds: [HARBOR.id] },
  render: (args) => <Frame {...args} />,
};

export const AllowedTypes: Story = {
  args: { ...baseArgs, allowedTypes: ["worldbuilding"] },
  render: (args) => <Frame {...args} />,
};

export const Preview: Story = {
  args: { ...baseArgs, preview: HARBOR, previewState: "ready" },
  render: (args) => <Frame {...args} initialPreview={HARBOR} />,
};
