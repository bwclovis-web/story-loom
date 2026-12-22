import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ProjectPageHeader } from "@/components/library/ProjectPageHeader";
import { Banner } from "@/components/ui/Banner";
import { ButtonLink } from "@/components/ui/Atoms/Button";
import { SeriesSharedRecord } from "@/components/world/SeriesSharedRecord";
import { WritingProgressStrip } from "@/components/writing/WritingProgressStrip";
import { ContentClassBadge, ProtectionBadge, RevisionBadge, StatusBadge } from "@/components/Badges";
import type { RecordView } from "@/domain/records";
import { isManuscriptType, isRecordType, RECORD_TYPE_LABELS } from "@/domain/recordTypes";
import { PROOFREAD_INSTRUCTIONS } from "@/proofread/prompt";
import { getAssistantConfig } from "@/server/assistantConfig";
import { getDb } from "@/server/db";
import { listPendingProposalsForRecord } from "@/server/services/assistantProposalService";
import { NotFoundError } from "@/server/services/errors";
import { getBoard } from "@/server/services/boardService";
import { getWorldMap } from "@/server/services/worldMapService";
import { listLinkedReferences, listLinkingRecords } from "@/server/services/linkService";
import { canCreateSimpleReferenceLink } from "@/domain/referenceConnectivity";
import { listExplicitLinksForRecord } from "@/server/services/referenceConnectivityService";
import { ExplicitLinksPanel } from "./ExplicitLinksPanel";
import { listSceneLocationsForManuscript } from "@/server/services/sceneLocationService";
import { listRecordImages } from "@/server/services/imageService";
import { listEstablishedFactsForSubject } from "@/server/services/establishedFactService";
import { listPlaceRelationsForRecord } from "@/server/services/placeRelationService";
import {
  isRecordRelationEndpoint,
  listRecordRelationEndpointChoices,
  listRecordRelationsForRecord,
  recordShowsRecordRelations,
} from "@/server/services/recordRelationService";
import { listRecordPlacements } from "@/server/services/referencePlacementService";
import { listPromptPresets } from "@/server/services/promptPresetService";
import { listReadingPins, resolvePinScope } from "@/server/services/readingPinService";
import { listImportedFilesForRecord } from "@/server/services/markdownImportService";
import { PROOFREAD_SCHEMA_CHARS } from "@/server/services/proofreadService";
import {
  getRecord,
  listCodexEntries,
  listNotes,
  listRecordsInside,
  listReferenceChoices,
  listManuscriptNav,
  listScenesInChapter,
  listRevisions,
  type RevisionWithSource,
} from "@/server/services/recordService";
import { listProjectCoverHashes } from "@/server/services/coverService";
import { findProject, listSeriesBookProjects } from "@/server/services/projectService";
import { parseCanvasReturn } from "@/world/canvasReturn";
import { getSeriesSharedRecord, listAvailableReferences } from "@/server/services/seriesBibleService";
import { listWorldKindTemplates } from "@/server/services/worldKindTemplateService";
import { listOpenReviewItemsForRecord } from "@/server/services/reviewService";
import {
  listAttachableRewriteSources,
  listManuscriptDrafts,
  listRewriteSources,
  resolveDraftScope,
} from "@/server/services/draftService";
import { manuscriptWordCounts, sumWordCounts } from "@/server/services/wordCountService";
import { dictionaryWordsForProject } from "@/server/services/dictionaryService";
import { getSpellChecker, getSpellingLanguage } from "@/server/spelling";
import { loadCrossRefIndex } from "@/server/services/crossRefService";
import { listMentionedBy } from "@/server/services/mentionedByService";
import { buildWritingProgress } from "@/server/services/writingProgressService";
import { getSynopsis, listMarginComments } from "@/server/services/manuscriptAnnotationService";
import { developmentCuesForManuscript } from "@/server/services/characterDevelopmentService";
import { listContinuityLedger } from "@/server/services/continuityService";
import { listWeaveBeatsForManuscript } from "@/server/services/weaveService";
import { DesignationLine } from "@/components/series/DesignationLine";
import { readProjectSeriesContext } from "@/server/services/seriesWorkspaceService";
import { manuscriptEyebrow } from "@/ui/library";
import { MANUSCRIPT_REVIEW, RECORD, SENSORY_ANALYSIS, SHELL, STYLE_CHECK, WORLD, WRITE, XREF } from "@/ui/labels";
import { buildManuscriptTree, manuscriptIdsInBookOrder } from "@/ui/manuscriptTree";
import { buildReferenceInfobox } from "@/world/referenceInfobox";
import { crossRefsFor, type RecordCrossRefs } from "@/writing/crossRefs";
import { splitOptionsFromTree } from "@/writing/splitPeers";
import { resolveStyleRangeFromQuery, styleCheckNameTerms, styleSavedBodyIdentity } from "@/writing/styleCheck";
import {
  manuscriptSavedBodyIdentity,
  parseManuscriptRangeQuery,
  resolveManuscriptOccurrenceSelection,
} from "@/writing/manuscriptAnalysis";
import {
  parseSensoryRangeQuery,
  resolveSensoryOccurrenceSelection,
  sensorySavedBodyIdentity,
} from "@/writing/sensoryAnalysis";
import { CrossRefsPanel } from "@/components/CrossRefsPanel";
import { CompareSection, HistorySection, ProtectionSection, StatusSection, TrashSection, type InsideRecord } from "./RecordSections";
import { ReferenceView } from "./ReferenceView";
import { SensoryWritePanel } from "@/components/writing/SensoryWritePanel";
import { WriteEditor } from "./WriteEditor";

export const dynamic = "force-dynamic";

export default async function RecordPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string; recordId: string }>;
  searchParams: Promise<{
    from?: string;
    to?: string;
    edit?: string;
    find?: string;
    case?: string;
    styleStart?: string;
    styleEnd?: string;
    styleRevision?: string;
    styleBody?: string;
    sensoryStart?: string;
    sensoryEnd?: string;
    sensoryRevision?: string;
    sensoryBody?: string;
    mraStart?: string;
    mraEnd?: string;
    mraRevision?: string;
    mraBody?: string;
    canvas?: string;
    /** Reference workspace tab: document | profile | images | relationships | established */
    tab?: string;
  }>;
}) {
  const { projectId, recordId } = await params;
  const query = await searchParams;
  const db = getDb();
  const canvasBack = await resolveCanvasBack(projectId, query.canvas);

  const owned = await getRecord(db, projectId, recordId).catch((e) => {
    if (e instanceof NotFoundError) return null;
    throw e;
  });
  if (owned?.type === "glossary_term") {
    redirect(`/projects/${encodeURIComponent(projectId)}/world/glossary/${encodeURIComponent(recordId)}`);
  }
  if (!owned) {
    const shared = await getSeriesSharedRecord(db, projectId, recordId);
    if (!shared) notFound();
    if (shared.record.type === "glossary_term") {
      redirect(`/projects/${encodeURIComponent(projectId)}/world/glossary/${encodeURIComponent(recordId)}`);
    }
    const crossEditing = query.edit === "cross";
    const [kindTemplates, spellingLanguage, spellChecker, dictionaryWords, explicitLinks] = await Promise.all([
      listWorldKindTemplates(db, shared.home.projectId),
      crossEditing ? getSpellingLanguage() : null,
      crossEditing ? getSpellChecker() : null,
      crossEditing ? dictionaryWordsForProject(db, projectId) : null,
      listExplicitLinksForRecord(db, projectId, recordId),
    ]);
    const editor = crossEditing
      ? (() => {
          const { status: assistant } = getAssistantConfig();
          const proofreadFixedChars = PROOFREAD_INSTRUCTIONS.length + PROOFREAD_SCHEMA_CHARS + 300;
          return {
            spellingLanguage: spellingLanguage!,
            spellChecker: spellChecker!,
            dictionaryWords: dictionaryWords!,
            proofread: {
              configured: assistant.configured,
              maxInputChars: assistant.limits.maxInputChars,
              fixedChars: proofreadFixedChars,
              problems: assistant.problems,
            },
          };
        })()
      : undefined;
    return (
      <>
        <ProjectPageHeader
          projectId={projectId}
          title={shared.record.title}
          crumbs={[
            { href: `/projects/${encodeURIComponent(projectId)}/world`, label: SHELL.world },
            { label: shared.record.title, current: true },
          ]}
        />
        <SeriesSharedRecord
          viewingProjectId={projectId}
          record={shared.record}
          home={shared.home}
          kindTemplates={kindTemplates}
          crossEditing={crossEditing}
          editor={editor}
        />
        <ExplicitLinksPanel
          projectId={projectId}
          recordId={shared.record.id}
          canCreate={false}
          readOnly
          outgoing={explicitLinks.outgoing}
          incoming={explicitLinks.incoming}
        />
      </>
    );
  }
  const record = owned;
  const manuscript = isManuscriptType(record.type);
  const drafts = await listManuscriptDrafts(db, projectId);
  const recordDraftId = (await db.record.findFirst({
    where: { id: record.id, projectId },
    select: { draftId: true },
  }))?.draftId ?? null;
  const wordScope = resolveDraftScope(drafts.length > 0, recordDraftId);
  const [revisions, bookWords, spellingLanguage, spellChecker, dictionaryWords, parent, inside, crossRefs, project] = await Promise.all([
    listRevisions(db, record.id),
    manuscript ? manuscriptWordCounts(db, projectId, wordScope) : null,
    getSpellingLanguage(),
    getSpellChecker(),
    dictionaryWordsForProject(db, projectId),
    record.parentRecordId
      ? db.record.findFirst({ where: { id: record.parentRecordId, projectId, trashedAt: null }, select: { id: true, title: true, type: true } })
      : null,
    listRecordsInside(db, projectId, record.id),
    loadCrossRefIndex(db, projectId),
    findProject(db, projectId),
  ]);
  const { status: assistant } = getAssistantConfig();
  /** Instructions, output format, source markers and labels; the client adds the text length. */
  const proofreadFixedChars = PROOFREAD_INSTRUCTIONS.length + PROOFREAD_SCHEMA_CHARS + 300;
  const proofread = {
    configured: assistant.configured,
    maxInputChars: assistant.limits.maxInputChars,
    fixedChars: proofreadFixedChars,
    problems: assistant.problems,
  };

  if (manuscript) {
    const pinScopeId = await resolvePinScope(db, projectId, recordDraftId);
    const manuscriptNav = await listManuscriptNav(db, projectId, {
      hasDrafts: drafts.length > 0,
      draftId: recordDraftId,
    });
    const bookOrderIds = manuscriptIdsInBookOrder(manuscriptNav);
    const manuscriptSplitOptions =
      drafts.length === 0
        ? splitOptionsFromTree("", WRITE.splitThisBook, buildManuscriptTree(manuscriptNav))
        : (
            await Promise.all(
              drafts.map(async (draft) =>
                splitOptionsFromTree(
                  draft.id,
                  draft.label,
                  buildManuscriptTree(await listManuscriptNav(db, projectId, { hasDrafts: true, draftId: draft.id })),
                ),
              ),
            )
          ).flat();
    const [notes, chapterScenes, linked, sceneLocations, choices, sources, attachableSources, pins, plotBeats, selectionPresets, beatPresets, synopsis, marginComments, codexEntries, continuityFindings, characterCues, explicitLinks] =
      await Promise.all([
      listNotes(db, projectId, record.id),
      record.type === "manuscript_chapter" ? listScenesInChapter(db, projectId, record.id) : Promise.resolve([]),
      listLinkedReferences(db, projectId, record.id),
      listSceneLocationsForManuscript(db, projectId, record.id),
      listReferenceChoices(db, projectId),
      listRewriteSources(db, projectId, record.id),
      listAttachableRewriteSources(db, projectId, record.id),
      listReadingPins(db, projectId, pinScopeId),
      listWeaveBeatsForManuscript(db, projectId, record.id),
      listPromptPresets(db, projectId, "selection"),
      listPromptPresets(db, projectId, "beat"),
      getSynopsis(db, projectId, record.id),
      listMarginComments(db, projectId, record.id),
      listCodexEntries(db, projectId),
      listContinuityLedger(db, projectId, { recordId: record.id }),
      developmentCuesForManuscript(db, projectId, record.id),
      listExplicitLinksForRecord(db, projectId, record.id),
    ]);
    const chapterProgress =
      record.type === "manuscript_chapter"
        ? await (async () => {
            const cookieStore = await cookies();
            const sessionRaw = cookieStore.get("wordly-writing-session")?.value;
            const sessionSince = sessionRaw ? new Date(decodeURIComponent(sessionRaw)) : null;
            return buildWritingProgress(db, {
              projectId,
              hasDrafts: drafts.length > 0,
              draftId: recordDraftId,
              sessionSince: sessionSince && !Number.isNaN(sessionSince.getTime()) ? sessionSince : null,
              chapterRecordId: record.id,
            });
          })()
        : null;
    const sensoryNav = resolveSensoryOccurrenceSelection(parseSensoryRangeQuery(query), {
      revision: record.currentRevision,
      bodyIdentity: sensorySavedBodyIdentity(record.body),
    });
    const manuscriptReviewNav = resolveManuscriptOccurrenceSelection(parseManuscriptRangeQuery(query), {
      revision: record.currentRevision,
      bodyIdentity: manuscriptSavedBodyIdentity(record.body),
    });
    const styleNav = resolveStyleRangeFromQuery(query, {
      revision: record.currentRevision,
      bodyIdentity: styleSavedBodyIdentity(record.body),
    });
    return (
      <>
        {chapterProgress ? (
          <div className="record-writing-progress">
            <WritingProgressStrip projectId={projectId} progress={chapterProgress} showChapter compact />
          </div>
        ) : null}
      {sensoryNav.stale ? (
        <Banner tone="warn">
          {SENSORY_ANALYSIS.stale}{" "}
          <ButtonLink href={`/projects/${encodeURIComponent(projectId)}/write/sensory`} variant="secondary" size="sm">
            {SENSORY_ANALYSIS.reopen}
          </ButtonLink>
        </Banner>
      ) : null}
      {manuscriptReviewNav.stale ? (
        <Banner tone="warn">
          {MANUSCRIPT_REVIEW.stale}{" "}
          <ButtonLink href={`/projects/${encodeURIComponent(projectId)}/write/review`} variant="secondary" size="sm">
            {MANUSCRIPT_REVIEW.reopen}
          </ButtonLink>
        </Banner>
      ) : null}
      {styleNav.stale ? (
        <Banner tone="warn">
          {STYLE_CHECK.stale}{" "}
          <ButtonLink href={`/projects/${encodeURIComponent(projectId)}/write/style`} variant="secondary" size="sm">
            {STYLE_CHECK.reopen}
          </ButtonLink>
        </Banner>
      ) : null}
      <WriteEditor
        key={record.id}
        projectId={projectId}
        projectTitle={project?.title ?? ""}
        recordId={record.id}
        kind={record.type === "manuscript_scene" ? "scene" : "chapter"}
        revision={record.currentRevision}
        title={record.title}
        body={record.body}
        fieldsJson={JSON.stringify(record.fields, null, 2)}
        authorityStatus={record.authorityStatus}
        isProtected={record.protected}
        parent={parent ? { id: parent.id, title: parent.title } : null}
        scenes={chapterScenes}
        canvasBack={canvasBack}
        initialFind={query.find?.trim() ? { query: query.find.trim(), matchCase: query.case === "1" } : null}
        initialStyleRange={styleNav.range}
        initialSensoryRange={sensoryNav.range}
        initialMraRange={manuscriptReviewNav.range}
        otherChaptersWords={bookWords ? sumWordCounts(bookWords, record.id) : null}
        spellingLanguage={spellingLanguage}
        spellChecker={spellChecker}
        dictionaryWords={dictionaryWords}
        proofread={proofread}
        selectionPresets={selectionPresets}
        beatPresets={beatPresets}
        notes={notes.map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          revision: n.currentRevision,
          fieldsJson: JSON.stringify(n.fields, null, 2),
          authorityStatus: n.authorityStatus,
          isProtected: n.protected,
        }))}
        linked={linked.map((l) => ({ recordId: l.recordId, title: l.title, type: l.type, authorityStatus: l.authorityStatus }))}
        sceneLocations={sceneLocations}
        choices={choices}
        sources={sources.map((s) => ({
          toRecordId: s.toRecordId,
          toRevisionNumber: s.toRevisionNumber,
          title: s.title,
          type: s.type,
          newerThanPin: s.newerThanPin,
          currentRevision: s.currentRevision,
        }))}
        attachableSources={attachableSources}
        draftScopeId={pinScopeId === "" ? null : pinScopeId}
        drafts={drafts.map((d) => ({
          id: d.id,
          kind: d.kind,
          label: d.label,
          completedAt: d.completedAt?.toISOString() ?? null,
        }))}
        initialPins={pins}
        plotBeats={plotBeats.map((b) => ({
          id: b.id,
          title: b.title,
          body: b.body,
          decisionLabel: b.decisionLabel,
          threadTitle: b.threadTitle,
          gridId: b.gridId,
          gridTitle: b.gridTitle,
        }))}
        characterCues={characterCues}
        continuityFindings={continuityFindings.map((c) => ({
          key: c.key,
          kind: c.kind,
          title: c.title,
          detail: c.detail,
          href: c.href,
          severity: c.severity,
          worldHref: c.worldHref,
          worldTitle: c.worldTitle,
          needsRecheck: c.needsRecheck,
          evidence: c.evidence,
          applicableCanon: c.applicableCanon,
          storyLocation: c.storyLocation,
          explanation: c.explanation,
          pinnedEvidence: c.pinnedEvidence,
        }))}
        manuscriptSplitOptions={manuscriptSplitOptions}
        preferredSplitIds={sources.map((s) => s.toRecordId)}
        bookOrderIds={bookOrderIds}
        sensoryPanel={
          record.type === "manuscript_chapter" || record.type === "manuscript_scene" ? (
            <SensoryWritePanel
              projectId={projectId}
              recordId={record.id}
              revision={record.currentRevision}
              body={record.body}
            />
          ) : null
        }
        codexEntries={codexEntries}
        styleCheckNames={styleCheckNameTerms(crossRefs)}
        synopsisBody={synopsis?.body ?? ""}
        marginComments={marginComments}
        namedSnapshots={revisions
          .filter((r) => r.label)
          .map((r) => ({ revisionNumber: r.revisionNumber, label: r.label as string }))}
        details={
          <>
            <ExplicitLinksPanel
              projectId={projectId}
              recordId={record.id}
              canCreate={isRecordType(record.type) && canCreateSimpleReferenceLink(record.type, record.fields)}
              outgoing={explicitLinks.outgoing}
              incoming={explicitLinks.incoming}
            />
            <RecordDetails
              projectId={projectId}
              record={record}
              revisions={revisions}
              query={query}
              inside={inside}
              refs={crossRefsFor(crossRefs, record.id)}
            />
          </>
        }
      />
      </>
    );
  }

  const worldPinScope = await resolvePinScope(
    db,
    projectId,
    drafts.find((d) => d.kind === "author_manuscript")?.id ?? drafts[0]?.id ?? null,
  );
  const showRecordRelations = recordShowsRecordRelations(record.type, record.fields);
  const typedRecordRelationEndpoints = isRecordRelationEndpoint(record.type, record.fields);
  const [linking, reviewItems, proposals, importedFiles, images, supersededBy, worldPins, placeRelations, recordRelations, recordRelationChoices, referenceChoices, establishedFacts, placements, mentionedBy, explicitLinks] =
    await Promise.all([
      listLinkingRecords(db, projectId, record.id),
      listOpenReviewItemsForRecord(db, projectId, record.id),
      listPendingProposalsForRecord(db, projectId, record.id),
      listImportedFilesForRecord(db, projectId, record.id),
      listRecordImages(db, projectId, record.id),
      record.supersededByRecordId
        ? db.record.findFirst({ where: { id: record.supersededByRecordId, projectId, trashedAt: null }, select: { id: true, title: true } })
        : null,
      listReadingPins(db, projectId, worldPinScope),
      listPlaceRelationsForRecord(db, projectId, record.id).catch(() => ({ outgoing: [], incoming: [] })),
      showRecordRelations
        ? listRecordRelationsForRecord(db, projectId, record.id)
        : Promise.resolve({ outgoing: [], incoming: [] }),
      typedRecordRelationEndpoints ? listRecordRelationEndpointChoices(db, projectId) : Promise.resolve([]),
      listAvailableReferences(db, projectId, { linkableOnly: true }),
      listEstablishedFactsForSubject(db, projectId, record.id).catch(() => [] as Awaited<ReturnType<typeof listEstablishedFactsForSubject>>),
      listRecordPlacements(db, projectId, record.id).catch(() => []),
      listMentionedBy(db, projectId, record.id, crossRefs),
      listExplicitLinksForRecord(db, projectId, record.id),
    ]);
  const seriesBooks = await listSeriesBookProjects(db, projectId);
  const canShareSeries = seriesBooks.length > 1;
  const chapterIds = [...new Set(linking.flatMap((l) => (l.parentRecordId ? [l.parentRecordId] : [])))];
  const chapters = chapterIds.length
    ? await db.record.findMany({ where: { projectId, id: { in: chapterIds }, trashedAt: null }, select: { id: true, title: true } })
    : [];
  const chapterTitle = new Map(chapters.map((c) => [c.id, c.title]));

  const evidenceSourceIds = [...new Set(linking.map((l) => l.recordId))];
  const planSources = await db.record.findMany({
    where: {
      projectId,
      trashedAt: null,
      type: { in: ["chapter_outline", "story_architecture"] },
    },
    select: { id: true, title: true, type: true, body: true },
    orderBy: [{ title: "asc" }, { id: "asc" }],
  });
  const linkedSources = evidenceSourceIds.length
    ? await db.record.findMany({
        where: { projectId, id: { in: evidenceSourceIds }, trashedAt: null },
        select: { id: true, title: true, type: true, body: true },
      })
    : [];
  const evidenceById = new Map([...linkedSources, ...planSources].map((r) => [r.id, r]));
  const evidenceSources = [...evidenceById.values()].flatMap((r) => {
    if (!isRecordType(r.type)) return [];
    if (!isManuscriptType(r.type) && r.type !== "chapter_outline" && r.type !== "story_architecture") return [];
    return [
      {
        id: r.id,
        title: r.title,
        typeLabel: RECORD_TYPE_LABELS[r.type],
        bodyLength: r.body.length,
      },
    ];
  });

  const manuscriptRows = await db.record.findMany({
    where: {
      projectId,
      trashedAt: null,
      type: { in: ["manuscript_chapter", "manuscript_scene"] },
    },
    select: { id: true, title: true, type: true, draftId: true, parentRecordId: true, position: true, createdAt: true },
  });
  const manuscriptByDraft = new Map<string, typeof manuscriptRows>();
  for (const row of manuscriptRows) {
    const key = row.draftId ?? "";
    const list = manuscriptByDraft.get(key) ?? [];
    list.push(row);
    manuscriptByDraft.set(key, list);
  }
  const manuscriptScenes = [...manuscriptByDraft.keys()]
    .sort()
    .flatMap((key) => {
      const group = manuscriptByDraft.get(key) ?? [];
      const order = manuscriptIdsInBookOrder(
        group.flatMap((row) => {
          if (!isRecordType(row.type) || !isManuscriptType(row.type) || row.type === "scene_note") return [];
          return [
            {
              id: row.id,
              title: row.title,
              type: row.type,
              parentRecordId: row.parentRecordId,
              position: row.position,
              createdAt: row.createdAt.toISOString(),
              draftId: row.draftId,
            },
          ];
        }),
      );
      const byId = new Map(group.map((row) => [row.id, row]));
      return order.flatMap((id) => {
        const row = byId.get(id);
        return row ? [row] : [];
      });
    });

  const bookOrderIds = manuscriptIdsInBookOrder(
    manuscriptRows.flatMap((row) => {
      if (row.type !== "manuscript_chapter" && row.type !== "manuscript_scene") return [];
      return [
        {
          id: row.id,
          title: row.title,
          type: row.type,
          parentRecordId: row.parentRecordId,
          position: row.position,
          createdAt: row.createdAt.toISOString(),
          draftId: row.draftId,
        },
      ];
    }),
  );
  const [kindTemplates, scopeRow] = await Promise.all([
    listWorldKindTemplates(db, projectId),
    db.record.findFirst({ where: { id: record.id, projectId }, select: { worldScope: true } }),
  ]);
  const infobox = buildReferenceInfobox({
    projectId,
    record,
    bookOrderIds,
    crossRefs: crossRefsFor(crossRefs, record.id),
    acceptedFacts: (establishedFacts ?? []).filter((fact) => fact.status === "accepted"),
    placeRelations,
    recordRelations: showRecordRelations ? recordRelations : null,
    placements,
    kindTemplates,
  });

  const codexEntries = await listCodexEntries(db, projectId);
  const coverHash = (await listProjectCoverHashes(db, [projectId])).get(projectId) ?? null;
  const recordBase = `/projects/${encodeURIComponent(projectId)}`;
  const seriesContext = project ? await readProjectSeriesContext(db, project) : null;

  return (
    <ReferenceView
      key={record.id}
      codexEntries={codexEntries}
      projectId={projectId}
      header={{
        eyebrow: seriesContext?.eyebrow ?? manuscriptEyebrow(project?.seriesName, project?.workspace.name ?? ""),
        eyebrowHref: seriesContext?.seriesHref ?? null,
        contextLine: project ? (
          <DesignationLine
            title={project.title}
            bookName={project.bookName}
            seriesPosition={seriesContext?.seriesPosition ?? null}
            member={seriesContext?.member ?? false}
          />
        ) : null,
        seriesCrumb:
          seriesContext?.seriesHref && seriesContext.seriesName
            ? { href: seriesContext.seriesHref, label: seriesContext.seriesName }
            : null,
        coverTitle: project?.title ?? record.title,
        coverSrc: coverHash ? `${recordBase}/cover?v=${coverHash}` : null,
      }}
      record={record}
      editing={query.edit === "1"}
      initialTab={query.tab}
      canvasBack={canvasBack}
      query={query}
      revisions={revisions}
      parent={parent}
      supersededBy={supersededBy}
      linking={linking.map((l) => ({ ...l, chapterTitle: l.parentRecordId ? (chapterTitle.get(l.parentRecordId) ?? null) : null }))}
      reviewItems={reviewItems}
      proposals={proposals}
      importedFiles={importedFiles}
      images={images}
      inside={inside}
      crossRefs={crossRefs}
      draftScopeId={worldPinScope === "" ? null : worldPinScope}
      initialPins={worldPins}
      placeRelations={placeRelations}
      recordRelations={typedRecordRelationEndpoints ? recordRelations : null}
      recordRelationChoices={recordRelationChoices}
      placeChoices={referenceChoices.map((c) => ({
        id: c.record.id,
        title: c.record.title,
        typeLabel: RECORD_TYPE_LABELS[c.record.type],
        homeLabel: c.home ? c.home.bookName?.trim() || c.home.title : null,
      }))}
      canShareSeries={canShareSeries}
      establishedFacts={establishedFacts}
      evidenceSources={evidenceSources}
      manuscriptDrafts={drafts.map((d) => ({ id: d.id, label: d.label, kind: d.kind }))}
      placements={placements}
      manuscriptScenes={manuscriptScenes.flatMap((s) => {
        if (!isRecordType(s.type) || !isManuscriptType(s.type)) return [];
        return [
          {
            id: s.id,
            title: s.title,
            draftId: s.draftId,
            typeLabel: RECORD_TYPE_LABELS[s.type],
          },
        ];
      })}
      editor={{ spellingLanguage, spellChecker, dictionaryWords, proofread }}
      mentionedBy={mentionedBy}
      explicitLinks={explicitLinks}
      canCreateExplicitLink={isRecordType(record.type) && canCreateSimpleReferenceLink(record.type, record.fields)}
      infobox={infobox}
      kindTemplates={kindTemplates}
      seriesShared={scopeRow?.worldScope === "series"}
    />
  );
}

/** Status, protection, history and compare beneath the Write editor. */
function RecordDetails({
  projectId,
  record,
  revisions,
  query,
  inside,
  refs,
}: {
  projectId: string;
  record: RecordView;
  revisions: RevisionWithSource[];
  query: { from?: string; to?: string };
  inside: InsideRecord[];
  refs: RecordCrossRefs;
}) {
  return (
    <section aria-label={RECORD.detailsLabel} className="record-details">
      <div className="row small muted record-meta">
        <span>{RECORD_TYPE_LABELS[record.type]}</span>
        <code>{record.id}</code>
        <StatusBadge status={record.authorityStatus} />
        <RevisionBadge revision={record.currentRevision} />
        <ContentClassBadge contentClass={record.contentClass} />
        <ProtectionBadge isProtected={record.protected} />
      </div>
      <div className="grid2">
        <StatusSection projectId={projectId} record={record} />
        <ProtectionSection projectId={projectId} record={record} />
      </div>
      <section className="panel xref-details" aria-labelledby="xref-heading">
        <h2 id="xref-heading">{XREF.heading}</h2>
        <CrossRefsPanel projectId={projectId} recordId={record.id} refs={refs} />
      </section>
      <HistorySection projectId={projectId} record={record} revisions={revisions} />
      <CompareSection projectId={projectId} record={record} revisions={revisions} query={query} />
      <TrashSection projectId={projectId} record={record} inside={inside} />
    </section>
  );
}

async function resolveCanvasBack(
  projectId: string,
  raw: string | undefined,
): Promise<{ href: string; label: string } | { unavailable: true } | null> {
  const parsed = parseCanvasReturn(projectId, raw);
  if (!parsed) return null;
  try {
    if (parsed.surface === "maps") {
      const map = await getWorldMap(getDb(), projectId, parsed.surfaceId);
      return { href: parsed.href, label: WORLD.backToMap(map.title) };
    }
    if (parsed.surface === "events") {
      if (!parsed.surfaceId) return { href: parsed.href, label: WORLD.storyTimeline };
      const event = await getDb().storyEvent.findFirst({
        where: { id: parsed.surfaceId, projectId },
        select: { id: true, title: true },
      });
      if (!event) return { unavailable: true };
      return { href: parsed.href, label: WORLD.backToEvent(event.title) };
    }
    if (parsed.surface === "continuity") {
      return {
        href: parsed.href,
        label: parsed.surfaceId ? WORLD.backToFinding : WORLD.backToContinuity,
      };
    }
    if (parsed.surface === "development") {
      return {
        href: parsed.href,
        label: parsed.surfaceId ? WORLD.backToFinding : WORLD.backToAnalysis,
      };
    }
    const board = await getBoard(getDb(), projectId, parsed.surfaceId);
    return { href: parsed.href, label: WORLD.backToBoard(board.title) };
  } catch (error) {
    if (error instanceof NotFoundError) return { unavailable: true };
    throw error;
  }
}
