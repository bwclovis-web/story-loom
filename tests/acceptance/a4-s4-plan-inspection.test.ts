import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { Db } from "@/server/db";
import { startAuthorRewrite } from "@/server/services/draftService";
import { createProject, createWorkspace } from "@/server/services/projectService";
import { createRecord, moveRecordToTrash } from "@/server/services/recordService";
import { createStoryEvent, addStoryEventEvidence, linkStoryEventScene } from "@/server/services/storyEventService";
import { setAnchor } from "@/server/services/storyTimeAnchorService";
import { addWeaveBeat, addWeaveSetupPayoff, createWeaveGrid } from "@/server/services/weaveService";
import { setWeaveIdeaManuscriptPlacements } from "@/server/services/weaveStructureService";
import { inspectWeavePlanProgress } from "@/server/services/weavePlanInspectionService";
import { WEAVE } from "@/ui/labels";
import { WeavePlanInspection } from "../../src/app/projects/[projectId]/plan/weave/WeavePlanInspection";
import { createTestDb } from "../helpers";

const PROSE_LATE = "QUAYLIGHT-FIXTURE-PROSE";
const PROSE_MAP = "MAPLIGHT-FIXTURE-PROSE";

async function snapshot(db: Db) {
  const [records, revisions, beats, grids, events, audits, links, setups, scenes] = await Promise.all([
    db.record.findMany({
      orderBy: { id: "asc" },
      select: { id: true, body: true, title: true, authorityStatus: true, currentRevision: true, position: true, draftId: true },
    }),
    db.revision.count(),
    db.weaveBeat.count(),
    db.weaveGrid.count(),
    db.storyEvent.findMany({ orderBy: { id: "asc" }, select: { id: true, planned: true, revision: true, title: true } }),
    db.auditEntry.count(),
    db.weaveBeatManuscriptLink.count(),
    db.weaveSetupPayoff.count(),
    db.storyEventScene.count(),
  ]);
  return { records, revisions, beats, grids, events, audits, links, setups, scenes };
}

async function recordRevision(db: Db, id: string) {
  const row = await db.record.findFirstOrThrow({ where: { id }, select: { currentRevision: true } });
  return row.currentRevision;
}

async function eventRevision(db: Db, id: string) {
  const row = await db.storyEvent.findFirstOrThrow({ where: { id }, select: { revision: true } });
  return row.revision;
}

describe("A4-S4 plan, mapping, and progress inspection", () => {
  it("uses an isolated temporary database", async () => {
    const t = await createTestDb();
    try {
      const file = t.file.replace(/\\/g, "/").toLowerCase();
      expect(file.endsWith("/prisma/dev.db")).toBe(false);
      expect(file.includes("c:/repos/wordlyeditor/prisma/dev.db")).toBe(false);
    } finally {
      await t.cleanup();
    }
  });

  it("compares the original plan with links and selected-draft evidence without writing", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { id: "wsp_a4s4", name: "A4S4 Press" });
      const project = await createProject(t.db, { id: "prj_a4s4", workspaceId: workspace.id, title: "Harbor Book" });
      const other = await createProject(t.db, { id: "prj_a4s4_other", workspaceId: workspace.id, title: "Other Book" });
      await createRecord(t.db, project.id, {
        recordId: "rec_a4s4_late",
        type: "manuscript_chapter",
        title: "Late chapter",
        body: PROSE_LATE,
        authorityStatus: "draft",
      });
      await createRecord(t.db, project.id, {
        recordId: "rec_a4s4_scene",
        type: "manuscript_scene",
        title: "Harbor scene",
        body: "A scene note without the chapter marker.",
        authorityStatus: "draft",
        parentRecordId: "rec_a4s4_late",
      });
      await createRecord(t.db, project.id, {
        recordId: "rec_a4s4_doomed",
        type: "manuscript_chapter",
        title: "Doomed chapter",
        body: "A short doomed page.",
        authorityStatus: "draft",
      });
      await createRecord(t.db, project.id, {
        recordId: "rec_a4s4_map",
        type: "manuscript_chapter",
        title: "Map chapter",
        body: PROSE_MAP,
        authorityStatus: "draft",
      });
      await createRecord(t.db, project.id, {
        recordId: "rec_a4s4_reveal",
        type: "manuscript_scene",
        title: "Unmapped reveal",
        body: "A revealing scene.",
        authorityStatus: "draft",
        parentRecordId: "rec_a4s4_late",
      });
      await createRecord(t.db, project.id, {
        recordId: "rec_a4s4_dossier",
        type: "character_dossier",
        title: "Knowledge dossier",
        body: "Planned knowledge stays off this inspection.",
        authorityStatus: "draft",
      });
      await t.db.record.update({ where: { id: "rec_a4s4_late" }, data: { position: 50 } });
      await t.db.record.update({ where: { id: "rec_a4s4_doomed" }, data: { position: 1 } });

      const original = await createWeaveGrid(t.db, project.id, { title: "Original harbor", viewKind: "original" });
      const harbor = await addWeaveBeat(t.db, project.id, original.id, { title: "Harbor intention", x: 1, y: 1 });
      await setWeaveIdeaManuscriptPlacements(t.db, project.id, harbor.id, ["rec_a4s4_late", "rec_a4s4_scene"]);
      const cut = await addWeaveBeat(t.db, project.id, original.id, {
        title: "Cut payoff",
        x: 2,
        y: 1,
        manuscriptRecordId: "rec_a4s4_doomed",
      });
      const empty = await addWeaveBeat(t.db, project.id, original.id, { title: "Empty idea", x: 3, y: 1 });
      await addWeaveSetupPayoff(t.db, project.id, { fromBeatId: harbor.id, toBeatId: cut.id, note: "still open" });
      await addWeaveSetupPayoff(t.db, project.id, { fromBeatId: harbor.id, toBeatId: empty.id });
      await addWeaveSetupPayoff(t.db, project.id, { fromBeatId: cut.id, toBeatId: harbor.id });

      const zero = await createWeaveGrid(t.db, project.id, { title: "Zero map", viewKind: "zero_draft_map" });
      await addWeaveBeat(t.db, project.id, zero.id, {
        title: "Zero map only",
        x: 1,
        y: 1,
        manuscriptRecordId: "rec_a4s4_map",
      });

      const pinned = await createStoryEvent(t.db, project.id, { title: "Pinned Gale", planned: false });
      await addStoryEventEvidence(t.db, project.id, pinned.id, {
        sourceRecordId: "rec_a4s4_late",
        passageStart: 0,
        passageEnd: PROSE_LATE.length,
        expectedRevision: await eventRevision(t.db, pinned.id),
      });
      const mapped = await createStoryEvent(t.db, project.id, { title: "Mapped gale", planned: false });
      await addStoryEventEvidence(t.db, project.id, mapped.id, {
        sourceRecordId: "rec_a4s4_map",
        passageStart: 0,
        passageEnd: PROSE_MAP.length,
        expectedRevision: await eventRevision(t.db, mapped.id),
      });
      const lantern = await createStoryEvent(t.db, project.id, { title: "Lantern Hour", planned: false, timeLabel: "Before the harbor" });
      await setAnchor(t.db, project.id, "rec_a4s4_doomed", {
        relation: "before",
        storyEventId: lantern.id,
        expectedAnchorRevision: null,
        expectedRecordRevision: await recordRevision(t.db, "rec_a4s4_doomed"),
      });
      await setAnchor(t.db, project.id, "rec_a4s4_late", {
        relation: "after",
        storyEventId: lantern.id,
        expectedAnchorRevision: null,
        expectedRecordRevision: await recordRevision(t.db, "rec_a4s4_late"),
      });
      await linkStoryEventScene(
        t.db,
        project.id,
        lantern.id,
        "rec_a4s4_reveal",
        await eventRevision(t.db, lantern.id),
      );
      await createStoryEvent(t.db, project.id, { title: "Promised Storm", planned: true, timeLabel: "" });
      await createStoryEvent(t.db, project.id, { title: "Amber bell", planned: true, timeLabel: "Year 900" });
      await createStoryEvent(t.db, other.id, { title: "Other book storm", planned: true });
      await moveRecordToTrash(t.db, project.id, "rec_a4s4_doomed", true);

      const before = await snapshot(t.db);
      const inspection = await inspectWeavePlanProgress(t.db, project.id, null);
      const again = await inspectWeavePlanProgress(t.db, project.id, null);
      expect(await snapshot(t.db)).toEqual(before);
      expect(again).toEqual(inspection);

      expect(inspection.selectedDraft.kind).toBe("legacy");
      expect(inspection.originalBeats.map((beat) => beat.title)).toEqual([
        "Harbor intention",
        "Cut payoff",
        "Empty idea",
      ]);
      expect(inspection.originalBeats.map((beat) => beat.mapped)).toEqual([true, false, false]);
      expect(inspection.originalBeats[0]?.links.map((link) => link.recordId)).toEqual([
        "rec_a4s4_late",
        "rec_a4s4_scene",
      ]);
      expect(inspection.originalBeats[0]?.evidence.map((item) => item.eventTitle)).toEqual(["Pinned Gale"]);
      expect(inspection.originalBeats[0]?.evidence[0]?.evidenceKindLabel).toBe("Zero-draft evidence");
      expect(inspection.unlinkedEvidence.map((item) => item.sourceTitle)).toEqual(["Map chapter"]);
      expect(inspection.progress).toEqual({
        mappedBeatCount: 1,
        liveManuscriptLinkCount: 2,
        unmappedBeatCount: 2,
        openSetupPayoffCount: 2,
        plannedEventCount: 2,
      });
      expect(inspection.openSetupPayoffs.map((link) => link.toTitle)).toEqual(["Cut payoff", "Empty idea"]);
      expect(inspection.plannedEvents.map((event) => event.title)).toEqual(["Amber bell", "Promised Storm"]);
      expect(inspection.plannedEvents[0]?.timeLabel).toBe("Year 900");

      const rendered = JSON.stringify(inspection);
      expect(rendered).not.toContain(PROSE_LATE);
      expect(rendered).not.toContain(PROSE_MAP);
      expect(rendered).not.toContain("Zero map only");
      expect(rendered).not.toContain("Unmapped reveal");
      expect(rendered).not.toContain("Lantern Hour");
      expect(rendered).not.toContain("Other book storm");
      expect(rendered).not.toContain("Knowledge dossier");
      expect(rendered).not.toContain("seriesPosition");
      expect(rendered).not.toContain("passageExcerpt");

      const html = renderToStaticMarkup(createElement(WeavePlanInspection, { inspection }));
      expect(html).toContain(WEAVE.planInspectionHeading);
      expect(html).toContain(WEAVE.planInspectionOrders);
      expect(html).not.toContain("<h1");
      expect(html).not.toContain(PROSE_LATE);
      expect(html).not.toContain(PROSE_MAP);
      expect(html).not.toContain("Lantern Hour");
      expect(html).not.toContain("Unmapped reveal");

      const page = readFileSync(
        path.resolve(__dirname, "../../src/app/projects/[projectId]/plan/weave/[gridId]/page.tsx"),
        "utf8",
      );
      expect(page).toContain("WeavePlanInspection");
      expect(page).toContain("ProjectPageHeader");
      expect(page.match(/<h1/g)).toBeNull();
    } finally {
      await t.cleanup();
    }
  });

  it("keeps another draft's pinned passage off the selected draft", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { id: "wsp_a4s4b", name: "A4S4 Drafts" });
      const project = await createProject(t.db, { id: "prj_a4s4b", workspaceId: workspace.id, title: "Draft Book" });
      await createRecord(t.db, project.id, {
        recordId: "rec_a4s4b_ch",
        type: "manuscript_chapter",
        title: "Zero chapter",
        body: PROSE_LATE,
        authorityStatus: "draft",
      });
      const rewrite = await startAuthorRewrite(t.db, project.id);
      const original = await createWeaveGrid(t.db, project.id, { title: "Original", viewKind: "original" });
      const beat = await addWeaveBeat(t.db, project.id, original.id, {
        title: "Zero intention",
        x: 1,
        y: 1,
        manuscriptRecordId: "rec_a4s4b_ch",
      });
      const pinned = await createStoryEvent(t.db, project.id, { title: "Zero gale", planned: true });
      await addStoryEventEvidence(t.db, project.id, pinned.id, {
        sourceRecordId: "rec_a4s4b_ch",
        passageStart: 0,
        passageEnd: PROSE_LATE.length,
        expectedRevision: await eventRevision(t.db, pinned.id),
      });
      const before = await snapshot(t.db);

      const zeroView = await inspectWeavePlanProgress(t.db, project.id, rewrite.zeroDraft.id);
      const authorView = await inspectWeavePlanProgress(t.db, project.id, rewrite.authorDraft.id);
      expect(await snapshot(t.db)).toEqual(before);

      expect(zeroView.selectedDraft).toEqual({
        kind: "selected",
        id: rewrite.zeroDraft.id,
        label: rewrite.zeroDraft.label,
      });
      expect(zeroView.originalBeats[0]?.id).toBe(beat.id);
      expect(zeroView.originalBeats[0]?.links[0]?.onSelectedDraft).toBe(true);
      expect(zeroView.originalBeats[0]?.evidence).toHaveLength(1);
      expect(zeroView.otherDraftEvidenceCount).toBe(0);
      expect(authorView.originalBeats[0]?.links[0]?.onSelectedDraft).toBe(false);
      expect(authorView.originalBeats[0]?.evidence).toEqual([]);
      expect(authorView.otherDraftEvidenceCount).toBe(1);
      expect(authorView.progress.mappedBeatCount).toBe(1);
      expect(authorView.progress.plannedEventCount).toBe(1);
      expect(JSON.stringify(authorView)).not.toContain(PROSE_LATE);
      expect(JSON.stringify(zeroView)).not.toContain(PROSE_LATE);
    } finally {
      await t.cleanup();
    }
  });
});
