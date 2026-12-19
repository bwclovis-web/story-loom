"use client";

import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CharacterProfile } from "./CharacterProfile";
import { LivingWorldProfile } from "./LivingWorldProfile";
import { ReferenceCollection } from "./ReferenceCollection";
import { ReferenceDocument } from "./ReferenceDocument";
import { ReferenceSplitView } from "./ReferenceSplitView";
import { ReferenceWorkspaceShell } from "./ReferenceWorkspaceShell";
import { getBuiltinWorldProfileDefinition } from "@/world/worldProfileRegistry";
import {
  SAMPLE_CHARACTER_CARDS,
  SAMPLE_CHARACTER_DOCUMENT_SECTIONS,
  SAMPLE_CHARACTER_PROFILE,
  SAMPLE_DOCUMENT_SECTIONS,
  SAMPLE_LOCATION_CARDS,
  SAMPLE_LOCATION_FLAT_FIELDS,
  SAMPLE_LOCATION_PROFILE,
  SAMPLE_LONG_DOCUMENT_SECTIONS,
  SAMPLE_MAGIC_CARDS,
  SAMPLE_MAGIC_FLAT_FIELDS,
  SAMPLE_MAGIC_PROFILE,
  SAMPLE_PLACE_QUAY,
  SAMPLE_PORTRAIT_MARA,
  tableRowsFromCards,
} from "@/storybook/referenceWorkspaceFixtures";
import "./referenceWorkspace.css";

const LOCATION_DEFINITION = getBuiltinWorldProfileDefinition("category:locations");
const MAGIC_DEFINITION = getBuiltinWorldProfileDefinition("category:magic");

function CollectionStory({
  cards,
  caption,
  initialView = "cards",
}: {
  cards: typeof SAMPLE_CHARACTER_CARDS;
  caption: string;
  initialView?: "cards" | "list";
}) {
  const [view, setView] = useState<"cards" | "list">(initialView);
  return (
    <ReferenceCollection
      cards={cards}
      tableRows={tableRowsFromCards(cards)}
      view={view}
      tableCaption={caption}
      onViewChange={setView}
    />
  );
}

function WorkspaceStory({
  title,
  cardsTitle,
  profile,
}: {
  title: string;
  cardsTitle: string;
  profile: "world" | "character" | "none";
}) {
  const character = profile === "character";
  return (
    <ReferenceWorkspaceShell
      title={title}
      identity={{
        thumbnailSrc: character ? SAMPLE_PORTRAIT_MARA : SAMPLE_PLACE_QUAY,
        thumbnailAlt: character ? "Invented portrait mark for Sample Mara Ellin" : "Invented place mark for Sample Lantern Quay",
        typeLabel: cardsTitle,
        kindLabel: character ? "Character" : profile === "world" ? "Place" : null,
        authorityStatus: "draft",
        isProtected: false,
        revision: 2,
      }}
      visibility={{
        profile: profile === "world" ? "world" : profile === "character" ? "character" : false,
        established: true,
      }}
      profileKind={character ? "character" : "world"}
      splitAvailable={profile !== "none"}
      splitView={
        <ReferenceSplitView
          profileKind={character ? "character" : "world"}
          documentPane={
            <ReferenceDocument
              title={title}
              sections={character ? SAMPLE_CHARACTER_DOCUMENT_SECTIONS : SAMPLE_LONG_DOCUMENT_SECTIONS}
              compactNav
              showTitle={false}
            />
          }
          profilePane={
            character ? (
              <CharacterProfile
                profile={SAMPLE_CHARACTER_PROFILE}
                editable={false}
                sectionNav="horizontal"
                artworkSrc={SAMPLE_PORTRAIT_MARA}
                artworkAlt="Invented portrait mark for Sample Mara Ellin"
              />
            ) : (
              <LivingWorldProfile
                profile={SAMPLE_LOCATION_PROFILE}
                definition={LOCATION_DEFINITION}
                flatFields={SAMPLE_LOCATION_FLAT_FIELDS}
                editable={false}
                sectionNav="horizontal"
                artworkSrc={SAMPLE_PLACE_QUAY}
                artworkAlt="Invented place mark for Sample Lantern Quay"
              />
            )
          }
        />
      }
      panels={{
        document: (
          <ReferenceDocument
            title={title}
            sections={character ? SAMPLE_CHARACTER_DOCUMENT_SECTIONS : SAMPLE_LONG_DOCUMENT_SECTIONS}
            showTitle={false}
            artworkSrc={character ? SAMPLE_PORTRAIT_MARA : SAMPLE_PLACE_QUAY}
            artworkAlt={character ? "Invented portrait mark for Sample Mara Ellin" : "Invented place mark for Sample Lantern Quay"}
          />
        ),
        profile:
          profile === "character" ? (
            <CharacterProfile
              profile={SAMPLE_CHARACTER_PROFILE}
              artworkSrc={SAMPLE_PORTRAIT_MARA}
              artworkAlt="Invented portrait mark for Sample Mara Ellin"
            />
          ) : profile === "world" ? (
            <LivingWorldProfile
              profile={SAMPLE_LOCATION_PROFILE}
              definition={LOCATION_DEFINITION}
              flatFields={SAMPLE_LOCATION_FLAT_FIELDS}
              artworkSrc={SAMPLE_PLACE_QUAY}
              artworkAlt="Invented place mark for Sample Lantern Quay"
            />
          ) : undefined,
        images: <p className="rw-muted">Invented images panel. No private artwork.</p>,
        relationships: <p className="rw-muted">Invented relationships panel. No new links.</p>,
        established: <p className="rw-muted">Invented established-in panel.</p>,
      }}
    />
  );
}

const meta = {
  title: "Reference workspace/UI-06",
  tags: ["autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const RW01ProfileRead: Story = {
  name: "RW-01 Profile read",
  render: () => (
    <CharacterProfile
      profile={SAMPLE_CHARACTER_PROFILE}
      artworkSrc={SAMPLE_PORTRAIT_MARA}
      artworkAlt="Invented portrait mark for Sample Mara Ellin"
    />
  ),
};

export const RW01LocationProfile: Story = {
  name: "RW-01 Location profile",
  render: () => (
    <LivingWorldProfile
      profile={SAMPLE_LOCATION_PROFILE}
      definition={LOCATION_DEFINITION}
      flatFields={SAMPLE_LOCATION_FLAT_FIELDS}
      artworkSrc={SAMPLE_PLACE_QUAY}
      artworkAlt="Invented place mark for Sample Lantern Quay"
    />
  ),
};

export const RW02ProfileEdit: Story = {
  name: "RW-02 Profile edit",
  render: () => (
    <CharacterProfile
      profile={SAMPLE_CHARACTER_PROFILE}
      mode="edit"
      isProtected
      artworkSrc={SAMPLE_PORTRAIT_MARA}
      artworkAlt="Invented portrait mark for Sample Mara Ellin"
    />
  ),
};

export const RW02SiblingReadOnly: Story = {
  name: "RW-02 Sibling read-only",
  render: () => (
    <LivingWorldProfile
      profile={SAMPLE_MAGIC_PROFILE}
      definition={MAGIC_DEFINITION}
      flatFields={SAMPLE_MAGIC_FLAT_FIELDS}
      siblingHomeBook="Sample home book"
    />
  ),
};

export const RW03SplitView: Story = {
  name: "RW-03 Optional split",
  render: () => (
    <ReferenceSplitView
      profileKind="character"
      documentPane={
        <ReferenceDocument
          title="Sample Mara Ellin"
          sections={SAMPLE_CHARACTER_DOCUMENT_SECTIONS}
          compactNav
          showTitle={false}
        />
      }
      profilePane={
        <CharacterProfile
          profile={SAMPLE_CHARACTER_PROFILE}
          editable={false}
          sectionNav="horizontal"
          artworkSrc={SAMPLE_PORTRAIT_MARA}
          artworkAlt="Invented portrait mark for Sample Mara Ellin"
        />
      }
    />
  ),
};

export const RW03NarrowFallback: Story = {
  name: "RW-03 Narrow tab fallback",
  render: () => (
    <div style={{ maxWidth: 390 }}>
      <ReferenceSplitView
        forceNarrow
        profileKind="character"
        documentPane={
          <ReferenceDocument
            title="Sample Mara Ellin"
            sections={SAMPLE_CHARACTER_DOCUMENT_SECTIONS}
            narrow
            showTitle={false}
          />
        }
        profilePane={
          <CharacterProfile
            profile={SAMPLE_CHARACTER_PROFILE}
            editable={false}
            narrow
            sectionNav="horizontal"
            artworkSrc={SAMPLE_PORTRAIT_MARA}
            artworkAlt="Invented portrait mark for Sample Mara Ellin"
          />
        }
      />
    </div>
  ),
};

export const RW04SecondaryTable: Story = {
  name: "RW-04 Secondary table",
  render: () => (
    <CollectionStory cards={SAMPLE_LOCATION_CARDS} caption="Invented location references" initialView="list" />
  ),
};

export const RW04NarrowTable: Story = {
  name: "RW-04 Narrow table reflow",
  render: () => (
    <div style={{ maxWidth: 390 }}>
      <CollectionStory cards={SAMPLE_LOCATION_CARDS} caption="Invented location references" initialView="list" />
    </div>
  ),
};

export const RW05CharacterCards: Story = {
  name: "RW-05 Character cards",
  render: () => <CollectionStory cards={SAMPLE_CHARACTER_CARDS} caption="Invented character references" />,
};

export const RW05NarrowCards: Story = {
  name: "RW-05 Narrow character cards",
  render: () => (
    <div style={{ maxWidth: 390 }}>
      <CollectionStory cards={SAMPLE_CHARACTER_CARDS} caption="Invented character references" />
    </div>
  ),
};

export const RW06LocationCards: Story = {
  name: "RW-06 Location cards",
  render: () => <CollectionStory cards={SAMPLE_LOCATION_CARDS} caption="Invented location references" />,
};

export const RW07MagicCards: Story = {
  name: "RW-07 Magic cards",
  render: () => <CollectionStory cards={SAMPLE_MAGIC_CARDS} caption="Invented magic references" />,
};

export const SEL01TabbedWorkspace: Story = {
  name: "SEL-01 Tabbed workspace",
  render: () => <WorkspaceStory title="Sample Lantern Quay" cardsTitle="Worldbuilding" profile="world" />,
};

export const SEL01CharacterWorkspace: Story = {
  name: "SEL-01 Character workspace",
  render: () => <WorkspaceStory title="Sample Mara Ellin" cardsTitle="Characters" profile="character" />,
};

export const SEL02Navigator: Story = {
  name: "SEL-02 Section navigator",
  render: () => (
    <ReferenceDocument
      title="Sample Lantern Quay"
      sections={SAMPLE_LONG_DOCUMENT_SECTIONS}
      artworkSrc={SAMPLE_PLACE_QUAY}
      artworkAlt="Invented place mark for Sample Lantern Quay"
    />
  ),
};

export const SEL02NarrowNavigator: Story = {
  name: "SEL-02 Narrow navigator",
  render: () => (
    <div style={{ maxWidth: 390 }}>
      <ReferenceDocument
        title="Sample Lantern Quay"
        sections={SAMPLE_LONG_DOCUMENT_SECTIONS}
        narrow
        artworkSrc={SAMPLE_PLACE_QUAY}
        artworkAlt="Invented place mark for Sample Lantern Quay"
      />
    </div>
  ),
};

export const SEL03Collection: Story = {
  name: "SEL-03 Cards default",
  render: () => <CollectionStory cards={SAMPLE_LOCATION_CARDS} caption="Invented location references" />,
};

export const FourAppearances: Story = {
  name: "Four accepted appearances",
  render: () => (
    <div className="rw-appearance-grid">
      {(
        [
          ["authors-study", "light", "Author's Study Light"],
          ["authors-study", "dark", "Author's Study Dark"],
          ["literary-atelier", "light", "Literary Atelier Light"],
          ["literary-atelier", "dark", "Literary Atelier Dark"],
        ] as const
      ).map(([family, appearance, label]) => (
        <section key={label} className="rw-appearance-swatch" data-preview-family={family} data-theme={appearance}>
          <p className="rw-muted">{label}</p>
          <CollectionStory cards={SAMPLE_CHARACTER_CARDS.slice(0, 2)} caption={label} />
        </section>
      ))}
    </div>
  ),
};
