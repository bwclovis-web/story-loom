-- Additive editorial vocabulary store. Existing tables are not rebuilt and
-- existing rows are not rewritten. Preference writes are not manuscript
-- revisions. Foreign keys use RESTRICT so a mistaken parent delete cannot
-- cascade into editorial rows. Project and series keys are exclusive.

CREATE TABLE "EditorialVocabularyStore" (
    "workspaceId" TEXT NOT NULL PRIMARY KEY,
    "storeVersion" INTEGER NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "EditorialVocabularyStore_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "EditorialPreference" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workspaceId" TEXT NOT NULL,
    "projectId" TEXT,
    "seriesId" TEXT,
    "kind" TEXT NOT NULL,
    "phrase" TEXT NOT NULL,
    "phraseKey" TEXT NOT NULL,
    "matchMode" TEXT NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "linkedPreferenceIdsJson" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "EditorialPreference_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "EditorialPreference_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "EditorialPreference_seriesId_fkey" FOREIGN KEY ("seriesId") REFERENCES "Series" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "EditorialPreference_scope_exclusive" CHECK (
      ("projectId" IS NOT NULL AND "seriesId" IS NULL) OR
      ("projectId" IS NULL AND "seriesId" IS NOT NULL)
    )
);

CREATE INDEX "EditorialPreference_workspaceId_projectId_idx" ON "EditorialPreference"("workspaceId", "projectId");
CREATE INDEX "EditorialPreference_workspaceId_seriesId_idx" ON "EditorialPreference"("workspaceId", "seriesId");
CREATE INDEX "EditorialPreference_workspaceId_phraseKey_idx" ON "EditorialPreference"("workspaceId", "phraseKey");

CREATE TABLE "EditorialException" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workspaceId" TEXT NOT NULL,
    "projectId" TEXT,
    "seriesId" TEXT,
    "preferenceId" TEXT NOT NULL,
    "contextKind" TEXT NOT NULL,
    "draftId" TEXT,
    "recordId" TEXT,
    "note" TEXT NOT NULL DEFAULT '',
    "citationStatus" TEXT NOT NULL DEFAULT 'active',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "EditorialException_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "EditorialException_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "EditorialException_seriesId_fkey" FOREIGN KEY ("seriesId") REFERENCES "Series" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "EditorialException_scope_exclusive" CHECK (
      ("projectId" IS NOT NULL AND "seriesId" IS NULL) OR
      ("projectId" IS NULL AND "seriesId" IS NOT NULL)
    )
);

CREATE INDEX "EditorialException_workspaceId_projectId_idx" ON "EditorialException"("workspaceId", "projectId");
CREATE INDEX "EditorialException_workspaceId_seriesId_idx" ON "EditorialException"("workspaceId", "seriesId");
CREATE INDEX "EditorialException_preferenceId_idx" ON "EditorialException"("preferenceId");

CREATE TABLE "EditorialDismissal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workspaceId" TEXT NOT NULL,
    "projectId" TEXT,
    "seriesId" TEXT,
    "preferenceId" TEXT NOT NULL,
    "draftId" TEXT,
    "recordId" TEXT NOT NULL,
    "revisionNumber" INTEGER NOT NULL,
    "startOffset" INTEGER NOT NULL,
    "endOffset" INTEGER NOT NULL,
    "excerpt" TEXT NOT NULL,
    "excerptHash" TEXT NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',
    "citationStatus" TEXT NOT NULL DEFAULT 'active',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EditorialDismissal_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "EditorialDismissal_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "EditorialDismissal_seriesId_fkey" FOREIGN KEY ("seriesId") REFERENCES "Series" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "EditorialDismissal_scope_exclusive" CHECK (
      ("projectId" IS NOT NULL AND "seriesId" IS NULL) OR
      ("projectId" IS NULL AND "seriesId" IS NOT NULL)
    )
);

CREATE INDEX "EditorialDismissal_workspaceId_projectId_idx" ON "EditorialDismissal"("workspaceId", "projectId");
CREATE INDEX "EditorialDismissal_workspaceId_seriesId_idx" ON "EditorialDismissal"("workspaceId", "seriesId");
CREATE INDEX "EditorialDismissal_preferenceId_idx" ON "EditorialDismissal"("preferenceId");
CREATE INDEX "EditorialDismissal_recordId_idx" ON "EditorialDismissal"("recordId");

CREATE TABLE "EditorialThreshold" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workspaceId" TEXT NOT NULL,
    "projectId" TEXT,
    "seriesId" TEXT,
    "scopeKind" TEXT NOT NULL,
    "preferenceId" TEXT,
    "threshold" INTEGER NOT NULL,
    "citationStatus" TEXT NOT NULL DEFAULT 'active',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "EditorialThreshold_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "EditorialThreshold_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "EditorialThreshold_seriesId_fkey" FOREIGN KEY ("seriesId") REFERENCES "Series" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "EditorialThreshold_scope_exclusive" CHECK (
      ("projectId" IS NOT NULL AND "seriesId" IS NULL) OR
      ("projectId" IS NULL AND "seriesId" IS NOT NULL)
    )
);

CREATE INDEX "EditorialThreshold_workspaceId_projectId_idx" ON "EditorialThreshold"("workspaceId", "projectId");
CREATE INDEX "EditorialThreshold_workspaceId_seriesId_idx" ON "EditorialThreshold"("workspaceId", "seriesId");
CREATE INDEX "EditorialThreshold_preferenceId_idx" ON "EditorialThreshold"("preferenceId");
