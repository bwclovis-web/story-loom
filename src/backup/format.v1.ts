import { z } from "zod";
import { STORED_SEGMENT_PROGRESS_LABEL_MAX } from "@/domain/characterAnalysis";
import { RECORD_TYPES } from "@/domain/recordTypes";
import { AUTHORITY_STATUSES, REVIEW_ORIGINS, SOURCE_KINDS } from "@/domain/statuses";
import { IMAGE_MIME_TYPES, IMAGE_NAME_PATTERN, MAX_ALT_CHARS, MAX_CAPTION_CHARS, MAX_IMAGE_BYTES } from "@/images/imageFormat";
import { MAX_NOTE_CHARS, MAX_WORD_CHARS } from "@/spelling/dictionary";

export const BACKUP_FORMAT = "wordly.workspace-backup";
export const BACKUP_FORMAT_VERSION = 1;

const id = z.string().min(1).max(200);
const timestamp = z.iso.datetime();
const fields = z.record(z.string(), z.json());

/*
 * A complete, self-describing copy of one workspace: every project, record,
 * revision, provenance source, applied change package, audit entry, review
 * item, imported file, dictionary entry, reference link, image and project cover. JSON payload columns are kept as
 * the exact strings stored in the database.
 */
export const workspaceBackupV1Schema = z
  .object({
    format: z.literal(BACKUP_FORMAT),
    formatVersion: z.literal(BACKUP_FORMAT_VERSION),
    createdAt: timestamp,
    app: z.object({ name: z.literal("wordly-editor"), migrations: z.array(z.string()) }).strict(),
    /** `trashedAt` (added with the Trash) is present only for items in the Trash. */
    workspace: z.object({ id, name: z.string().min(1), createdAt: timestamp, trashedAt: timestamp.optional() }).strict(),
    projects: z.array(
      z
        .object({
          id,
          workspaceId: id,
          title: z.string().min(1),
          createdAt: timestamp,
          trashedAt: timestamp.optional(),
          /** Optional Series/Book/Draft assignments; omitted when unassigned. */
          seriesName: z.string().min(1).optional(),
          bookName: z.string().min(1).optional(),
          draftKind: z.enum(["zero_draft", "author_manuscript"]).optional(),
          /** Omitted when 0 (never assigned or cleared). */
          assignmentRevision: z.number().int().min(0).optional(),
          /** Explicit default drafts for Read / PDF; omitted when unset. */
          defaultReadingDraftId: id.optional(),
          defaultExportDraftId: id.optional(),
        })
        .strict(),
    ),
    /** Manuscript groups; omitted in backups written before Series/Book/Draft assignments. */
    manuscriptGroups: z
      .array(
        z
          .object({
            id,
            projectId: id,
            label: z.string().min(1),
            position: z.number().int().min(0),
            draftKind: z.enum(["zero_draft", "author_manuscript"]).nullable(),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Zero draft / Author manuscript trees; omitted in older backups. */
    manuscriptDrafts: z
      .array(
        z
          .object({
            id,
            projectId: id,
            kind: z.enum(["zero_draft", "author_manuscript"]),
            label: z.string().min(1),
            completedAt: timestamp.nullable(),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    records: z.array(
      z
        .object({
          id,
          projectId: id,
          type: z.enum(RECORD_TYPES),
          title: z.string(),
          body: z.string(),
          fields,
          authorityStatus: z.enum(AUTHORITY_STATUSES),
          supersededByRecordId: id.nullable(),
          protected: z.boolean(),
          /** Added with scenes; older backups have no parents. */
          parentRecordId: id.nullable().optional(),
          /** Book order; written only for chapters and scenes the author has moved. */
          position: z.number().int().min(0).optional(),
          /** Manuscript group; omitted when unassigned. */
          groupId: id.optional(),
          /** Manuscript draft; omitted when unassigned (legacy single manuscript). */
          draftId: id.optional(),
          /** World scope: book | series; omitted when unassigned. */
          worldScope: z.enum(["book", "series"]).optional(),
          currentRevision: z.number().int().min(1),
          trashedAt: timestamp.optional(),
          trashBatchId: id.optional(),
          createdAt: timestamp,
          updatedAt: timestamp,
        })
        .strict(),
    ),
    revisions: z.array(
      z
        .object({
          id,
          recordId: id,
          revisionNumber: z.number().int().min(1),
          title: z.string(),
          body: z.string(),
          fields,
          authorityStatus: z.enum(AUTHORITY_STATUSES),
          supersededByRecordId: id.nullable(),
          contentHash: z.string().regex(/^[0-9a-f]{64}$/),
          sourceId: id,
          /** Optional snapshot name; absent on older backups. */
          label: z.string().nullable().optional(),
          createdAt: timestamp,
        })
        .strict(),
    ),
    sources: z.array(
      z
        .object({
          id,
          projectId: id,
          kind: z.enum(SOURCE_KINDS),
          actor: z.string(),
          conversationLabel: z.string().nullable(),
          url: z.string().nullable(),
          packageId: z.string().nullable(),
          originalFilename: z.string().nullable(),
          createdAt: timestamp,
        })
        .strict(),
    ),
    changePackages: z.array(
      z
        .object({
          projectId: id,
          packageId: z.string().min(1),
          formatVersion: z.number().int(),
          contentHash: z.string().regex(/^[0-9a-f]{64}$/),
          summary: z.string(),
          status: z.string(),
          rawJson: z.string(),
          resultJson: z.string(),
          appliedAt: timestamp,
        })
        .strict(),
    ),
    auditEntries: z.array(
      z
        .object({
          id,
          projectId: id,
          action: z.string(),
          actor: z.string(),
          sourceId: id.nullable(),
          packageId: z.string().nullable(),
          summary: z.string(),
          detailsJson: z.string(),
          createdAt: timestamp,
        })
        .strict(),
    ),
    reviewItems: z.array(
      z
        .object({
          id,
          projectId: id,
          recordId: id,
          packageId: z.string().nullable(),
          triggeredByRecordId: id.nullable(),
          origin: z.enum(REVIEW_ORIGINS),
          note: z.string(),
          status: z.enum(["open", "resolved"]),
          createdAt: timestamp,
          resolvedAt: timestamp.nullable(),
        })
        .strict(),
    ),
    importedFiles: z.array(
      z
        .object({
          id,
          projectId: id,
          batchId: id,
          originalFilename: z.string(),
          contentHash: z.string().regex(/^[0-9a-f]{64}$/),
          content: z.string(),
          byteSize: z.number().int().min(0),
          recordId: id,
          /** created/replaced for body imports; annotated for comments-only DOCX review provenance. */
          action: z.enum(["created", "replaced", "annotated"]),
          revisionNumber: z.number().int().min(1),
          sourceId: id,
          createdAt: timestamp,
        })
        .strict(),
    ),
    /** Added after the first v1 backups; a backup without it restores with an empty dictionary. */
    dictionaryEntries: z
      .array(
        z
          .object({
            id,
            workspaceId: id,
            /** null: applies to every project in the workspace. */
            projectId: id.nullable(),
            word: z.string().min(1).max(MAX_WORD_CHARS),
            caseSensitive: z.boolean(),
            note: z.string().max(MAX_NOTE_CHARS),
            origin: z.string(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Added with scenes; a backup without it restores with no reference links. */
    recordLinks: z
      .array(
        z
          .object({
            id,
            projectId: id,
            fromRecordId: id,
            toRecordId: id,
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Author-rewrite pins to exact Zero-draft revisions; omitted in older backups. */
    rewriteSourceLinks: z
      .array(
        z
          .object({
            id,
            projectId: id,
            fromRecordId: id,
            toRecordId: id,
            toRevisionNumber: z.number().int().min(1),
            position: z.number().int().min(0),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Ordered reading pins for references beside prose; omitted in older backups → empty. */
    readingPins: z
      .array(
        z
          .object({
            id,
            projectId: id,
            /** Manuscript draft id, or "" for legacy project-level pins. */
            scopeDraftId: z.string().max(200),
            recordId: id,
            position: z.number().int().min(0),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Optional word targets per project or chapter; omitted in older backups → none. */
    writingGoals: z
      .array(
        z
          .object({
            id,
            projectId: id,
            scope: z.enum(["project", "chapter"]),
            recordId: id.nullable(),
            targetWords: z.number().int().min(1),
            deadlineAt: timestamp.nullable().optional(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Saved manuscript/world list filters; omitted in older backups → none. */
    smartCollections: z
      .array(
        z
          .object({
            id,
            projectId: id,
            title: z.string().min(1).max(120),
            scope: z.enum(["manuscript", "world"]),
            filterJson: z.string().max(10_000),
            position: z.number().int().min(0),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Saved assistant instruction lenses; omitted in older backups → none. Project-scoped only. */
    assistantPromptPresets: z
      .array(
        z
          .object({
            id,
            projectId: id,
            title: z.string().min(1).max(120),
            surface: z.enum(["selection", "chat", "beat"]),
            instructionText: z.string().min(1).max(4000),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** In-world calendar per project; omitted in older backups → none. */
    worldCalendars: z
      .array(
        z
          .object({
            id,
            projectId: id,
            title: z.string().max(120).optional(),
            revision: z.number().int().min(0).optional(),
            leapEveryYears: z.number().int().min(1).max(10_000).optional(),
            leapSkipYears: z.number().int().min(1).max(10_000).optional(),
            leapIncludeYears: z.number().int().min(1).max(10_000).optional(),
            leapOffset: z.number().int().optional(),
            weekStartOffset: z.number().int().min(0).max(30).optional(),
            months: z.array(
              z
                .object({
                  id,
                  position: z.number().int().min(1).max(24),
                  name: z.string().min(1).max(80),
                  daysInMonth: z.number().int().min(1).max(100),
                  createdAt: timestamp,
                })
                .strict(),
            ),
            eras: z
              .array(
                z
                  .object({
                    id,
                    position: z.number().int().min(1).max(32),
                    name: z.string().min(1).max(80),
                    shortLabel: z.string().max(20).optional(),
                    yearOffset: z.number().int().optional(),
                    countsDown: z.boolean().optional(),
                    createdAt: timestamp,
                  })
                  .strict(),
              )
              .optional(),
            weekdays: z
              .array(
                z
                  .object({
                    id,
                    position: z.number().int().min(1).max(31),
                    name: z.string().min(1).max(80),
                    createdAt: timestamp,
                  })
                  .strict(),
              )
              .optional(),
            intercalaries: z
              .array(
                z
                  .object({
                    id,
                    position: z.number().int().min(1).max(24),
                    name: z.string().min(1).max(80),
                    days: z.number().int().min(1).max(30),
                    afterMonthPosition: z.number().int().min(0).max(24),
                    leapMode: z.enum(["always", "leap_only", "non_leap_only"]).optional(),
                    createdAt: timestamp,
                  })
                  .strict(),
              )
              .optional(),
            festivals: z
              .array(
                z
                  .object({
                    id,
                    position: z.number().int().min(1).max(32),
                    name: z.string().min(1).max(80),
                    startMonthPosition: z.number().int().min(1).max(24),
                    startDay: z.number().int().min(1).max(100),
                    endMonthPosition: z.number().int().min(1).max(24),
                    endDay: z.number().int().min(1).max(100),
                    createdAt: timestamp,
                  })
                  .strict(),
              )
              .optional(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
  /** Manuscript compile profile per project; omitted in older backups → default at export. */
    compileProfiles: z
      .array(
        z
          .object({
            id,
            projectId: id,
            titlePageBody: z.string().max(120_000),
            copyrightPageBody: z.string().max(120_000),
            dedicationBody: z.string().max(120_000),
            acknowledgementsBody: z.string().max(120_000),
            sceneBreakGlyph: z.string().max(80),
            chapterHeadingStyle: z.enum(["centered", "left"]),
            includeSynopses: z.boolean(),
            includeMarginComments: z.boolean(),
            trimSize: z.enum(["5x8", "5.5x8.5", "6x9", "A4", "Letter"]).optional(),
            marginInches: z.number().min(0.5).max(1.25).optional(),
            runningHeader: z.string().max(120).optional(),
            runningFooter: z.string().max(120).optional(),
            fontPreset: z.enum(["serif", "sans", "mono"]).optional(),
            bookTheme: z
              .enum(["classic_novel", "fantasy_ornamental", "thriller_clean", "nonfiction", "romance_warm"])
              .nullable()
              .optional(),
            spacingPreset: z.enum(["novel", "tight", "loose"]).optional(),
            firstParagraphNoIndent: z.boolean().optional(),
            dropCap: z.boolean().optional(),
            includeToc: z.boolean().optional(),
            backMatterBody: z.string().max(120_000).optional(),
            excludedRecordIds: z.array(z.string().min(1).max(80)).max(500).optional(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
  /** Custom worldbuilding kind field definitions. Omitted in older backups → none. */
    worldKindTemplates: z
      .array(
        z
          .object({
            id,
            projectId: id,
            kind: z.string().min(1).max(120),
            fields: z
              .array(
                z
                  .object({
                    key: z.string().min(1).max(41),
                    label: z.string().min(1).max(80),
                    multiline: z.boolean().optional(),
                  })
                  .strict(),
              )
              .max(12),
            /** Omitted in older backups → local / book-only. */
            worldScope: z.enum(["book", "series"]).nullable().optional(),
            /** Living World Profile extensions; omitted in older backups. */
            definitionId: z.string().min(1).max(120).nullable().optional(),
            label: z.string().max(120).nullable().optional(),
            description: z.string().max(500).optional(),
            categorySlug: z.string().max(80).nullable().optional(),
            subcategorySlug: z.string().max(80).nullable().optional(),
            profileSpec: z.unknown().optional(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
  /** Custom World Hub categories / subcategories. Omitted in older backups → none. */
    worldCategoryDefinitions: z
      .array(
        z
          .object({
            id,
            projectId: id,
            slug: z.string().min(1).max(80),
            label: z.string().min(1).max(120),
            description: z.string().max(500).optional(),
            parentCategorySlug: z.string().max(80).nullable().optional(),
            worldScope: z.enum(["book", "series"]).nullable().optional(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
  /** Continuity Ledger suppressions (intentional / resolved / ignored). Omitted in older backups → none. */
    continuitySuppressions: z
      .array(
        z
          .object({
            id,
            projectId: id,
            issueKey: z.string().min(1).max(500),
            reason: z.enum(["intentional", "resolved", "ignored"]),
            note: z.string().max(2000).optional(),
            actor: z.string().min(1).max(120).optional(),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** W7B manuscript vs approved world-fact checks. Omitted in older backups → none. */
    worldContradictionChecks: z
      .array(
        z
          .object({
            id,
            projectId: id,
            issueKey: z.string().min(1).max(500),
            dedupeKey: z.string().min(1).max(800),
            manuscriptRecordId: id,
            manuscriptRevision: z.number().int().min(0),
            passageStart: z.number().int().min(0),
            passageEnd: z.number().int().min(0),
            passageExcerpt: z.string().max(10_000),
            passageHash: z.string().min(1).max(128),
            worldRecordId: id,
            worldRecordRevision: z.number().int().min(0),
            fieldPath: z.string().min(1).max(200),
            changeId: z.string().min(1).max(120),
            storyPointJson: z.string().max(20_000).optional(),
            storyPointLabel: z.string().max(500).optional(),
            verdict: z.enum(["conflict", "ambiguous"]),
            stance: z.string().min(1).max(40),
            explanation: z.string().max(2000),
            worldFactFormatted: z.string().max(2000),
            needsRecheck: z.boolean().optional(),
            checkedAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
  /** Synopsis cards and margin comments; omitted in older backups → none. */
    manuscriptAnnotations: z
      .array(
        z
          .object({
            id,
            projectId: id,
            kind: z.enum(["synopsis", "comment"]),
            recordId: id,
            body: z.string().max(25_000),
            revisionNumber: z.number().int().min(1).nullable().optional(),
            passageStart: z.number().int().min(0).nullable().optional(),
            passageEnd: z.number().int().min(0).nullable().optional(),
            passageExcerpt: z.string().max(10_000).optional(),
            contentHash: z.string().max(64).optional(),
            needsRecheck: z.boolean().optional(),
            resolvedAt: timestamp.nullable().optional(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** World boards; omitted in older backups → no boards. */
    boards: z
      .array(
        z
          .object({
            id,
            projectId: id,
            title: z.string().min(1),
            templateKey: z.enum(["blank", "geography"]),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Cards on World boards (positions + source links); omitted → empty. */
    boardCards: z
      .array(
        z
          .object({
            id,
            boardId: id,
            projectId: id,
            kind: z.enum(["record", "image", "note"]),
            recordId: id.nullable().optional(),
            imageId: id.nullable().optional(),
            noteTitle: z.string(),
            noteBody: z.string(),
            x: z.number().int(),
            y: z.number().int(),
            width: z.number().int().min(1),
            height: z.number().int().min(1),
            zIndex: z.number().int(),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** World maps (image backdrop); omitted in older backups → no maps. */
    worldMaps: z
      .array(
        z
          .object({
            id,
            projectId: id,
            title: z.string().min(1),
            imageId: id,
            /** Optional author map scale; omitted / null → unset. */
            classification: z
              .enum(["world", "region", "city", "district", "site", "building", "interior", "other"])
              .nullable()
              .optional(),
            /** Author scale caption; omitted → empty (no bar). */
            scaleLabel: z.string().optional(),
            /** Bar length as fraction of image width when scaleLabel is set. */
            scaleBarLength: z.number().min(0.02).max(1).optional(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Author-defined layers on world maps; omitted → default layers on restore. */
    worldMapLayers: z
      .array(
        z
          .object({
            id,
            mapId: id,
            projectId: id,
            position: z.number().int().min(1),
            title: z.string().min(1),
            legacyGroup: z.enum(["places", "waterways", "transport", "story"]).optional(),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Pins on World maps (normalized 0–1 positions); omitted → empty. */
    worldMapPins: z
      .array(
        z
          .object({
            id,
            mapId: id,
            projectId: id,
            /** Omitted or null when the marker opens a map only. Older backups always set this. */
            recordId: id.nullable().optional(),
            /** Another map this marker opens. Omitted in older backups. */
            targetMapId: id.nullable().optional(),
            /** places | waterways | transport | story. Omitted means places. */
            markerGroup: z.enum(["places", "waterways", "transport", "story"]).optional(),
            /** wmly layer row when backups include author layers. */
            layerId: id.nullable().optional(),
            /** Optional display name. Omitted means empty; the linked title is used. */
            label: z.string().optional(),
            /** point | route | area | label. Omitted means a point pin. */
            kind: z.enum(["point", "route", "area", "label"]).optional(),
            /**
             * Ordered image fractions for a route or area. Omitted on point pins
             * and labels. Not a distance or a travel time.
             */
            points: z
              .array(
                z
                  .object({
                    x: z.number().min(0).max(1),
                    y: z.number().min(0).max(1),
                  })
                  .strict(),
              )
              .max(64)
              .optional(),
            xNorm: z.number().min(0).max(1),
            yNorm: z.number().min(0).max(1),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Explicit place relationships; omitted → empty. Independent of pin/card positions. */
    placeRelations: z
      .array(
        z
          .object({
            id,
            projectId: id,
            fromRecordId: id,
            toRecordId: id,
            kind: z.enum(["part_of", "flows_into", "governed_by"]),
            /** Omitted in older backups → book. */
            scope: z.enum(["book", "series"]).optional(),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Explicit record relationships (characters, organizations, places); omitted → empty. */
    recordRelations: z
      .array(
        z
          .object({
            id,
            projectId: id,
            fromRecordId: id,
            toRecordId: id,
            kind: z.enum([
              "parent_of",
              "sibling_of",
              "spouse_of",
              "member_of",
              "leads",
              "serves",
              "allied_with",
              "rival_of",
              "custom",
            ]),
            customLabel: z.string(),
            /** Omitted in older backups → book. */
            scope: z.enum(["book", "series"]).optional(),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /**
     * Author-assigned chapter/scene locations. Omitted in older backups → none.
     * Not mentions, record links, place relationships, or established facts.
     * No story date is stored. isPrimary omitted means not primary.
     */
    sceneLocations: z
      .array(
        z
          .object({
            id,
            projectId: id,
            manuscriptRecordId: id,
            locationRecordId: id,
            isPrimary: z.boolean().optional(),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /**
     * Explicit chapter/scene story-time anchors. Omitted in older backups → none
     * (records stay unanchored). Not revelation links and not manuscript order.
     */
    manuscriptStoryAnchors: z
      .array(
        z
          .object({
            id,
            projectId: id,
            manuscriptRecordId: id,
            relation: z.enum(["at", "before", "after"]),
            storyEventId: id.nullable(),
            eventTitleSnapshot: z.string(),
            revision: z.number().int().min(0),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /**
     * Story events. Omitted in older backups → none. Not scene locations,
     * mentions, record links, place relationships, or established facts.
     * timeLabel omitted means the story time is unknown. planned omitted
     * means not planned. draftScope omitted means all drafts.
     */
    storyEvents: z
      .array(
        z
          .object({
            id,
            projectId: id,
            title: z.string().min(1).max(200),
            summary: z.string().max(4000).optional(),
            timeLabel: z.string().max(200).optional(),
            planned: z.boolean().optional(),
            draftScope: z.string().min(1).max(80).optional(),
            structEraId: id.optional(),
            structYear: z.number().int().min(1).max(999_999).optional(),
            structMonthPosition: z.number().int().min(1).max(24).optional(),
            structIntercalaryPosition: z.number().int().min(1).max(24).optional(),
            structDay: z.number().int().min(1).max(100).optional(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    storyEventLocations: z
      .array(
        z
          .object({
            id,
            eventId: id,
            projectId: id,
            locationRecordId: id,
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    storyEventScenes: z
      .array(
        z
          .object({
            id,
            eventId: id,
            projectId: id,
            manuscriptRecordId: id,
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    storyEventOrders: z
      .array(
        z
          .object({
            id,
            projectId: id,
            earlierEventId: id,
            laterEventId: id,
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    storyEventEvidence: z
      .array(
        z
          .object({
            id,
            eventId: id,
            projectId: id,
            sourceRecordId: id,
            revisionNumber: z.number().int().min(1),
            passageStart: z.number().int().min(0),
            passageEnd: z.number().int().min(0),
            passageExcerpt: z.string().min(1),
            contentHash: z.string().regex(/^[0-9a-f]{64}$/),
            evidenceKind: z.enum(["planned", "zero_draft", "author_rewrite"]),
            needsRecheck: z.boolean().optional(),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Plan Weave grids; omitted in older backups → no Weave. */
    weaveGrids: z
      .array(
        z
          .object({
            id,
            projectId: id,
            title: z.string().min(1),
            viewKind: z.enum(["original", "zero_draft_map", "author_rewrite"]),
            /** Omitted or freeform in older backups → freeform canvas. */
            layoutMode: z.enum(["freeform", "plot_grid"]).optional(),
            /** Omitted/null in older backups → legacy default from layoutMode. */
            preferredSurface: z.enum(["beat_sheet", "story_grid", "chapter_grid", "freeform"]).nullable().optional(),
            sourceTemplateId: id.nullable().optional(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Story-thread columns for plot-grid layout; omitted in older backups. */
    weaveThreads: z
      .array(
        z
          .object({
            id,
            gridId: id,
            projectId: id,
            title: z.string().min(1),
            position: z.number().int().min(0),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    weaveBeats: z
      .array(
        z
          .object({
            id,
            gridId: id,
            projectId: id,
            title: z.string().min(1),
            body: z.string(),
            decision: z.enum(["", "keep", "cut", "move", "combine", "rebuild"]),
            manuscriptRecordId: id.nullable().optional(),
            /** Plot-grid column; omitted/null in older backups → unplaced on threads. */
            threadId: id.nullable().optional(),
            /** Story-grid planning moment; omitted/null → not on a planning row. */
            planningRowId: id.nullable().optional(),
            cellOrder: z.number().int().min(0).optional(),
            /** Omitted in older backups → 1. */
            contentRevision: z.number().int().min(1).optional(),
            x: z.number().int(),
            y: z.number().int(),
            width: z.number().int().min(1),
            height: z.number().int().min(1),
            zIndex: z.number().int(),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    weaveBeatWorldRefs: z
      .array(
        z
          .object({
            id,
            beatId: id,
            projectId: id,
            recordId: id,
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Extra manuscript placements; omitted → use beat.manuscriptRecordId only. */
    weaveBeatManuscriptLinks: z
      .array(
        z
          .object({
            id,
            beatId: id,
            projectId: id,
            recordId: id,
            position: z.number().int().min(0),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Adopted structure copies; omitted in older backups → none. */
    weaveStructures: z
      .array(
        z
          .object({
            id,
            gridId: id,
            projectId: id,
            sourcePresetId: z.string().min(1),
            sourceVersion: z.number().int().min(1),
            title: z.string().min(1),
            description: z.string(),
            attribution: z.string(),
            position: z.number().int().min(0),
            contentRevision: z.number().int().min(1).optional(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    weaveStructureStages: z
      .array(
        z
          .object({
            id,
            structureId: id,
            gridId: id,
            projectId: id,
            stageKey: z.string().min(1),
            title: z.string().min(1),
            guidance: z.string(),
            notes: z.string(),
            groupKey: z.string(),
            groupTitle: z.string(),
            position: z.number().int().min(0),
            contentRevision: z.number().int().min(1).optional(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    weaveStageIdeas: z
      .array(
        z
          .object({
            id,
            stageId: id,
            beatId: id,
            projectId: id,
            position: z.number().int().min(0),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Story-grid planning moments; omitted → none. */
    weavePlanningRows: z
      .array(
        z
          .object({
            id,
            gridId: id,
            projectId: id,
            title: z.string(),
            position: z.number().int().min(0),
            contentRevision: z.number().int().min(1).optional(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    weaveSetupPayoffs: z
      .array(
        z
          .object({
            id,
            workspaceId: id,
            fromBeatId: id,
            toBeatId: id,
            note: z.string(),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    weaveTemplates: z
      .array(
        z
          .object({
            id,
            projectId: id,
            title: z.string().min(1),
            description: z.string(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    weaveTemplateBeats: z
      .array(
        z
          .object({
            id,
            templateId: id,
            title: z.string().min(1),
            body: z.string(),
            decision: z.enum(["", "keep", "cut", "move", "combine", "rebuild"]),
            x: z.number().int(),
            y: z.number().int(),
            width: z.number().int().min(1),
            height: z.number().int().min(1),
            zIndex: z.number().int(),
            position: z.number().int(),
          })
          .strict(),
      )
      .optional(),
    /** Established-in facts; omitted in older backups → none. */
    establishedFacts: z
      .array(
        z
          .object({
            id,
            projectId: id,
            subjectRecordId: id,
            statement: z.string().min(1),
            status: z.enum(["pending", "accepted", "dismissed"]),
            evidenceKind: z.enum(["planned", "zero_draft", "author_rewrite"]),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    factEvidence: z
      .array(
        z
          .object({
            id,
            factId: id,
            projectId: id,
            sourceRecordId: id,
            revisionNumber: z.number().int().min(1),
            passageStart: z.number().int().min(0),
            passageEnd: z.number().int().min(0),
            passageExcerpt: z.string(),
            contentHash: z.string().regex(/^[0-9a-f]{64}$/),
            evidenceKind: z.enum(["planned", "zero_draft", "author_rewrite"]),
            needsRecheck: z.boolean(),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Assistant conversations (optional); older backups omit → none. */
    assistantConversations: z
      .array(
        z
          .object({
            id,
            workspaceId: id,
            projectId: id,
            title: z.string().min(1),
            summary: z.string().optional(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    assistantMessages: z
      .array(
        z
          .object({
            id,
            conversationId: id,
            role: z.enum(["user", "assistant"]),
            mode: z.enum(["chat", "proposal"]),
            content: z.string(),
            replyToId: id.optional(),
            status: z.string().min(1),
            errorCode: z.string().optional(),
            errorMessage: z.string().optional(),
            model: z.string().optional(),
            providerResponseId: z.string().optional(),
            inputTokens: z.number().int().optional(),
            outputTokens: z.number().int().optional(),
            totalTokens: z.number().int().optional(),
            usageEstimated: z.boolean(),
            includedMessageIds: z.array(id),
            requestChars: z.number().int().optional(),
            createdAt: timestamp,
            completedAt: timestamp.optional(),
          })
          .strict(),
      )
      .optional(),
    assistantContextItems: z
      .array(
        z
          .object({
            id,
            messageId: id,
            recordId: id,
            revisionNumber: z.number().int().min(1),
            kind: z.string().min(1),
            passageStart: z.number().int().optional(),
            passageEnd: z.number().int().optional(),
            charCount: z.number().int().min(0),
            contentHash: z.string().regex(/^[0-9a-f]{64}$/),
          })
          .strict(),
      )
      .optional(),
    assistantProposals: z
      .array(
        z
          .object({
            id,
            messageId: id,
            workspaceId: id,
            projectId: id,
            packageId: id,
            packageJson: z.string().min(1),
            contentHash: z.string().regex(/^[0-9a-f]{64}$/),
            operationCount: z.number().int().min(0),
            status: z.enum(["proposed", "applied"]),
            createdAt: timestamp,
            appliedAt: timestamp.optional(),
          })
          .strict(),
      )
      .optional(),
    projectAssistantSettings: z
      .array(
        z
          .object({
            id,
            projectId: id,
            autoIncludeRecent: z.boolean(),
            recentContextBudgetChars: z.number().int().min(2000).max(50000),
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Added with images; a backup without it restores with no images. */
    recordImages: z
      .array(
        z
          .object({
            id,
            projectId: id,
            recordId: id,
            name: z.string().regex(IMAGE_NAME_PATTERN),
            originalFilename: z.string().max(255),
            mimeType: z.enum(IMAGE_MIME_TYPES),
            byteSize: z.number().int().min(1).max(MAX_IMAGE_BYTES),
            width: z.number().int().min(1),
            height: z.number().int().min(1),
            contentHash: z.string().regex(/^[0-9a-f]{64}$/),
            /** The image file, base64-encoded. */
            dataBase64: z.base64(),
            caption: z.string().max(MAX_CAPTION_CHARS),
            altText: z.string().max(MAX_ALT_CHARS),
            position: z.number().int(),
            isPrimary: z.boolean().optional(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** One cover picture per project. Omitted when no project has a stored cover. */
    projectCovers: z
      .array(
        z
          .object({
            id,
            projectId: id,
            originalFilename: z.string().max(255),
            mimeType: z.enum(IMAGE_MIME_TYPES),
            byteSize: z.number().int().min(1).max(MAX_IMAGE_BYTES),
            width: z.number().int().min(1),
            height: z.number().int().min(1),
            contentHash: z.string().regex(/^[0-9a-f]{64}$/),
            /** The image file, base64-encoded. */
            dataBase64: z.base64(),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** One Zero-draft chapter analysis. Omitted when the project has none. Proposal JSON is remapped on restore. */
    chapterAnalyses: z
      .array(
        z
          .object({
            id,
            projectId: id,
            chapterRecordId: id,
            draftId: id,
            pinnedRevision: z.number().int().min(1),
            status: z.enum(["preparing", "proposed", "applying", "applied", "failed", "cancelled"]),
            errorCode: z.string().max(80).nullable().optional(),
            errorMessage: z.string().max(4000).nullable().optional(),
            sourceHash: z.string().max(64),
            contentHash: z.string().max(64),
            sentMaterialJson: z.string().max(600_000).optional(),
            proposalJson: z.string().max(500_000),
            decisionsJson: z.string().max(200_000),
            categoriesJson: z.string().max(4_000).optional(),
            assessmentsJson: z.string().max(50_000).optional(),
            diagnosticsJson: z.string().max(4_000).optional(),
            outputTokenAllowance: z.number().int().min(0).optional(),
            appliedKeysJson: z.string().max(50_000),
            requestChars: z.number().int().min(0),
            model: z.string().max(120).nullable().optional(),
            inputTokens: z.number().int().nullable().optional(),
            outputTokens: z.number().int().nullable().optional(),
            totalTokens: z.number().int().nullable().optional(),
            usageEstimated: z.boolean().optional(),
            createdAt: timestamp,
          })
          .strict(),
      )
      .optional(),
    /** Evidence-based living character analysis. Omitted when the project has none. */
    characterAnalyses: z
      .array(
        z
          .object({
            id,
            projectId: id,
            characterRecordIdsJson: z.string().max(20_000),
            scopeKind: z.enum(["scene", "chapter", "chapter_range", "book", "multi_book", "series"]),
            scopeSpecJson: z.string().max(50_000),
            actionsJson: z.string().max(4_000),
            status: z.enum(["preparing", "running", "partial", "proposed", "applying", "applied", "failed", "cancelled"]),
            errorCode: z.string().max(80).nullable().optional(),
            errorMessage: z.string().max(4000).nullable().optional(),
            totalSegments: z.number().int().min(0),
            completedSegments: z.number().int().min(0),
            currentSegmentLabel: z.string().max(STORED_SEGMENT_PROGRESS_LABEL_MAX).optional(),
            segmentsJson: z.string().max(200_000),
            segmentResultsJson: z.string().max(1_000_000),
            findingsJson: z.string().max(1_000_000),
            decisionsJson: z.string().max(500_000),
            omissionsJson: z.string().max(200_000),
            appliedPackageIdsJson: z.string().max(50_000),
            sourceHash: z.string().max(64),
            contentHash: z.string().max(64),
            requestChars: z.number().int().min(0),
            model: z.string().max(120).nullable().optional(),
            inputTokens: z.number().int().nullable().optional(),
            outputTokens: z.number().int().nullable().optional(),
            totalTokens: z.number().int().nullable().optional(),
            usageEstimated: z.boolean().optional(),
            createdAt: timestamp,
            completedAt: timestamp.nullable().optional(),
          })
          .strict(),
      )
      .optional(),
    /**
     * Proofreading, selection-assist, and beat-draft request records.
     * Suggestion text is not stored. Omitted when the workspace has none;
     * older backups that omit this key restore with no proofread runs.
     */
    proofreadRuns: z
      .array(
        z
          .object({
            id,
            projectId: id,
            recordId: id,
            revisionNumber: z.number().int().min(1),
            mode: z.enum(["proofread", "selection_assist", "beat_draft"]),
            scope: z.enum(["document", "selection"]),
            rangeStart: z.number().int().min(0),
            rangeEnd: z.number().int().min(0),
            contentHash: z.string().regex(/^[0-9a-f]{64}$/),
            status: z.enum(["running", "complete", "incomplete", "cancelled", "failed"]),
            errorCode: z.string().max(80).nullable().optional(),
            errorMessage: z.string().nullable().optional(),
            model: z.string().max(120).nullable().optional(),
            providerResponseId: z.string().nullable().optional(),
            inputTokens: z.number().int().nullable().optional(),
            outputTokens: z.number().int().nullable().optional(),
            totalTokens: z.number().int().nullable().optional(),
            usageEstimated: z.boolean().optional(),
            requestChars: z.number().int().min(0),
            dictionaryTermCount: z.number().int().min(0),
            suggestionCount: z.number().int().min(0),
            rejectedCount: z.number().int().min(0),
            createdAt: timestamp,
            completedAt: timestamp.nullable().optional(),
          })
          .strict(),
      )
      .optional(),
    counts: z
      .object({
        projects: z.number().int(),
        records: z.number().int(),
        revisions: z.number().int(),
        sources: z.number().int(),
        changePackages: z.number().int(),
        auditEntries: z.number().int(),
        reviewItems: z.number().int(),
        importedFiles: z.number().int(),
        dictionaryEntries: z.number().int().optional(),
        recordLinks: z.number().int().optional(),
        recordImages: z.number().int().optional(),
        projectCovers: z.number().int().optional(),
        manuscriptGroups: z.number().int().optional(),
        manuscriptDrafts: z.number().int().optional(),
        rewriteSourceLinks: z.number().int().optional(),
        readingPins: z.number().int().optional(),
        writingGoals: z.number().int().optional(),
        smartCollections: z.number().int().optional(),
        assistantPromptPresets: z.number().int().optional(),
        manuscriptAnnotations: z.number().int().optional(),
        compileProfiles: z.number().int().optional(),
        worldKindTemplates: z.number().int().optional(),
        worldCategoryDefinitions: z.number().int().optional(),
        continuitySuppressions: z.number().int().optional(),
        worldContradictionChecks: z.number().int().optional(),
        boards: z.number().int().optional(),
        boardCards: z.number().int().optional(),
        worldMaps: z.number().int().optional(),
        worldMapLayers: z.number().int().optional(),
        worldMapPins: z.number().int().optional(),
        placeRelations: z.number().int().optional(),
        recordRelations: z.number().int().optional(),
        sceneLocations: z.number().int().optional(),
        manuscriptStoryAnchors: z.number().int().optional(),
        storyEvents: z.number().int().optional(),
        storyEventLocations: z.number().int().optional(),
        storyEventScenes: z.number().int().optional(),
        storyEventOrders: z.number().int().optional(),
        storyEventEvidence: z.number().int().optional(),
        chapterAnalyses: z.number().int().optional(),
        characterAnalyses: z.number().int().optional(),
        proofreadRuns: z.number().int().optional(),
        weaveGrids: z.number().int().optional(),
        weaveThreads: z.number().int().optional(),
        weaveBeats: z.number().int().optional(),
        weaveBeatWorldRefs: z.number().int().optional(),
        weaveBeatManuscriptLinks: z.number().int().optional(),
        weaveStructures: z.number().int().optional(),
        weaveStructureStages: z.number().int().optional(),
        weaveStageIdeas: z.number().int().optional(),
        weavePlanningRows: z.number().int().optional(),
        weaveSetupPayoffs: z.number().int().optional(),
        weaveTemplates: z.number().int().optional(),
        weaveTemplateBeats: z.number().int().optional(),
        establishedFacts: z.number().int().optional(),
        factEvidence: z.number().int().optional(),
        assistantConversations: z.number().int().optional(),
        assistantMessages: z.number().int().optional(),
        assistantContextItems: z.number().int().optional(),
        assistantProposals: z.number().int().optional(),
        projectAssistantSettings: z.number().int().optional(),
      })
      .strict(),
    /** sha256 of the stable JSON serialization of every other top-level field. */
    checksum: z.string().regex(/^[0-9a-f]{64}$/),
  })
  .strict();

export type WorkspaceBackupV1 = z.output<typeof workspaceBackupV1Schema>;
export type BackupCounts = WorkspaceBackupV1["counts"];
