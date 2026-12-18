import { z } from "zod";
import { workspaceBackupV1Schema } from "@/backup/format.v1";

/**
 * Portable workspace backup version 2.
 * Version 1 stays strict and has no series keys. Version 2 is that payload
 * plus the Series rows that already exist in the database. It does not add
 * Weave build runs or sync-bundle fields.
 */
export const BACKUP_FORMAT_VERSION_V2 = 2;

const id = z.string().min(1).max(200);
const timestamp = z.iso.datetime();

export const seriesBackupSchema = z
  .object({
    id,
    workspaceId: id,
    name: z.string().min(1),
    createdAt: timestamp,
    trashedAt: timestamp.optional(),
  })
  .strict();

export const seriesMembershipBackupSchema = z
  .object({
    projectId: id,
    seriesId: id,
    workspaceId: id,
    /** Null means the author has not set a series position. */
    seriesPosition: z.number().int().nullable(),
    createdAt: timestamp,
  })
  .strict();

export const workspaceBackupV2Schema = workspaceBackupV1Schema
  .omit({ formatVersion: true, counts: true })
  .extend({
    formatVersion: z.literal(BACKUP_FORMAT_VERSION_V2),
    series: z.array(seriesBackupSchema),
    seriesMemberships: z.array(seriesMembershipBackupSchema),
    counts: workspaceBackupV1Schema.shape.counts
      .extend({
        series: z.number().int(),
        seriesMemberships: z.number().int(),
      })
      .strict(),
  })
  .strict();

export type SeriesBackup = z.output<typeof seriesBackupSchema>;
export type SeriesMembershipBackup = z.output<typeof seriesMembershipBackupSchema>;
export type WorkspaceBackupV2 = z.output<typeof workspaceBackupV2Schema>;
