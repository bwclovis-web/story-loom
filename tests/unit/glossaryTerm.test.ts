import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  emptyGlossaryTerm,
  glossaryTermApprovalProblems,
  glossaryTermRemapProblems,
  glossaryTermWriteProblems,
  remapGlossaryTermFields,
  withGlossaryTerm,
} from "@/domain/glossaryTerm";
import { canCreateManuscriptReferenceLink, canUseGlossaryTermOnUnsupportedRelationship } from "@/domain/referenceCapabilities";
import { isCopyableWorldReferenceType } from "@/domain/referenceCopy";
import { isLinkableReferenceType, RECORD_TYPE_LABELS, RECORD_TYPES } from "@/domain/recordTypes";
import { IMPORTABLE_TYPES } from "@/server/services/markdownImportService";
import { REFERENCE_RECORD_TYPES } from "@/assistant/proposalOutput";
import { remapRecordFields } from "@/server/services/backupIdRemap";
import { groupOfType } from "@/ui/navigation";
import { workspaceBackupV1Schema } from "@/backup/format.v1";
import { syncBundleRecordSchema } from "@/backup/syncBundle.v1";
import { operationSchema } from "@/changePackage/schema.v1";

const root = path.resolve(__dirname, "../..");

describe("glossary term contract", () => {
  it("keeps glossary_term as a World standalone reference with a distinct label", () => {
    expect(RECORD_TYPES).toContain("glossary_term");
    expect(RECORD_TYPE_LABELS.glossary_term).toBe("Glossary term");
    expect(RECORD_TYPE_LABELS.rules_glossary).toBe("Rules & glossary");
    expect(groupOfType("glossary_term")).toBe("world");
    expect(isLinkableReferenceType("glossary_term")).toBe(true);
    expect(canCreateManuscriptReferenceLink("glossary_term")).toBe(false);
    expect(canCreateManuscriptReferenceLink("worldbuilding")).toBe(true);
    expect(canUseGlossaryTermOnUnsupportedRelationship("glossary_term")).toBe(false);
  });

  it("excludes glossary terms from import, copy, assistant proposals, and generic create forms", () => {
    expect(IMPORTABLE_TYPES).not.toContain("glossary_term");
    expect(isCopyableWorldReferenceType("glossary_term")).toBe(false);
    expect(isCopyableWorldReferenceType("rules_glossary")).toBe(true);
    expect(REFERENCE_RECORD_TYPES).not.toContain("glossary_term");
    const form = readFileSync(path.join(root, "src/app/projects/[projectId]/NewRecordForm.tsx"), "utf8");
    expect(form).toContain('t !== "glossary_term"');
    const hubFilter = readFileSync(path.join(root, "src/components/world/WorldHubFilterForm.tsx"), "utf8");
    const hubTypeList = readFileSync(path.join(root, "src/components/world/WorldReferenceFilters.tsx"), "utf8");
    expect(hubFilter).toContain("WORLD_HUB_TYPES");
    expect(hubFilter).not.toContain("WORLD_TYPES.map");
    expect(hubTypeList).toContain("WORLD_HUB_TYPES");
    expect(hubTypeList).not.toContain("WORLD_TYPES.map");
  });

  it("accepts glossary_term on backup, sync, and change-package enums", () => {
    expect(workspaceBackupV1Schema.shape.records.element.shape.type.safeParse("glossary_term").success).toBe(true);
    expect(syncBundleRecordSchema.shape.type.safeParse("glossary_term").success).toBe(true);
    expect(
      operationSchema.safeParse({
        op: "create_record",
        type: "glossary_term",
        title: "Quay bell",
        authorityStatus: "draft",
      }).success,
    ).toBe(true);
  });

  it("refuses unsupported versions and requires a definition before approval", () => {
    expect(glossaryTermWriteProblems({ version: 2, definition: "A quay bell." })[0]?.message).toMatch(/not supported/);
    const fields = withGlossaryTerm({}, emptyGlossaryTerm());
    expect(glossaryTermApprovalProblems(fields, "approved")[0]?.message).toMatch(/definition/);
    expect(
      glossaryTermApprovalProblems(withGlossaryTerm({}, { ...emptyGlossaryTerm(), definition: "A quay bell." }), "approved"),
    ).toEqual([]);
  });

  it("remaps glossary citations and association identities", () => {
    const fields = remapRecordFields(
      {
        glossaryTerm: {
          version: 1,
          definition: "A quay bell.",
          alternatives: ["bell"],
          pronunciation: "",
          examples: [],
          categories: ["harbor"],
          associations: [{ kind: "regional", recordId: "rec_old", label: "Quay" }],
          citations: ["rec_old"],
          visibility: "author",
          extra: "keep",
        },
      },
      new Map([["rec_old", "rec_new"]]),
    );
    const term = fields.glossaryTerm as {
      associations: Array<{ recordId: string }>;
      citations: string[];
      extra: string;
    };
    expect(term.citations).toEqual(["rec_new"]);
    expect(term.associations[0]?.recordId).toBe("rec_new");
    expect(term.extra).toBe("keep");
    expect(glossaryTermRemapProblems({ glossaryTerm: { citations: [1] } }).length).toBeGreaterThan(0);
    expect(glossaryTermRemapProblems({}, "glossary_term")[0]?.message).toMatch(/requires fields.glossaryTerm/);
    expect(glossaryTermRemapProblems({ glossaryTerm: { version: 2 } }, "glossary_term")[0]?.message).toMatch(/not supported/);
    expect(glossaryTermRemapProblems({}, "worldbuilding")).toEqual([]);
    expect(remapGlossaryTermFields({ note: "x" }, new Map()).note).toBe("x");
  });
});
