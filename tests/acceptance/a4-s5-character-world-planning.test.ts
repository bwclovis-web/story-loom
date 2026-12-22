import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  emptyBookState,
  emptyCharacterDevelopment,
  emptySeriesPlan,
} from "@/domain/characterDevelopment";
import type { JsonObject } from "@/domain/json";
import { emptyWorldProfile, withWorldProfile } from "@/domain/worldProfile";
import type { Db } from "@/server/db";
import { saveCharacterDevelopment } from "@/server/services/characterDevelopmentService";
import { inspectCharacterWorldPlanning } from "@/server/services/characterWorldPlanningInspectionService";
import { createProject, createWorkspace } from "@/server/services/projectService";
import { createRecord, getRecord, updateRecord } from "@/server/services/recordService";
import { createSeries, createSeriesMembership } from "@/server/services/seriesIdentityService";
import { SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";
import { createStoryEvent } from "@/server/services/storyEventService";
import { addWeaveBeat, createWeaveGrid } from "@/server/services/weaveService";
import { WEAVE } from "@/ui/labels";
import { CharacterWorldPlanningInspection } from "../../src/app/projects/[projectId]/plan/character-world/CharacterWorldPlanningInspection";
import { WeaveBeatMilestoneLinks } from "../../src/app/projects/[projectId]/plan/weave/WeaveBeatMilestoneLinks";
import { beatsWithLinkedMilestones } from "@/weave/characterWorldPlanningInspection";
import { createTestDb } from "../helpers";

const BODY_MARKER = "A4S5-FIXTURE-BODY";

afterEach(() => {
  vi.unstubAllEnvs();
});

async function snapshot(db: Db) {
  const [records, revisions, beats, events, audits] = await Promise.all([
    db.record.findMany({
      orderBy: { id: "asc" },
      select: { id: true, body: true, title: true, fields: true, authorityStatus: true, currentRevision: true },
    }),
    db.revision.count(),
    db.weaveBeat.count(),
    db.storyEvent.findMany({ orderBy: { id: "asc" }, select: { id: true, planned: true, revision: true } }),
    db.auditEntry.count(),
  ]);
  return { records, revisions, beats, events, audits };
}

async function revisionOf(db: Db, id: string) {
  const row = await db.record.findFirstOrThrow({ where: { id }, select: { currentRevision: true } });
  return row.currentRevision;
}

describe("A4-S5 character and world planning inspection", () => {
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

  it("inspects stored ordinary planning as intention without writing", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { id: "wsp_a4s5", name: "A4S5 Press" });
      const project = await createProject(t.db, { id: "prj_a4s5", workspaceId: workspace.id, title: "Harbor Book" });
      await createRecord(t.db, project.id, {
        recordId: "rec_a4s5_ordinary",
        type: "character_dossier",
        title: "Mara Venn",
        body: BODY_MARKER,
        authorityStatus: "draft",
      });
      await createRecord(t.db, project.id, {
        recordId: "rec_a4s5_variant",
        type: "character_dossier",
        title: "Mara variant",
        body: "Variant fixture.",
        authorityStatus: "draft",
      });
      await createRecord(t.db, project.id, {
        recordId: "rec_a4s5_world",
        type: "worldbuilding",
        title: "Salt Guild",
        body: "World fixture body.",
        authorityStatus: "draft",
      });

      const grid = await createWeaveGrid(t.db, project.id, { title: "Original harbor", viewKind: "original" });
      const beat = await addWeaveBeat(t.db, project.id, grid.id, { title: "Harbor intention", x: 1, y: 1 });
      await createStoryEvent(t.db, project.id, { title: "Lantern Hour", planned: true });

      const ordinary = emptyCharacterDevelopment();
      ordinary.seriesPlan = {
        ...emptySeriesPlan(),
        overallArc: "Learns to share the harbor ledger.",
        intendedFinalState: "Keeps the ledger open.",
        approval: "approved",
      };
      ordinary.arcs = [
        {
          id: "arc_a4s5",
          title: "Harbor trust",
          description: "Intended later trust.",
          template: "positive_change",
          approval: "draft",
          movement: "paused",
          scope: "series",
          bookProjectId: null,
          parentArcId: null,
          participantRecordIds: [],
          relationId: null,
          perceptions: [],
          startingState: "",
          desiredOutcome: "",
          startingBelief: "",
          emergingTruth: "",
          internalConflict: "",
          externalConflict: "",
          stakes: "",
          notes: "",
          milestones: [
            {
              id: "mile_a4s5",
              title: "Shares the ledger",
              summary: "Planned turning point.",
              status: "planned",
              kind: "turning_point",
              bookProjectId: project.id,
              chapterRecordId: null,
              sceneRecordId: null,
              passageExcerpt: "",
              passageRevision: null,
              passageHash: null,
              storyEventId: null,
              weaveBeatId: beat.id,
              referenceRecordId: null,
              notes: "",
            },
          ],
        },
      ];
      ordinary.bookStates = [{ ...emptyBookState(project.id), externalGoal: "Keep the guild ledger dry." }];
      ordinary.stateChanges = [
        {
          id: "state_a4s5",
          facet: "belief",
          presence: "set",
          text: "The guild can be trusted.",
          approval: "draft",
          planned: true,
          bookProjectId: project.id,
          storyEventId: null,
          chapterRecordId: null,
          sceneRecordId: null,
          sequence: null,
          note: "",
          supersedesId: null,
          correctionNote: "",
          correctedAt: null,
        },
      ];
      ordinary.knowledge = [
        {
          id: "know_a4s5",
          kind: "secret",
          statement: "KNOWLEDGE-SHOULD-STAY-OFF",
          approval: "draft",
          planned: true,
          bookProjectId: project.id,
          fromStoryEventId: null,
          untilStoryEventId: null,
          sceneRecordId: null,
          holder: "character",
          aiVisibility: "omit",
          establishedFactId: null,
          provenance: { origin: "author", note: "" },
        },
      ];
      await saveCharacterDevelopment(t.db, project.id, {
        recordId: "rec_a4s5_ordinary",
        expectedRevision: await revisionOf(t.db, "rec_a4s5_ordinary"),
        profile: ordinary,
      });

      const variant = emptyCharacterDevelopment();
      variant.variant = {
        foundationRecordId: "rec_a4s5_ordinary",
        inheritedKeys: [],
        relationshipKind: "other",
        relationshipLabel: "",
      };
      variant.seriesPlan = {
        ...emptySeriesPlan(),
        overallArc: "VARIANT-PLAN-SHOULD-STAY-OFF",
        approval: "approved",
      };
      await saveCharacterDevelopment(t.db, project.id, {
        recordId: "rec_a4s5_variant",
        expectedRevision: await revisionOf(t.db, "rec_a4s5_variant"),
        profile: variant,
      });

      const worldRecord = await getRecord(t.db, project.id, "rec_a4s5_world");
      const world = emptyWorldProfile();
      world.summary = "Guild summary stays undated.";
      world.fieldHistory = [
        {
          id: "wfh_a4s5",
          fieldPath: "summary",
          definitionId: null,
          storage: "summary",
          presence: "set",
          value: "Harbor lights stay planned.",
          approval: "draft",
          planned: true,
          provenance: { origin: "author", note: "" },
          bookProjectId: project.id,
          storyEventId: null,
          chapterRecordId: null,
          sceneRecordId: null,
          sequence: null,
          worldScope: "book",
          note: "Intention only.",
          supersedesId: null,
          correctionNote: "",
          correctedAt: null,
        },
      ];
      await updateRecord(t.db, project.id, {
        recordId: worldRecord.id,
        expectedRevision: worldRecord.currentRevision,
        fields: withWorldProfile(worldRecord.fields as JsonObject, world),
      });

      const before = await snapshot(t.db);
      const inspection = await inspectCharacterWorldPlanning(t.db, project.id);
      expect(await snapshot(t.db)).toEqual(before);

      expect(inspection.omittedVariantCount).toBe(1);
      expect(inspection.characters.map((row) => row.id)).toEqual(["rec_a4s5_ordinary"]);
      expect(inspection.characters[0]?.seriesPlan.intention).toBe(true);
      expect(inspection.characters[0]?.seriesPlan.approval).toBe("approved");
      expect(inspection.characters[0]?.arcs[0]?.milestones[0]?.beat?.weaveBeatId).toBe(beat.id);
      expect(inspection.characters[0]?.arcs[0]?.milestones[0]?.beat?.unresolved).toBe(false);
      expect(inspection.beats.find((row) => row.id === beat.id)?.milestones[0]?.milestoneId).toBe("mile_a4s5");
      expect(inspection.worldRecords.some((row) => row.id === "rec_a4s5_world")).toBe(true);
      expect(inspection.worldRecords.find((row) => row.id === "rec_a4s5_world")?.plannedHistory[0]?.planned).toBe(true);
      expect(inspection.plannedEvents.map((row) => row.title)).toEqual(["Lantern Hour"]);

      const serialized = JSON.stringify(inspection);
      expect(serialized).not.toContain(BODY_MARKER);
      expect(serialized).not.toContain("VARIANT-PLAN-SHOULD-STAY-OFF");
      expect(serialized).not.toContain("KNOWLEDGE-SHOULD-STAY-OFF");
      expect(serialized).not.toContain("Established profile");

      const markup = renderToStaticMarkup(createElement(CharacterWorldPlanningInspection, { inspection }));
      expect(markup).toContain(WEAVE.characterWorldIntention);
      expect(markup).toContain(WEAVE.characterWorldInspectionBanner);
      expect(markup).toContain(WEAVE.characterWorldPlannedUntilRealized);
      expect(markup).toContain("Harbor Book");
      expect(markup).toContain("Learns to share the harbor ledger.");
      expect(markup).not.toContain(`<h2`);
      expect(markup).not.toContain("<h1");
      expect(markup).toContain(`/plan/weave/${grid.id}`);
      expect(markup).toContain("mile_a4s5");
      expect(markup).not.toContain("VARIANT-PLAN-SHOULD-STAY-OFF");
      expect(markup).not.toContain("Established profile");
      expect(markup).not.toContain(BODY_MARKER);

      const beatMarkup = renderToStaticMarkup(
        createElement(WeaveBeatMilestoneLinks, {
          projectId: project.id,
          beats: beatsWithLinkedMilestones(inspection, new Set([beat.id])),
        }),
      );
      expect(beatMarkup).toContain("Shares the ledger");
      expect(beatMarkup).toContain("#milestone-mile_a4s5");
      expect(beatMarkup).toContain(WEAVE.characterWorldIntention);

      const page = readFileSync(
        path.resolve(__dirname, "../../src/app/projects/[projectId]/plan/character-world/page.tsx"),
        "utf8",
      );
      expect(page).toContain("CharacterWorldPlanningInspection");
      expect(page).toContain("ProjectPageHeader");
      expect(page.match(/<h1/g)).toBeNull();

      const inspectionUi = readFileSync(
        path.resolve(__dirname, "../../src/app/projects/[projectId]/plan/character-world/CharacterWorldPlanningInspection.tsx"),
        "utf8",
      );
      expect(inspectionUi).not.toMatch(/<h1/);
      expect(inspectionUi).not.toContain("characterWorldInspectionHeading}</");
      expect(WEAVE.characterWorldNoCharacters).toBe("No ordinary character dossiers to inspect.");
      expect(WEAVE.characterWorldInspectionBanner).toContain("planned and AI-suggested milestones");

      const gridPage = readFileSync(
        path.resolve(__dirname, "../../src/app/projects/[projectId]/plan/weave/[gridId]/page.tsx"),
        "utf8",
      );
      expect(gridPage).toContain("WeaveBeatMilestoneLinks");
      expect(gridPage).toContain("ProjectPageHeader");

      const profileSource = readFileSync(path.resolve(__dirname, "../../src/domain/characterDevelopment.ts"), "utf8");
      expect(profileSource).toContain("## Established profile — Series plan");
    } finally {
      await t.cleanup();
    }
  });

  it("hides a home book's book-scoped world history from a sibling viewing book", async () => {
    const t = await createTestDb();
    try {
      const workspace = await createWorkspace(t.db, { id: "wsp_a4s5_sib", name: "A4S5 Sibling Press" });
      const home = await createProject(t.db, {
        id: "prj_a4s5_home",
        workspaceId: workspace.id,
        title: "Home Harbor",
      });
      const sibling = await createProject(t.db, {
        id: "prj_a4s5_sibling",
        workspaceId: workspace.id,
        title: "Sibling Harbor",
      });
      const series = await createSeries(t.db, { workspaceId: workspace.id, name: "Harbor shelf" });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: home.id, seriesPosition: 1 });
      await createSeriesMembership(t.db, { seriesId: series.id, projectId: sibling.id, seriesPosition: 2 });
      vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");

      await createRecord(t.db, home.id, {
        recordId: "rec_a4s5_shared_world",
        type: "worldbuilding",
        title: "Shared Salt Guild",
        body: "Shared world fixture.",
        authorityStatus: "draft",
        worldScope: "series",
      });

      const worldRecord = await getRecord(t.db, home.id, "rec_a4s5_shared_world");
      const world = emptyWorldProfile();
      world.fieldHistory = [
        {
          id: "wfh_series_planned",
          fieldPath: "summary",
          definitionId: null,
          storage: "summary",
          presence: "set",
          value: "SERIES-PLANNED-VISIBLE",
          approval: "draft",
          planned: true,
          provenance: { origin: "author", note: "" },
          bookProjectId: home.id,
          storyEventId: null,
          chapterRecordId: null,
          sceneRecordId: null,
          sequence: null,
          worldScope: "series",
          note: "",
          supersedesId: null,
          correctionNote: "",
          correctedAt: null,
        },
        {
          id: "wfh_series_realized",
          fieldPath: "summary",
          definitionId: null,
          storage: "summary",
          presence: "set",
          value: "SERIES-REALIZED-VISIBLE",
          approval: "approved",
          planned: false,
          provenance: { origin: "author", note: "" },
          bookProjectId: home.id,
          storyEventId: null,
          chapterRecordId: null,
          sceneRecordId: null,
          sequence: null,
          worldScope: "series",
          note: "",
          supersedesId: null,
          correctionNote: "",
          correctedAt: null,
        },
        {
          id: "wfh_home_planned",
          fieldPath: "summary",
          definitionId: null,
          storage: "summary",
          presence: "set",
          value: "HOME-BOOK-PLANNED-HIDDEN",
          approval: "draft",
          planned: true,
          provenance: { origin: "author", note: "" },
          bookProjectId: home.id,
          storyEventId: null,
          chapterRecordId: null,
          sceneRecordId: null,
          sequence: null,
          worldScope: "book",
          note: "",
          supersedesId: null,
          correctionNote: "",
          correctedAt: null,
        },
        {
          id: "wfh_home_realized",
          fieldPath: "summary",
          definitionId: null,
          storage: "summary",
          presence: "set",
          value: "HOME-BOOK-REALIZED-HIDDEN",
          approval: "approved",
          planned: false,
          provenance: { origin: "author", note: "" },
          bookProjectId: home.id,
          storyEventId: null,
          chapterRecordId: null,
          sceneRecordId: null,
          sequence: null,
          worldScope: "book",
          note: "",
          supersedesId: null,
          correctionNote: "",
          correctedAt: null,
        },
      ];
      await updateRecord(t.db, home.id, {
        recordId: worldRecord.id,
        expectedRevision: worldRecord.currentRevision,
        fields: withWorldProfile(worldRecord.fields as JsonObject, world),
      });

      const before = await snapshot(t.db);
      const siblingInspection = await inspectCharacterWorldPlanning(t.db, sibling.id);
      expect(await snapshot(t.db)).toEqual(before);

      const siblingWorld = siblingInspection.worldRecords.find((row) => row.id === "rec_a4s5_shared_world");
      expect(siblingWorld?.plannedHistory.map((row) => row.valueText)).toEqual(["SERIES-PLANNED-VISIBLE"]);
      expect(siblingWorld?.realizedHistory.map((row) => row.valueText)).toEqual(["SERIES-REALIZED-VISIBLE"]);
      const siblingSerialized = JSON.stringify(siblingInspection);
      expect(siblingSerialized).toContain("SERIES-PLANNED-VISIBLE");
      expect(siblingSerialized).toContain("SERIES-REALIZED-VISIBLE");
      expect(siblingSerialized).not.toContain("HOME-BOOK-PLANNED-HIDDEN");
      expect(siblingSerialized).not.toContain("HOME-BOOK-REALIZED-HIDDEN");

      const homeInspection = await inspectCharacterWorldPlanning(t.db, home.id);
      const homeSerialized = JSON.stringify(homeInspection);
      expect(homeSerialized).toContain("HOME-BOOK-PLANNED-HIDDEN");
      expect(homeSerialized).toContain("HOME-BOOK-REALIZED-HIDDEN");
    } finally {
      await t.cleanup();
    }
  });
});
