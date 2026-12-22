# Workspace backup format (`wordly.workspace-backup`, v1, v2, and v3)

A complete copy of one workspace, produced by **Backup & restore** in the app,
`GET /backup/<workspaceId>`, or `pnpm db:backup`. Schema:
[`src/backup/format.v1.ts`](../src/backup/format.v1.ts).

## Contents

| Field | What it preserves |
| --- | --- |
| `workspace`, `projects` | IDs, names, creation times, and `trashedAt` when it is in the Trash (optional; absent means not in the Trash). Optional Series/Book/Draft fields on a project (`seriesName`, `bookName`, `draftKind`, `assignmentRevision`) are written only when set; older backups omit them and restore as unassigned. Optional `defaultReadingDraftId` / `defaultExportDraftId` point at manuscript drafts; omitted when unset |
| `manuscriptGroups` | Named chapter groups for optional manuscript assignments: `id`, `projectId`, `label`, `position`, `draftKind`, `createdAt`. Optional: backups made before assignments existed omit it and restore with no groups |
| `manuscriptDrafts` | Same-project Zero draft / Author manuscript trees: `id`, `projectId`, `kind`, `label`, `completedAt`, `createdAt`. Optional: older backups omit it and restore with no drafts (legacy single manuscript) |
| `records` | Current content, type, canon status (`authorityStatus`), superseded-by link, protection flag, current revision, and `parentRecordId` (the chapter of a scene, or the chapter or scene of a scene note; optional, and treated as none in backups made before scenes existed), and `position` (book order of a chapter or scene the author has moved; omitted otherwise, and such records follow positioned ones in creation order), and optional `groupId` / `worldScope` (Series/Book/Draft assignments; omitted when unassigned), and optional `draftId` (manuscript draft; omitted when unassigned). A record in the Trash also has `trashedAt` and `trashBatchId` (the records moved together, restored together); both are omitted otherwise. `glossary_term` records travel in this array with `fields.glossaryTerm`. An application older than the first build that knows `glossary_term` cannot restore a portable backup that contains that type |
| `revisions` | Every revision's full snapshot, content hash, and the provenance source that created it |
| `sources` | Provenance: kind (ui / change_package / markdown_import / docx_import / scrivener_import / api / restore / autosave / reference_copy), actor, conversation label, URL, package ID, original filename. A `reference_copy` source stores the source project, source record, exact source revision, original canon status, destination project, and copy time in the conversation label. Format versions 1 and 2 both carry these source rows. Restore still rejects unknown source kinds. An application older than the first build that accepts `reference_copy` cannot restore a portable backup that contains that kind. Format version stays 1 or 2; this does not add a schema column. A sync bundle does not carry source kinds or copy provenance. The SQLite snapshot in a full backup keeps the `Source` rows. |
| `changePackages` | Applied package identity: (`projectId`, `packageId`), content hash, the exact raw JSON, and the stored result |
| `auditEntries` | The full audit log with details JSON verbatim |
| `reviewItems` | Open and resolved review items, including what triggered them |
| `importedFiles` | Each imported Markdown file's original name, exact content, hash, and which record revision it produced |
| `dictionaryEntries` | The author's dictionary: word, match-case flag, note, origin, and `projectId` (null for a workspace-wide word). Optional: backups made before the dictionary existed omit it and restore with an empty dictionary |
| `recordLinks` | Reference links from a chapter or scene to a reference record: `id`, `projectId`, `fromRecordId`, `toRecordId`, `createdAt`. Optional: backups made before scenes existed omit it and restore with no links |
| `rewriteSourceLinks` | Author-rewrite pins from a blank rewrite chapter/scene to an exact Zero-draft revision: `id`, `projectId`, `fromRecordId`, `toRecordId`, `toRevisionNumber`, `position`, `createdAt`. Optional: older backups omit it and restore with no pins |
| `readingPins` | Ordered reading pins for references beside prose: `id`, `projectId`, `scopeDraftId` (draft id, or `""` for legacy project-level), `recordId`, `position`, `createdAt`. Optional: older backups omit it and restore with an empty list. Pin/unpin never creates or removes `recordLinks` |
| `worldKindTemplates` | Custom field definitions for a worldbuilding kind name: `id`, `projectId`, `kind`, `fields` (`key`, `label`, optional `multiline`), optional `worldScope` (`book` \| `series`), optional `definitionId`, `label`, `description`, `categorySlug`, `subcategorySlug`, and `profileSpec` (Living World Profile definition). Optional: older backups omit it and restore with no templates / local scope / no profile extensions. These are not records |
| `worldCategoryDefinitions` | Custom World Hub categories / subcategories: `id`, `projectId`, `slug`, `label`, optional `description`, optional `parentCategorySlug` (null = top-level; set = subcategory under a built-in or custom parent), optional `worldScope` (`book` \| `series`). Optional: older backups omit it and restore with no custom categories. These are not records |
| `continuitySuppressions` | Continuity Ledger Mark intentional / Ignore rows: `id`, `projectId`, `issueKey`, `reason` (`intentional` \| `ignored`), optional `note` / `actor`, `createdAt`. Optional: older backups omit → none. Does not change manuscript text |
| `compileProfiles` | One manuscript compile profile per project: front matter (`titlePageBody`, `copyrightPageBody`, `dedicationBody`, `acknowledgementsBody`), `sceneBreakGlyph`, `chapterHeadingStyle`, `includeSynopses`, `includeMarginComments`. Optional layout keys: `trimSize` (`5x8`, `5.5x8.5`, `6x9`, `A4`, `Letter`), `marginInches` (0.5–1.25), `runningHeader`, `runningFooter`, `fontPreset` (`serif`, `sans`, `mono`), `spacingPreset` (`novel`, `tight`, `loose`), `firstParagraphNoIndent`, `dropCap`, `includeToc`, `backMatterBody`, `excludedRecordIds`. Older backups omit the layout keys and restore with the defaults (6×9 in, 0.75 in margins, serif, novel spacing, contents on, drop cap off, nothing excluded). A backup that includes those keys will not restore on an older app that rejects unknown keys. Excluding a record leaves it out of PDF, DOCX, and EPUB only |
| `boards` | World boards: `id`, `projectId`, `title`, `templateKey` (`blank` \| `geography`), `createdAt`, `updatedAt`. Optional: older backups omit → no boards |
| `boardCards` | Cards on boards: `id`, `boardId`, `projectId`, `kind` (`record` \| `image` \| `note`), optional `recordId` / `imageId`, `noteTitle`, `noteBody`, `x`, `y`, `width`, `height`, `zIndex`, `createdAt`. Optional: older backups omit → empty. Removing a card only removes this row |
| `weaveGrids` | Plan Weave canvases: `id`, `projectId`, `title`, `viewKind`, optional `layoutMode` (`freeform` \| `plot_grid`; omitted → freeform), optional `preferredSurface` (`beat_sheet` \| `story_grid` \| `chapter_grid` \| `freeform`; omitted/null → legacy default from `layoutMode`), `sourceTemplateId`, `createdAt`, `updatedAt`. Optional: older backups omit → no Weave |
| `weaveThreads` | Story-thread columns for plot-grid layout: `id`, `gridId`, `projectId`, `title`, `position`, `createdAt`. Optional: older backups omit → no threads |
| `weavePlanningRows` | Story-grid planning moments (presentation order, not chronology): `id`, `gridId`, `projectId`, `title`, `position`, optional `contentRevision`, timestamps. Optional: older backups omit → none |
| `weaveBeats` | Story ideas on a grid: title, body (author text, never framework guidance), decision, optional `manuscriptRecordId` (legacy primary link), optional `threadId` / `planningRowId` / `cellOrder`, optional `contentRevision` (omitted → 1), freeform `x`/`y`/`width`/`height`/`zIndex`. Optional. Linking a beat never changes manuscript book order or duplicates prose in word counts |
| `weaveBeatWorldRefs`, `weaveBeatManuscriptLinks`, `weaveSetupPayoffs`, `weaveTemplates`, `weaveTemplateBeats` | World citations; optional extra manuscript placements (legacy readers keep `manuscriptRecordId`); setup→payoff; templates. Optional: older backups omit → empty |
| `weaveStructures`, `weaveStructureStages`, `weaveStageIdeas` | Adopted structure copies (source preset id/version/attribution), framework stages (title/guidance/notes), and explicit stage↔idea links. Optional: older backups omit → none; never silently inferred into old plans |
| `recordImages` | Images on reference documents: `id`, `projectId`, `recordId`, `name` (unique within the record; the text refers to it as `image:<name>`), `originalFilename`, `mimeType` (PNG, JPEG, GIF or WebP), `byteSize`, `width`, `height`, `contentHash` (sha256 of the file), `dataBase64` (the file itself), `caption`, `altText`, `position`, `createdAt`, `updatedAt`. Optional: backups made before images existed omit it and restore with no images |
| `assistantConversations` | In-app assistant threads: `id`, `workspaceId`, `projectId`, `title`, optional `summary`, `createdAt`, `updatedAt`. Optional: older backups omit → none |
| `assistantMessages` | Messages in those threads (role, mode, content, status, usage, included message ids, timestamps). Optional |
| `assistantContextItems` | Record/passage/section snapshots sent with a message. Optional |
| `assistantProposals` | Prepared change proposals tied to assistant messages. Optional |
| `projectAssistantSettings` | Per-project prefs (`autoIncludeRecent`, `recentContextBudgetChars`). Optional: omit → defaults |
| `proofreadRuns` | Proofreading, selection-assist, and beat-draft request records: ids, record, revision, mode, scope, range, content hash, status, usage, and suggestion counts. Suggestion text is not stored. Optional: older backups omit it and restore with no proofread runs. A stored character-analysis progress label may exceed 500 characters; the portable file accepts one up to 4000 characters and refuses a longer label instead of shortening it |
| `counts`, `checksum` | Row counts (optional arrays as above), and a sha256 over the stable serialization of every other field |
| `app.migrations` | Schema migrations known to the app that wrote the file |

Other connections between records are stored inside records
(`supersededByRecordId`) and fields (`aliases`, any JSON). They are part of each
record and revision and are restored with them. `parentRecordId` is set when a
scene or scene note is created, changes only when the author moves a scene to
another chapter, and is not part of revisions; neither is `position`. Moves are
recorded in the audit log. Reference links
have no revisions; adding or removing one is recorded in the audit log. Images
have no revisions either: adding, captioning or removing one is recorded in the
audit log, and older revisions that show a removed image say it is not found.
Image files make a backup larger, roughly four thirds of their stored size.

## Validation before any write

A restore checks the whole file first and writes nothing if any check fails:

- format and version; schema of every row; checksum; declared counts;
- unique IDs; every reference resolves within the backup (project, record, source, superseded-by, parent, link ends, image record);
- every scene has a chapter as parent, every scene note has a chapter or scene in the same project, and every
  reference link goes from a chapter or scene to a reference record, with no pair repeated;
- glossary term records restore with the other records. Restore refuses unauthorized glossary relationship rows before writing, including manuscript links, reading pins, Weave citations, map pins and hosts, board cards, scene and story-event locations, place and record relations, and established facts. New-workspace restore remaps `fields.glossaryTerm` association and citation identities, or refuses before writing;
- every record has revisions 1..current with no gaps, each revision matches its
  content hash, and each record's current content equals its latest revision;
- each package's raw JSON still hashes to its stored content hash; each imported file matches its hash;
- each dictionary entry belongs to the backed-up workspace, names a project in the backup (or none), and is a single valid word;
- each image belongs to a reference record (not a chapter or scene) in the same project, has a name unique within
  that record, and its decoded data matches its size, its hash and the format it claims;
- historical revision provenance matches the record's current home, unless a complete validated
  `record.ownership_transfer` audit lineage reconstructs that historical home and ends at the current home;
- a record with a `trashBatchId` also has `trashedAt`;
- the backup was not written by a newer schema than this app;
- when preserving IDs, none of them already exist in the target database;
- for format version 2, series and membership ids are unique, every membership stays in the backup workspace, references resolve, and a non-null series position is not repeated in one series;
- for format version 2, the target database already has both `Series` and `SeriesMembership`. A missing or partial schema is rejected before any write, and the restore does not create the tables.

## Series identity

Format version 1 does not include `series` or `seriesMemberships`. Restoring a v1 file does not create `Series` or `SeriesMembership` rows, and it does not turn `seriesName` into membership. `seriesName` remains the legacy label stored on the project.

The writer chooses the version from one read of the database:

| Database | File |
| --- | --- |
| `Series` and `SeriesMembership` are both absent | Version 1. The Series delegates are not queried |
| Both tables exist and this workspace has no `Series` rows | Version 1. There are no series rows to carry |
| Both tables exist and this workspace has one or more `Series` rows, including a series with no members and a series in the Trash | Version 2. Both arrays are present. `seriesMemberships` may be empty |
| Only one of the two tables exists, or a required column is missing | Backup creation fails. The writer does not fall back to version 1 |

Version 2 adds:

| Field | What it preserves |
| --- | --- |
| `series` | `id`, `workspaceId`, `name`, `createdAt`, and `trashedAt` when the series is in the Trash. `name` is stored and restored verbatim |
| `seriesMemberships` | `projectId` (the membership's only identity), `seriesId`, `workspaceId`, `seriesPosition` (`null` when unset), `createdAt`. There is no separate membership id |
| `counts.series`, `counts.seriesMemberships` | Required on version 2 and absent on version 1 |

`workspaceId` on every series and membership must be the backup workspace. A project has one membership. A repeated non-null `seriesPosition` in one series is rejected. Several null positions are allowed. A version 2 restore writes series rows only when the target already has both tables. It does not run a migration and it does not create the tables. A version 2 file restored into a database without those tables is rejected before any write.

`app.migrations` is still the list of migration folders known to the writing app. A listed series migration does not mean the source database has the tables, and restore does not apply it.

A version 2 file accepts a series-scoped reference that lives in one project and points at a record in another when both projects have a membership in the same series in that file. The stored series name is not that check. A version 1 file still accepts that reference when the stored series names match after trim. Neither version turns a series name into membership on restore.

Version 2 creation runs the same internal consistency check as restore before the file is returned or written. If that check fails, creation throws and no portable file is published. A full backup keeps the SQLite snapshot that was already written and reports that the portable backup was not published. A missing record and a membership-incompatible reference are reported separately. Historical rows stay in the database.

## Editorial vocabulary

When the editorial vocabulary store has rows, the writer publishes format version 3. Version 3 keeps Series identity from version 2 and adds:

| Field | What it preserves |
| --- | --- |
| `editorialVocabularyStore` | Workspace store version, or `null` when the workspace has editorial rows without a store metadata row |
| `editorialPreferences` | Avoid or preferred phrases, match mode, exclusive `projectId` or `seriesId`, optional links |
| `editorialExceptions` | Durable exceptions, accepted usages, and dialogue exemptions, including unresolved citations |
| `editorialDismissals` | Revision-pinned finding dismissals, including unresolved citations |
| `editorialThresholds` | Global and per-term overuse thresholds |
| `counts.editorialPreferences`, `counts.editorialExceptions`, `counts.editorialDismissals`, `counts.editorialThresholds` | Required on version 3 |

Versions 1 and 2 stay readable. A version 1 or version 2 restore on this application restores empty editorial lists when those arrays are absent. Version 3 restore refuses a missing or partial editorial schema before any write and does not create the tables. Restore does not migrate the database. Older applications refuse a version 3 file before writing. Restore refuses a missing or unremappable required owning `projectId` or `seriesId` and writes nothing. Optional unresolved citations are preserved and reported in the restore outcome.

## Ownership-transfer lineage

Portable versions 1, 2, and 3 already carry `auditEntries`. A dedicated audit action `record.ownership_transfer` can record a reviewed World-reference home change without a format-version bump and without rewriting historical `Source.projectId`. Ordinary audit actions, including `project.assign`, are not transfer lineage. Version 3 keeps Series identity from version 2 and still carries that lineage.

Restore validates that payload before it allows a historical source/current-home difference. Sequence numbers, not timestamps or revision numbers alone, order successive transfers of the same record. Non-transfer workspaces keep the previous rule: every revision source belongs to the record's current project. Version 1 creation runs the same consistency check when transfer lineage is present, so it does not publish a transferred file that restore would refuse.

The checksum still detects accidental damage. It does not prove that a portable file was not intentionally rewritten.

## Older applications and ownership transfer

An older application that still requires every revision `Source.projectId` to equal current `Record.projectId` will refuse a portable backup of a transferred workspace. That refusal is the compatibility behavior. Rolling back after a transfer needs the pre-transfer SQLite snapshot. A post-transfer portable backup is not a rollback path for that older application. Opening a live transferred SQLite file in an older application is unsupported if that application assumes source and home always match.

The SQLite snapshot remains the complete copy of persisted data. Version 2 does not add `WeaveBuildRun` or proofread suggestion text. The sync bundle is a separate format and is unchanged.

## Restore modes

| Mode | Where | IDs | Use |
| --- | --- | --- | --- |
| Separate database | `pnpm db:restore <file> --new-database <path>` | Preserved exactly | Verify a backup, or recover onto a fresh file |
| New workspace | App: **Backup & restore**, or `pnpm db:restore <file> --into-current` | All new | Inspect an old state beside current work |

Both run in a single transaction. If anything fails, nothing is written. In
new-workspace mode, IDs inside stored result and audit JSON are rewritten to
the new IDs. Raw package JSON and its hash are kept verbatim, so applied
packages are still recognized (`already_applied`) in the restored copy. A
`workspace.restore` audit entry records the backup checksum and the ID mapping.

Projects and records in the Trash stay in the Trash after a restore. In
new-workspace mode the restored workspace itself is never in the Trash, even if
the backup was taken while it was. Because the Trash fields are written only
when set, a backup of a workspace with nothing in the Trash is identical to one
made before the Trash existed.

## Older applications and `reference_copy`

Portable restore validates `Source.kind` against the kinds that application
knows. After any `reference_copy` row exists, a portable version 1 or version 2
backup of that workspace cannot be restored by an older application. Rolling
back to that older application therefore needs the pre-copy SQLite snapshot, or
the later application must stay in place. Do not restore a post-copy portable
backup into the older application. Sync bundles remain comparable because they
do not carry source kinds.
