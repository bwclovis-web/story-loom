-- Additive series identity. Existing tables are not rebuilt and existing rows are not rewritten.
-- A Series belongs to one workspace. SeriesMembership stores workspaceId so each
-- parent is foreign-keyed on (id, workspaceId). A project and a series in
-- different workspaces cannot be paired. projectId is the primary key, so a
-- project has at most one membership.
-- ON DELETE RESTRICT: deleting a series, a membership, or a workspace cannot
-- cascade into a project, record, revision, or reference.
-- The unique index on (seriesId, seriesPosition) refuses a repeated non-null
-- position. SQLite treats nulls as distinct, so an unset position may repeat.
-- A later reorder has to change the affected positions in one UPDATE.

CREATE UNIQUE INDEX "Project_id_workspaceId_key" ON "Project"("id", "workspaceId");

CREATE TABLE "Series" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "trashedAt" DATETIME,
    CONSTRAINT "Series_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Series_id_workspaceId_key" ON "Series"("id", "workspaceId");

CREATE INDEX "Series_workspaceId_idx" ON "Series"("workspaceId");

CREATE TABLE "SeriesMembership" (
    "projectId" TEXT NOT NULL PRIMARY KEY,
    "seriesId" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "seriesPosition" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SeriesMembership_projectId_workspaceId_fkey" FOREIGN KEY ("projectId", "workspaceId") REFERENCES "Project" ("id", "workspaceId") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "SeriesMembership_seriesId_workspaceId_fkey" FOREIGN KEY ("seriesId", "workspaceId") REFERENCES "Series" ("id", "workspaceId") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "SeriesMembership_seriesId_idx" ON "SeriesMembership"("seriesId");

CREATE INDEX "SeriesMembership_workspaceId_idx" ON "SeriesMembership"("workspaceId");

CREATE UNIQUE INDEX "SeriesMembership_projectId_workspaceId_key" ON "SeriesMembership"("projectId", "workspaceId");

CREATE UNIQUE INDEX "SeriesMembership_seriesId_seriesPosition_key" ON "SeriesMembership"("seriesId", "seriesPosition");
