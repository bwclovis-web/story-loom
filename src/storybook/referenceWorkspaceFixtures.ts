/** Invented UI-06 Storybook fixtures. No author titles, manuscript excerpts, or private images. */

import {
  emptyCharacterDevelopment,
  type CharacterDevelopment,
} from "@/domain/characterDevelopment";
import { emptyWorldProfile, type WorldProfile } from "@/domain/worldProfile";
import type { ReferenceCollectionCardModel } from "@/components/world/referenceWorkspaceUi/ReferenceCollectionCard";
import type { ReferenceCollectionTableRow } from "@/components/world/referenceWorkspaceUi/ReferenceCollectionTable";
import type { ReferenceDocumentSection } from "@/components/world/referenceWorkspaceUi/ReferenceDocument";
import { SAMPLE_PROJECT_ID } from "@/storybook/fixtures";

export const SAMPLE_REFERENCE_HREF = `/projects/${SAMPLE_PROJECT_ID}/records/rec_sample_catalogue`;

function svgUri(width: number, height: number, body: string): string {
  return (
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
    )
  );
}

/** Invented portrait asset, taller than wide. Not a private or author image. */
function portraitAsset(sky: string, coat: string, skin: string): string {
  return svgUri(
    180,
    240,
    `<rect width="180" height="240" fill="${sky}"/><ellipse cx="90" cy="86" rx="38" ry="44" fill="${skin}"/><path d="M28 240c10-62 34-92 62-92s52 30 62 92" fill="${coat}"/><rect x="0" y="198" width="180" height="42" fill="${coat}" opacity="0.35"/>`,
  );
}

/** Invented landscape asset, wider than tall. Not a private or author image. */
function landscapeAsset(sky: string, land: string, water: string): string {
  return svgUri(
    280,
    160,
    `<rect width="280" height="160" fill="${sky}"/><path d="M0 92 48 58l36 22 40-34 52 40 44-18 60 36v56H0z" fill="${land}"/><rect x="0" y="118" width="280" height="42" fill="${water}"/>`,
  );
}

export const SAMPLE_PORTRAIT_MARA = portraitAsset("#d9c7a8", "#79512e", "#c4a07a");
export const SAMPLE_PORTRAIT_SERA = portraitAsset("#c9b496", "#5c3d28", "#b08968");
export const SAMPLE_PLACE_QUAY = landscapeAsset("#c5d0c4", "#3f5a4c", "#6d8a86");
export const SAMPLE_PLACE_ARCHIVE = landscapeAsset("#d4cbb8", "#6a5340", "#8a7a62");
export const SAMPLE_MARK_GLASS = landscapeAsset("#d7cfc0", "#6b4a2b", "#8d7354");

function card(
  partial: Omit<ReferenceCollectionCardModel, "href" | "revision"> & { revision?: number },
): ReferenceCollectionCardModel {
  return {
    href: `/projects/${SAMPLE_PROJECT_ID}/records/${partial.id}`,
    revision: partial.revision ?? 1,
    ...partial,
  };
}

export const SAMPLE_CHARACTER_CARDS: ReferenceCollectionCardModel[] = [
  card({
    id: "rec_sample_mara",
    title: "Sample Mara Ellin",
    excerpt: "Invented harbour clerk who keeps the tide ledger and notices which lamps fail first.",
    typeLabel: "Characters",
    taxonomyLabel: "Protagonists",
    scopeLabel: "This book",
    authorityStatus: "draft",
    isProtected: false,
    imageSrc: SAMPLE_PORTRAIT_MARA,
    imageAlt: "Invented portrait mark for Sample Mara Ellin",
  }),
  card({
    id: "rec_sample_iven",
    title: "Sample Iven Quill with a deliberately long catalogue title for wrapping",
    excerpt: "Invented supporting courier. No portrait is required.",
    typeLabel: "Characters",
    taxonomyLabel: "Supporting characters",
    scopeLabel: "Series",
    homeLabel: "Sample home book",
    authorityStatus: "approved",
    isProtected: true,
    revision: 3,
  }),
  card({
    id: "rec_sample_sera",
    title: "Sample Sera Holt",
    excerpt: "Invented night-watch lead. Short excerpt.",
    typeLabel: "Characters",
    taxonomyLabel: "Supporting characters",
    scopeLabel: "This book",
    authorityStatus: "approved",
    isProtected: true,
    imageSrc: SAMPLE_PORTRAIT_SERA,
    imageAlt: "Invented portrait mark for Sample Sera Holt",
  }),
  card({
    id: "rec_sample_cast",
    title: "Sample harbour cast",
    excerpt:
      "Invented overview of quay workers, lamp-tenders, and ferry crews. Longer catalogue copy used to check excerpt wrapping across two or three lines without clipping.",
    typeLabel: "Characters",
    taxonomyLabel: "Reference group",
    scopeLabel: "Whole series",
    authorityStatus: "proposed",
    isProtected: false,
  }),
  card({
    id: "rec_sample_nell",
    title: "Sample Nell",
    excerpt: "Invented minor runner.",
    typeLabel: "Characters",
    taxonomyLabel: "Minor characters",
    scopeLabel: "Unassigned",
    authorityStatus: "unresolved",
    isProtected: false,
  }),
  card({
    id: "rec_sample_orrin",
    title: "Sample Orrin Pell",
    excerpt: "Invented archive clerk who files tide notices after the evening bell.",
    typeLabel: "Characters",
    taxonomyLabel: "Supporting characters",
    scopeLabel: "Series",
    homeLabel: "Sample home book",
    authorityStatus: "draft",
    isProtected: false,
    imageSrc: SAMPLE_PORTRAIT_MARA,
    imageAlt: "Invented portrait mark for Sample Orrin Pell",
  }),
];

export const SAMPLE_LOCATION_CARDS: ReferenceCollectionCardModel[] = [
  card({
    id: "rec_sample_quay",
    title: "Sample Lantern Quay",
    excerpt: "Invented stone quay used for catalogue reading cards, with evening lamps and a short ferry stair.",
    typeLabel: "Worldbuilding",
    taxonomyLabel: "Buildings",
    scopeLabel: "This book",
    authorityStatus: "proposed",
    isProtected: false,
    imageSrc: SAMPLE_PLACE_QUAY,
    imageAlt: "Invented place mark for Sample Lantern Quay",
  }),
  card({
    id: "rec_sample_archive",
    title: "Sample Tide Archive",
    excerpt: "Invented records hall. Empty optional profile fields stay hidden on the profile tab.",
    typeLabel: "Worldbuilding",
    taxonomyLabel: "Rooms",
    scopeLabel: "Unassigned",
    authorityStatus: "draft",
    isProtected: false,
    imageSrc: SAMPLE_PLACE_ARCHIVE,
    imageAlt: "Invented place mark for Sample Tide Archive",
  }),
  card({
    id: "rec_sample_stair",
    title: "Sample Ferry Stair with a long catalogue title for wrapping",
    excerpt: "Invented steps down to the ferry. No artwork.",
    typeLabel: "Worldbuilding",
    taxonomyLabel: "Landmarks",
    scopeLabel: "This book",
    authorityStatus: "approved",
    isProtected: true,
  }),
  card({
    id: "rec_sample_market",
    title: "Sample Salt Market",
    excerpt: "Invented morning market.",
    typeLabel: "Worldbuilding",
    taxonomyLabel: "Places",
    scopeLabel: "Series",
    homeLabel: "Sample home book",
    authorityStatus: "approved",
    isProtected: false,
    imageSrc: SAMPLE_PLACE_QUAY,
    imageAlt: "Invented place mark for Sample Salt Market",
  }),
  card({
    id: "rec_sample_watch",
    title: "Sample Watch House",
    excerpt:
      "Invented watch house above the quay, used to check a longer location excerpt that wraps without covering the metadata footer.",
    typeLabel: "Worldbuilding",
    taxonomyLabel: "Buildings",
    scopeLabel: "This book",
    authorityStatus: "proposed",
    isProtected: true,
  }),
  card({
    id: "rec_sample_cut",
    title: "Sample North Cut",
    excerpt: "Invented channel marker.",
    typeLabel: "Worldbuilding",
    taxonomyLabel: "Regions",
    scopeLabel: "Whole series",
    authorityStatus: "draft",
    isProtected: false,
    imageSrc: SAMPLE_PLACE_ARCHIVE,
    imageAlt: "Invented place mark for Sample North Cut",
  }),
];

export const SAMPLE_MAGIC_CARDS: ReferenceCollectionCardModel[] = [
  card({
    id: "rec_sample_glasswake",
    title: "Sample Glasswake",
    excerpt: "Invented working that cools lamp glass. Catalogue copy only.",
    typeLabel: "Worldbuilding",
    taxonomyLabel: "Systems",
    scopeLabel: "Whole series",
    authorityStatus: "approved",
    isProtected: false,
    revision: 2,
    imageSrc: SAMPLE_MARK_GLASS,
    imageAlt: "Invented mark for Sample Glasswake",
  }),
  card({
    id: "rec_sample_saltmark",
    title: "Sample Saltmark",
    excerpt: "Invented minor working. Cards stay genre-neutral.",
    typeLabel: "Rules & glossary",
    taxonomyLabel: "Abilities",
    scopeLabel: "This book",
    authorityStatus: "unresolved",
    isProtected: true,
  }),
  card({
    id: "rec_sample_bell",
    title: "Sample Bell-quiet with a deliberately long catalogue title for wrapping",
    excerpt: "Invented hush laid on a quay bell. No artwork.",
    typeLabel: "Worldbuilding",
    taxonomyLabel: "Systems",
    scopeLabel: "Series",
    homeLabel: "Sample home book",
    authorityStatus: "draft",
    isProtected: false,
  }),
  card({
    id: "rec_sample_wick",
    title: "Sample Wick-keep",
    excerpt: "Invented lamp charm.",
    typeLabel: "Rules & glossary",
    taxonomyLabel: "Abilities",
    scopeLabel: "This book",
    authorityStatus: "proposed",
    isProtected: false,
    imageSrc: SAMPLE_MARK_GLASS,
    imageAlt: "Invented mark for Sample Wick-keep",
  }),
  card({
    id: "rec_sample_tideglass",
    title: "Sample Tideglass",
    excerpt:
      "Invented material note for cooling glass after a working. Longer excerpt used to check wrapping beside optional artwork.",
    typeLabel: "Worldbuilding",
    taxonomyLabel: "Objects",
    scopeLabel: "Unassigned",
    authorityStatus: "approved",
    isProtected: true,
    imageSrc: SAMPLE_MARK_GLASS,
    imageAlt: "Invented mark for Sample Tideglass",
  }),
  card({
    id: "rec_sample_rule",
    title: "Sample harbour rule",
    excerpt: "Invented glossary line.",
    typeLabel: "Rules & glossary",
    taxonomyLabel: "Glossary",
    scopeLabel: "This book",
    authorityStatus: "draft",
    isProtected: false,
  }),
];

export function tableRowsFromCards(cards: readonly ReferenceCollectionCardModel[]): ReferenceCollectionTableRow[] {
  return cards.map((item) => ({
    id: item.id,
    href: item.href,
    title: item.title,
    typeLabel: item.typeLabel,
    taxonomyLabel: item.taxonomyLabel,
    scopeLabel: item.scopeLabel,
    homeLabel: item.homeLabel,
    homeHref: item.homeLabel ? item.href : null,
    authorityStatus: item.authorityStatus as ReferenceCollectionTableRow["authorityStatus"],
    revision: item.revision,
    isProtected: item.isProtected,
  }));
}

export const SAMPLE_LOCATION_FLAT_FIELDS = {
  parentPlace: "Sample harbour district",
  climate: "Invented cool maritime air",
};

export const SAMPLE_LOCATION_PROFILE: WorldProfile = {
  ...emptyWorldProfile(),
  definitionId: "category:locations",
  summary: "Invented quay used to review Living World Profile reading.",
  values: {
    layout: "A single stone walk with two lamp posts and a ferry stair at the north end.",
    atmosphere: "Salt, tar, and evening lamps.",
    access: "Open from the harbour road until the tide bell.",
    uses: "Ferry landing, lamp store, and evening notices.",
    distinctiveFeatures: "Two iron lamp posts and a tide-marked stair.",
  },
  fieldMeta: {
    summary: { approval: "draft", provenance: { origin: "author", note: "" } },
    "values.layout": { approval: "approved", provenance: { origin: "author", note: "" } },
    "values.atmosphere": { approval: "proposed", provenance: { origin: "imported", note: "" } },
    "values.access": { approval: "draft", provenance: { origin: "author", note: "" } },
    "values.uses": { approval: "draft", provenance: { origin: "author", note: "" } },
    "values.distinctiveFeatures": { approval: "approved", provenance: { origin: "extracted", note: "" } },
  },
};

export const SAMPLE_MAGIC_FLAT_FIELDS = {
  source: "Invented tideglass",
  limits: "Cannot wake dry stone.",
};

export const SAMPLE_MAGIC_PROFILE: WorldProfile = {
  ...emptyWorldProfile(),
  definitionId: "category:magic",
  summary: "Invented magic notes for the catalogue.",
  values: {
    workings: "Trace a wet circle and wait for the glass to clear.",
    costs: "The worker loses an hour of clear sight.",
  },
  fieldMeta: {
    summary: { approval: "approved", provenance: { origin: "author", note: "" } },
    "values.workings": { approval: "draft", provenance: { origin: "extracted", note: "" } },
  },
};

export const SAMPLE_CHARACTER_PROFILE: CharacterDevelopment = {
  ...emptyCharacterDevelopment(),
  importance: "protagonist",
  narrativeRole: "protagonist",
  foundation: {
    pronouns: "she/her",
    ancestry: "Invented harbour family",
    appearance: "Dark coat, tide-stained cuffs, and a ledger cord at the wrist.",
    physicalCharacteristics: "Lean, salt-weathered hands.",
    lifeStage: "Late twenties",
    publicRole: "Harbour clerk",
    privateSelf: "Keeps a private count of missed lamps.",
    occupation: "Tide-ledger clerk",
    culturalIdentity: "Invented quay custom",
    formativeBackground: "Raised above the ferry stair.",
    externalGoal: "Keep the evening lamps listed before the tide turns.",
  },
  voice: {
    ...emptyCharacterDevelopment().voice,
    diction: "Short harbour sentences.",
    verbalHabits: "Names the tide before the hour.",
  },
  behavior: {
    ...emptyCharacterDevelopment().behavior,
    habits: "Checks the ledger twice after the bell.",
    underPressure: "Goes quiet and recounts the lamps.",
  },
  capabilities: {
    skills: "Tide tables, lamp inventory, ferry tallies.",
    limitations: "Will not leave the quay during a counted tide.",
    magicalAbilities: "",
    equipment: "Tide ledger and lamp key.",
    linkedRecordIds: [],
  },
  psychology: {
    ...emptyCharacterDevelopment().psychology,
    coreDesire: "Keep the harbour accounted for.",
    coreFear: "A missed lamp on a counted night.",
    values: "Accurate notices, even when they inconvenience her.",
  },
  fieldMeta: {
    "foundation.appearance": { approval: "approved", provenance: { origin: "author", note: "" } },
    "foundation.occupation": { approval: "draft", provenance: { origin: "author", note: "" } },
    "capabilities.skills": { approval: "proposed", provenance: { origin: "imported", note: "" } },
  },
};

export const SAMPLE_DOCUMENT_SECTIONS: ReferenceDocumentSection[] = [
  {
    id: "doc-overview",
    heading: "Overview",
    level: 2,
    paragraphs: ["Invented reference prose for the catalogue workspace. This is not manuscript text."],
  },
  {
    id: "doc-approach",
    heading: "Approach [APPROVED FRAMEWORK]",
    level: 2,
    paragraphs: ["The status tag stays word for word beside the heading title."],
  },
  {
    id: "doc-lamps",
    heading: "Lamp notes",
    level: 3,
    paragraphs: ["Nested headings indent from the top visible level. Numbering is presentational only."],
  },
  {
    id: "doc-closing",
    heading: "Closing",
    level: 2,
    paragraphs: ["Document edit and profile edit stay separate."],
  },
];

export const SAMPLE_LONG_DOCUMENT_SECTIONS: ReferenceDocumentSection[] = [
  {
    id: "long-overview",
    heading: "Overview",
    level: 2,
    paragraphs: [
      "Invented harbour reference for the split reading gallery. Sample Lantern Quay is a stone landing used by evening ferries, lamp crews, and the tide clerk.",
      "This prose is catalogue copy only. It is long enough to scroll beside a populated profile without becoming manuscript text.",
    ],
  },
  {
    id: "long-approach",
    heading: "Approach [APPROVED FRAMEWORK]",
    level: 2,
    paragraphs: [
      "The status tag stays word for word beside the heading title. Readers reach the quay from the harbour road, then take the ferry stair if the tide is out.",
    ],
  },
  {
    id: "long-lamps",
    heading: "Lamp notes",
    level: 3,
    paragraphs: [
      "Nested headings indent from the top visible level. The two iron posts are counted separately from the stair lamp.",
    ],
  },
  {
    id: "long-tides",
    heading: "Tide notes",
    level: 2,
    paragraphs: [
      "The clerk lists missed lamps after the evening bell. A counted tide is not closed until both posts and the stair lamp are marked.",
      "Ferry crews wait on the lower step when the water covers the first tread. Notices stay on the archive hook, not in this document.",
    ],
  },
  {
    id: "long-closing",
    heading: "Closing",
    level: 2,
    paragraphs: ["Document edit and profile edit stay separate. Split view remains read-only."],
  },
];

export const SAMPLE_CHARACTER_DOCUMENT_SECTIONS: ReferenceDocumentSection[] = [
  {
    id: "char-overview",
    heading: "Overview",
    level: 2,
    paragraphs: [
      "Invented dossier prose for Sample Mara Ellin. She keeps the tide ledger and walks the quay after the evening bell.",
      "This is catalogue copy for the character workspace. It is not manuscript text.",
      "The ledger stays on the archive hook until the last ferry returns. She writes the lamp count twice so a missed mark is obvious.",
      "Evening readers use this longer overview to scroll the document pane without moving the character profile beside it.",
    ],
  },
  {
    id: "char-background",
    heading: "Background",
    level: 2,
    paragraphs: [
      "She was raised above the ferry stair and learned the lamp count before she learned the ferry tallies.",
      "The stair rail still carries the chalk marks she used as a child. Those marks are catalogue colour only.",
      "On fog nights she counts by sound: the bell, the chain, and the ferry horn from the outer posts.",
    ],
  },
  {
    id: "char-habits",
    heading: "Habits",
    level: 3,
    paragraphs: ["Nested headings indent from the top visible level. She checks the ledger twice after the bell."],
  },
  {
    id: "char-work",
    heading: "Harbour work",
    level: 2,
    paragraphs: [
      "On counted nights she lists each lamp, the stair, and the ferry crew before she closes the ledger.",
      "If a lamp is missed she writes the hour and the tide, then walks the quay again.",
      "The crew leave a wet rope on the third post when the tide covers the lower step.",
      "She copies the rope mark into the ledger and leaves the original notice on the archive hook.",
    ],
  },
  {
    id: "char-closing",
    heading: "Closing",
    level: 2,
    paragraphs: [
      "Document edit and character-profile edit stay separate.",
      "This short closing section must still become current when the document pane reaches the bottom.",
    ],
  },
];
