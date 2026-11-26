-- Explicit story-time anchors for chapters and scenes.
-- Absence means unanchored. Not manuscript order and not revelation links.
-- Does not rewrite prose. revision refuses a stale rewrite of the same anchor.

-- CreateTable
CREATE TABLE "ManuscriptStoryAnchor" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "manuscriptRecordId" TEXT NOT NULL,
    "relation" TEXT NOT NULL,
    "storyEventId" TEXT,
    "eventTitleSnapshot" TEXT NOT NULL DEFAULT '',
    "revision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ManuscriptStoryAnchor_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ManuscriptStoryAnchor_manuscriptRecordId_fkey" FOREIGN KEY ("manuscriptRecordId") REFERENCES "Record" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ManuscriptStoryAnchor_storyEventId_fkey" FOREIGN KEY ("storyEventId") REFERENCES "StoryEvent" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "ManuscriptStoryAnchor_manuscriptRecordId_key" ON "ManuscriptStoryAnchor"("manuscriptRecordId");

-- CreateIndex
CREATE INDEX "ManuscriptStoryAnchor_projectId_idx" ON "ManuscriptStoryAnchor"("projectId");

-- CreateIndex
CREATE INDEX "ManuscriptStoryAnchor_storyEventId_idx" ON "ManuscriptStoryAnchor"("storyEventId");
