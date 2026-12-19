import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SeriesMappingPreview } from "@/components/library/SeriesMappingPreview";
import {
  buildLegacySeriesMappingPreview,
  presentSeriesMappingPreview,
  type LegacyMappingProjectInput,
} from "@/domain/seriesMappingPreview";
import { SERIES_MAPPING } from "@/ui/labels";

function project(overrides: Partial<LegacyMappingProjectInput> & Pick<LegacyMappingProjectInput, "id">): LegacyMappingProjectInput {
  return {
    workspaceId: "wsp_north",
    title: overrides.id,
    seriesName: null,
    bookName: null,
    assignmentRevision: 0,
    trashedAt: null,
    ...overrides,
  };
}

describe("legacy series mapping preview", () => {
  it("keeps blank names standalone and does not infer a series position", () => {
    const preview = buildLegacySeriesMappingPreview({
      workspaceId: "wsp_north",
      projects: [
        project({ id: "prj_blank", title: "Blank Name", seriesName: "   ", bookName: "  Gate  ", assignmentRevision: 2 }),
        project({ id: "prj_null", title: "No Name", seriesName: null, bookName: "Book 3" }),
        project({ id: "prj_empty", title: "Empty Name", seriesName: "" }),
      ],
    });

    expect(preview.applied).toBe(false);
    expect(preview.proposedGroups).toEqual([]);
    expect(preview.ambiguities).toEqual([]);
    expect(preview.standalone.map((member) => member.projectId)).toEqual(["prj_empty", "prj_blank", "prj_null"]);
    expect(preview.standalone.map((member) => member.seriesPosition)).toEqual([null, null, null]);
    expect(preview.standalone.find((member) => member.projectId === "prj_blank")).toMatchObject({
      seriesName: "   ",
      bookName: "  Gate  ",
      assignmentRevision: 2,
      proposed: false,
    });
    expect(preview.preservedProjects.map((row) => row.projectId)).toEqual(["prj_blank", "prj_empty", "prj_null"]);
  });

  it("groups an exact legacy name and flags case and whitespace without merging", () => {
    const preview = buildLegacySeriesMappingPreview({
      workspaceId: "wsp_north",
      projects: [
        project({ id: "prj_b", title: "Second", seriesName: "Harbor", bookName: "Book B", assignmentRevision: 4 }),
        project({ id: "prj_a", title: "First", seriesName: "Harbor", bookName: "Book A", assignmentRevision: 3 }),
        project({ id: "prj_case", title: "Lower", seriesName: "harbor", bookName: "Book 9" }),
        project({ id: "prj_space", title: "Spaced", seriesName: "Harbor ", bookName: "Book 1" }),
        project({
          id: "prj_trashed",
          title: "Shelved",
          seriesName: "Harbor",
          bookName: "Book Z",
          trashedAt: "2026-01-02T00:00:00.000Z",
          assignmentRevision: 8,
        }),
      ],
    });

    expect(preview.proposedGroups.map((group) => group.seriesName)).toEqual(["Harbor", "Harbor ", "harbor"]);
    const harbor = preview.proposedGroups[0];
    expect(harbor.proposedMembers.map((member) => member.projectId)).toEqual(["prj_a", "prj_b"]);
    expect(harbor.proposedMembers.map((member) => member.seriesPosition)).toEqual([null, null]);
    expect(harbor.inactiveMembers.map((member) => member.projectId)).toEqual(["prj_trashed"]);
    expect(harbor.inactiveMembers[0]).toMatchObject({ proposed: false, assignmentRevision: 8, seriesName: "Harbor" });
    expect(preview.proposedGroups[1].proposedMembers.map((member) => member.projectId)).toEqual(["prj_space"]);
    expect(preview.proposedGroups[2].proposedMembers.map((member) => member.projectId)).toEqual(["prj_case"]);
    expect(preview.ambiguities).toEqual([
      {
        id: "Harbor\u0000Harbor \u0000harbor",
        kind: "case-and-whitespace",
        seriesNames: ["Harbor", "Harbor ", "harbor"],
        projectIds: ["prj_a", "prj_b", "prj_case", "prj_space", "prj_trashed"],
      },
    ]);
    expect(preview.standalone).toEqual([]);
  });

  it("keeps the same series name in another workspace as a separate preview", () => {
    const rows = [
      project({ id: "prj_north", workspaceId: "wsp_north", title: "North Gate", seriesName: "Harbor" }),
      project({ id: "prj_south", workspaceId: "wsp_south", title: "South Gate", seriesName: "Harbor" }),
    ];
    const north = buildLegacySeriesMappingPreview({
      workspaceId: "wsp_north",
      projects: rows.filter((row) => row.workspaceId === "wsp_north"),
    });
    const south = buildLegacySeriesMappingPreview({
      workspaceId: "wsp_south",
      projects: rows.filter((row) => row.workspaceId === "wsp_south"),
    });

    expect(north.proposedGroups[0].proposedMembers.map((member) => member.projectId)).toEqual(["prj_north"]);
    expect(south.proposedGroups[0].proposedMembers.map((member) => member.projectId)).toEqual(["prj_south"]);
    expect(north.previewToken).not.toBe(south.previewToken);
    expect(() =>
      buildLegacySeriesMappingPreview({ workspaceId: "wsp_north", projects: rows }),
    ).toThrow(/cannot mix workspaces/);
  });

  it("does not invent missing books or a series position from a designation", () => {
    const preview = buildLegacySeriesMappingPreview({
      workspaceId: "wsp_north",
      projects: [
        project({ id: "prj_3", title: "Volume Three", seriesName: "Lantern", bookName: "Book 3" }),
        project({ id: "prj_1", title: "Volume One", seriesName: "Lantern", bookName: "Book 1" }),
      ],
    });
    expect(preview.proposedGroups).toHaveLength(1);
    expect(preview.proposedGroups[0].proposedMembers.map((member) => [member.projectId, member.bookName, member.seriesPosition])).toEqual([
      ["prj_1", "Book 1", null],
      ["prj_3", "Book 3", null],
    ]);
  });

  it("returns the same preview for the same rows regardless of input order", () => {
    const first = project({ id: "prj_a", title: "First", seriesName: "North", bookName: "Book B", assignmentRevision: 1 });
    const second = project({ id: "prj_b", title: "Second", seriesName: "north", assignmentRevision: 2 });
    const forward = buildLegacySeriesMappingPreview({ workspaceId: "wsp_north", projects: [first, second] });
    const backward = buildLegacySeriesMappingPreview({ workspaceId: "wsp_north", projects: [second, first] });
    expect(backward).toEqual(forward);
    expect(forward.ambiguities[0].kind).toBe("case");
    expect(forward.preservedProjects.map((row) => row.assignmentRevision)).toEqual([1, 2]);
  });

  it("lists a trashed-only name as inactive and not as a proposed member", () => {
    const preview = buildLegacySeriesMappingPreview({
      workspaceId: "wsp_north",
      projects: [
        project({
          id: "prj_old",
          title: "Old Gate",
          seriesName: "Retired",
          trashedAt: "2026-02-02T00:00:00.000Z",
        }),
        project({ id: "prj_loose", title: "Loose", seriesName: " ", trashedAt: "2026-02-03T00:00:00.000Z" }),
      ],
    });
    expect(preview.proposedGroups).toEqual([]);
    expect(preview.standalone).toEqual([]);
    expect(preview.inactiveGroups[0].proposedMembers).toEqual([]);
    expect(preview.inactiveGroups[0].inactiveMembers[0].projectId).toBe("prj_old");
    expect(preview.inactiveStandalone[0].projectId).toBe("prj_loose");
  });

  it("renders accessible preview controls and a disabled apply action", () => {
    const preview = buildLegacySeriesMappingPreview({
      workspaceId: "wsp_north",
      projects: [
        project({ id: "prj_live", title: "Live Gate", seriesName: "Harbor", bookName: "Book 1", assignmentRevision: 5 }),
        project({ id: "prj_alone", title: "Alone", seriesName: null }),
        project({
          id: "prj_old",
          title: "Old Gate",
          seriesName: "harbor",
          trashedAt: "2026-01-02T00:00:00.000Z",
        }),
      ],
    });
    const html = renderToStaticMarkup(createElement(SeriesMappingPreview, { preview, workspaceName: "North Press" }));

    expect(html).toContain(SERIES_MAPPING.applyUnavailable);
    expect(html).not.toContain("<form");
    expect(html).toContain("Proposed series");
    expect(html).toContain("Standalone projects");
    expect(html).toContain("Ambiguous names");
    expect(html).toContain("Inactive projects");
    expect(html).toContain("Live Gate");
    expect(html).toContain("href=\"/projects/prj_live\"");
    expect(html).toContain("In Trash. Not proposed as a member.");
    expect(html).toContain("href=\"/trash\"");
    expect(html).toContain("Assignment revision 5");
    expect(html).toContain("Project id prj_live");
    expect(html).toContain("disabled");
    expect(html).toContain(SERIES_MAPPING.applyUnavailable);
    expect(html).not.toMatch(/seriesPosition":[1-9]/);
  });

  it("asks for an explicit confirmation when the series tables are already present", () => {
    const preview = buildLegacySeriesMappingPreview({
      workspaceId: "wsp_north",
      projects: [
        project({ id: "prj_live", title: "Live Gate", seriesName: "Harbor", bookName: "Gate", assignmentRevision: 5 }),
        project({ id: "prj_alone", title: "Alone", seriesName: null }),
      ],
    });
    const html = renderToStaticMarkup(
      createElement(SeriesMappingPreview, { preview, workspaceName: "North Press", schemaReady: true }),
    );
    expect(html).toContain("<form");
    expect(html).toContain(SERIES_MAPPING.confirmLabel);
    expect(html).toContain(SERIES_MAPPING.confirmApply);
    expect(html).toContain(preview.previewToken);
    expect(html).toContain("1 series and 1 membership");
    expect(html).toContain("Series position stays unset");
    expect(html).not.toContain("migrate the database");
  });

  it("hides confirmed members from proposals and standalone lists", () => {
    const preview = buildLegacySeriesMappingPreview({
      workspaceId: "wsp_north",
      projects: [
        project({ id: "prj_home", title: "Home", seriesName: null }),
        project({ id: "prj_member", title: "Member", seriesName: null }),
        project({ id: "prj_left", title: "Leftover", seriesName: "Harbor Books" }),
        project({ id: "prj_alone", title: "Alone", seriesName: null }),
      ],
    });
    const presented = presentSeriesMappingPreview(preview, [
      { memberships: [{ projectId: "prj_home" }, { projectId: "prj_member" }] },
    ]);
    expect(presented.standalone.map((member) => member.projectId)).toEqual(["prj_alone"]);
    expect(presented.proposedGroups.map((group) => group.seriesName)).toEqual(["Harbor Books"]);
    expect(presented.previewToken).toBe(preview.previewToken);

    const html = renderToStaticMarkup(
      createElement(SeriesMappingPreview, {
        preview: presented,
        workspaceName: "North Press",
        schemaReady: true,
        confirmed: [
          {
            id: "ser_live",
            name: "Lantern Cycle",
            memberships: [
              { projectId: "prj_home", seriesPosition: null },
              { projectId: "prj_member", seriesPosition: null },
            ],
          },
        ],
      }),
    );
    expect(html).toContain("Harbor Books");
    expect(html).toContain("1 series and 1 membership");
    expect(html).toContain("1 standalone project stays standalone");
    expect(html).not.toContain("Home");
    expect(html).toContain("Lantern Cycle");
  });

  it("does not give the preview service a write path", () => {
    const root = path.resolve(__dirname, "../..");
    const service = readFileSync(path.join(root, "src/server/services/seriesMappingPreviewService.ts"), "utf8");
    const page = readFileSync(path.join(root, "src/app/(site)/workspaces/[workspaceId]/series-mapping/page.tsx"), "utf8");
    expect(service).not.toMatch(/seriesIdentityService|listSeriesBookProjects|applyAssignments|\$executeRaw|\.update\(|\.create\(|\.delete\(/);
    expect(page).not.toMatch(/seriesIdentityService|applyAssignments/);
    expect(service).toContain('FROM "Project"');
    expect(service).not.toContain("SeriesMembership");
  });
});
