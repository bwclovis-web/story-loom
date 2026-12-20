import Link from "next/link";
import { Banner } from "@/components/ui/Banner";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { MarkdownView } from "@/components/MarkdownView";
import { CanonBadge } from "@/components/Badges";
import type { RecordView } from "@/domain/records";
import { isRecordType, RECORD_TYPE_LABELS } from "@/domain/recordTypes";
import { ReferenceInfobox } from "@/components/world/ReferenceInfobox";
import type { ProofreadConfig } from "@/components/writing/Proofreader";
import type { DictionaryWord } from "@/spelling/dictionary";
import { SERIES, WORLD } from "@/ui/labels";
import { buildReferenceInfobox } from "@/world/referenceInfobox";
import { seriesBookLabel, seriesRecordHref, type SeriesHomeRef } from "@/world/seriesHome";
import type { KindTemplateView } from "@/world/kindTemplates";
import { parseMarkdown } from "@/writing/markdownParse";
import type { SpellChecker, SpellingLanguage } from "@/writing/spelling";
import { RecordEditor } from "@/app/projects/[projectId]/records/[recordId]/RecordForms";
import { saveSeriesSharedRecordAction } from "@/app/projects/[projectId]/records/[recordId]/seriesSharedActions";
import { WorldProfileSection } from "@/app/projects/[projectId]/records/[recordId]/WorldProfileSection";
import { CharacterDevelopmentSection } from "@/app/projects/[projectId]/records/[recordId]/CharacterDevelopmentSection";
import type { JsonObject } from "@/domain/json";
import { ReferenceWorkspace } from "@/components/world/ReferenceWorkspace";
import { SectionNavigator } from "@/components/world/referenceWorkspaceUi";
import "@/components/world/referenceWorkspaceUi/referenceWorkspace.css";
import { getDb } from "@/server/db";
import { listRecordImages, recordImagePublicPath } from "@/server/services/imageService";
import { referenceTabVisibility } from "@/world/referenceTabs";
import { worldKindDisplayFromFields } from "@/world/worldKinds";

/** A series reference opened from a sibling book. Linking and trash stay on the home book. */
export async function SeriesSharedRecord({
  viewingProjectId,
  record,
  home,
  kindTemplates,
  crossEditing,
  editor,
}: {
  viewingProjectId: string;
  record: RecordView;
  home: SeriesHomeRef;
  kindTemplates: readonly KindTemplateView[];
  crossEditing: boolean;
  editor?: {
    spellingLanguage: SpellingLanguage;
    spellChecker: SpellChecker;
    dictionaryWords: DictionaryWord[];
    proofread: ProofreadConfig;
  };
}) {
  const book = seriesBookLabel(home);
  const recordHref = `/projects/${encodeURIComponent(viewingProjectId)}/records/${encodeURIComponent(record.id)}`;
  const infobox = buildReferenceInfobox({
    projectId: home.projectId,
    record,
    bookOrderIds: [],
    crossRefs: { defined: [], files: [], ids: [], mentionedBy: [], names: [], namedIn: [], nameForms: [] },
    acceptedFacts: [],
    placeRelations: null,
    recordRelations: null,
    placements: [],
    kindTemplates,
  });

  if (crossEditing && editor) {
    return (
      <>
        <Banner>{SERIES.crossEditWarning(book)}</Banner>
        <p className="row small muted">
          <span>{RECORD_TYPE_LABELS[record.type]}</span>
          <CanonBadge status={record.authorityStatus} />
          <span>{SERIES.homeBadge(book)}</span>
        </p>
        <RecordEditor
          key={record.currentRevision}
          projectId={viewingProjectId}
          recordId={record.id}
          recordType={record.type}
          revision={record.currentRevision}
          title={record.title}
          body={record.body}
          fieldsJson={JSON.stringify(record.fields, null, 2)}
          authorityStatus={record.authorityStatus}
          isProtected={record.protected}
          isChapter={false}
          otherChaptersWords={null}
          spellingLanguage={editor.spellingLanguage}
          spellChecker={editor.spellChecker}
          dictionaryWords={editor.dictionaryWords}
          proofread={editor.proofread}
          kindTemplates={kindTemplates}
          saveAction={saveSeriesSharedRecordAction}
        />
        <p className="row small muted">
          <ButtonLink href={seriesRecordHref(home.projectId, record.id)} variant="secondary">
            {SERIES.editIn(book)}
          </ButtonLink>
        </p>
      </>
    );
  }

  const db = getDb();
  const images = (await listRecordImages(db, home.projectId, record.id)) ?? [];
  const primaryImage = images.find((image) => image.isPrimary) ?? images[0] ?? null;
  const doc = parseMarkdown(record.body);
  const visibility = referenceTabVisibility(record.type);
  const typeLabel = isRecordType(record.type) ? RECORD_TYPE_LABELS[record.type] : record.type;
  const kindLabel = worldKindDisplayFromFields(record.fields);
  const homeHref = seriesRecordHref(home.projectId, record.id);

  const documentPanel = (
    <div className="rw-root rw-document-layout reference-document-layout">
      <SectionNavigator headings={doc.headings} />
      <article className="rw-document reference-doc" aria-label={record.title}>
        {infobox ? <ReferenceInfobox model={infobox} /> : null}
        {doc.blocks.length ? <MarkdownView doc={doc} className="document" /> : <p className="muted">{WORLD.emptyDocument}</p>}
      </article>
    </div>
  );

  const splitDocumentPanel = (
    <div className="rw-root rw-document-layout rw-document-compact reference-document-layout">
      <SectionNavigator headings={doc.headings} compact />
      <article className="rw-document reference-doc" aria-label={record.title}>
        {doc.blocks.length ? <MarkdownView doc={doc} className="document" /> : <p className="muted">{WORLD.emptyDocument}</p>}
      </article>
    </div>
  );

  const profilePanel =
    visibility.profile === "world" ? (
      <WorldProfileSection
        projectId={viewingProjectId}
        recordId={record.id}
        recordType={record.type}
        revision={record.currentRevision}
        body={record.body}
        fields={record.fields as JsonObject}
        editable={false}
        seriesHome={home}
        isProtected={record.protected}
        homeProjectId={home.projectId}
      />
    ) : visibility.profile === "character" ? (
      <CharacterDevelopmentSection projectId={home.projectId} recordId={record.id} readOnly />
    ) : null;

  return (
    <>
      <Banner>
        {SERIES.readOnly(book)}{" "}
        <Link href={homeHref}>{SERIES.editIn(book)}</Link>
      </Banner>
      <ReferenceWorkspace
        recordHref={recordHref}
        editing={false}
        canvasPath={null}
        visibility={visibility}
        editHref={homeHref}
        editLabel={SERIES.editIn(book)}
        moreItems={[
          { href: homeHref, label: SERIES.editIn(book) },
          { href: `${recordHref}?edit=cross`, label: SERIES.editHereCrossBook },
        ]}
        identity={{
          thumbnailSrc: primaryImage ? recordImagePublicPath(viewingProjectId, primaryImage.id) : null,
          thumbnailAlt: primaryImage?.altText || primaryImage?.caption || record.title,
          typeLabel,
          kindLabel,
          authorityStatus: record.authorityStatus,
          isProtected: record.protected,
          revision: record.currentRevision,
        }}
        panels={{
          document: documentPanel,
          profile: profilePanel ?? undefined,
          images: images.length ? (
            <ul className="rw-card-grid">
              {images.map((image) => (
                <li key={image.id}>
                  <img
                    src={recordImagePublicPath(viewingProjectId, image.id)}
                    alt={image.altText || image.caption || record.title}
                    className="rw-identity-thumb"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">{WORLD.noInspectorImages}</p>
          ),
          relationships: (
            <p className="small muted">{SERIES.readOnly(book)}</p>
          ),
        }}
        splitPanels={profilePanel ? { document: splitDocumentPanel, profile: profilePanel } : undefined}
        profileEditable={false}
      />
      <p className="row">
        <ButtonLink href={homeHref}>{SERIES.editIn(book)}</ButtonLink>
        <ButtonLink href={`${recordHref}?edit=cross`} variant="secondary">
          {SERIES.editHereCrossBook}
        </ButtonLink>
      </p>
    </>
  );
}
