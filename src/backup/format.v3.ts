import { z } from "zod";
import { workspaceBackupV2Schema } from "@/backup/format.v2";
import {
  EDITORIAL_CITATION_STATUSES,
  EDITORIAL_EXCEPTION_CONTEXTS,
  EDITORIAL_MATCH_MODES,
  EDITORIAL_PREFERENCE_KINDS,
  EDITORIAL_THRESHOLD_SCOPES,
  EDITORIAL_VOCABULARY_STORE_VERSION,
} from "@/domain/editorialVocabulary";

/**
 * Portable workspace backup version 3.
 * Versions 1 and 2 stay readable. Version 3 is the version 2 payload plus
 * editorial-vocabulary arrays. Older applications refuse version 3 before writing.
 */
export const BACKUP_FORMAT_VERSION_V3 = 3;

const id = z.string().min(1).max(200);
const timestamp = z.iso.datetime();

const exclusiveScope = {
  projectId: id.nullable(),
  seriesId: id.nullable(),
};

function exclusiveScopeRefine<T extends { projectId: string | null; seriesId: string | null }>(row: T): boolean {
  return (row.projectId !== null && row.seriesId === null) || (row.projectId === null && row.seriesId !== null);
}

export const editorialVocabularyStoreBackupSchema = z
  .object({
    workspaceId: id,
    storeVersion: z.literal(EDITORIAL_VOCABULARY_STORE_VERSION),
    updatedAt: timestamp,
  })
  .strict();

export const editorialPreferenceBackupSchema = z
  .object({
    id,
    workspaceId: id,
    ...exclusiveScope,
    kind: z.enum(EDITORIAL_PREFERENCE_KINDS),
    phrase: z.string().min(1).max(200),
    phraseKey: z.string().min(1).max(200),
    matchMode: z.enum(EDITORIAL_MATCH_MODES),
    note: z.string().max(500),
    linkedPreferenceIds: z.array(id),
    createdAt: timestamp,
    updatedAt: timestamp,
  })
  .strict()
  .refine(exclusiveScopeRefine, { message: "Editorial preference must set exactly one of projectId or seriesId." });

export const editorialExceptionBackupSchema = z
  .object({
    id,
    workspaceId: id,
    ...exclusiveScope,
    preferenceId: id,
    contextKind: z.enum(EDITORIAL_EXCEPTION_CONTEXTS),
    draftId: id.nullable(),
    recordId: id.nullable(),
    note: z.string().max(500),
    citationStatus: z.enum(EDITORIAL_CITATION_STATUSES),
    createdAt: timestamp,
    updatedAt: timestamp,
  })
  .strict()
  .refine(exclusiveScopeRefine, { message: "Editorial exception must set exactly one of projectId or seriesId." });

export const editorialDismissalBackupSchema = z
  .object({
    id,
    workspaceId: id,
    ...exclusiveScope,
    preferenceId: id,
    draftId: id.nullable(),
    recordId: id,
    revisionNumber: z.number().int().min(1),
    startOffset: z.number().int().min(0),
    endOffset: z.number().int().min(0),
    excerpt: z.string().max(500),
    excerptHash: z.string().regex(/^[0-9a-f]{64}$/),
    reason: z.string().max(500),
    citationStatus: z.enum(EDITORIAL_CITATION_STATUSES),
    createdAt: timestamp,
  })
  .strict()
  .refine(exclusiveScopeRefine, { message: "Editorial dismissal must set exactly one of projectId or seriesId." });

export const editorialThresholdBackupSchema = z
  .object({
    id,
    workspaceId: id,
    ...exclusiveScope,
    scopeKind: z.enum(EDITORIAL_THRESHOLD_SCOPES),
    preferenceId: id.nullable(),
    threshold: z.number().int().min(1),
    citationStatus: z.enum(EDITORIAL_CITATION_STATUSES),
    createdAt: timestamp,
    updatedAt: timestamp,
  })
  .strict()
  .refine(exclusiveScopeRefine, { message: "Editorial threshold must set exactly one of projectId or seriesId." });

export const workspaceBackupV3Schema = workspaceBackupV2Schema
  .omit({ formatVersion: true, counts: true })
  .extend({
    formatVersion: z.literal(BACKUP_FORMAT_VERSION_V3),
    editorialVocabularyStore: editorialVocabularyStoreBackupSchema.nullable(),
    editorialPreferences: z.array(editorialPreferenceBackupSchema),
    editorialExceptions: z.array(editorialExceptionBackupSchema),
    editorialDismissals: z.array(editorialDismissalBackupSchema),
    editorialThresholds: z.array(editorialThresholdBackupSchema),
    counts: workspaceBackupV2Schema.shape.counts
      .extend({
        editorialPreferences: z.number().int(),
        editorialExceptions: z.number().int(),
        editorialDismissals: z.number().int(),
        editorialThresholds: z.number().int(),
      })
      .strict(),
  })
  .strict();

export type EditorialVocabularyStoreBackup = z.output<typeof editorialVocabularyStoreBackupSchema>;
export type EditorialPreferenceBackup = z.output<typeof editorialPreferenceBackupSchema>;
export type EditorialExceptionBackup = z.output<typeof editorialExceptionBackupSchema>;
export type EditorialDismissalBackup = z.output<typeof editorialDismissalBackupSchema>;
export type EditorialThresholdBackup = z.output<typeof editorialThresholdBackupSchema>;
export type WorkspaceBackupV3 = z.output<typeof workspaceBackupV3Schema>;
