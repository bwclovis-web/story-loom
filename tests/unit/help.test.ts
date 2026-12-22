import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { HELP_ROUTES, HELP_SCRIPTS, HELP_SECTIONS } from "@/help/outline";

const root = path.resolve(__dirname, "../..");
const helpSource = readFileSync(path.join(root, "src/help/HelpContent.tsx"), "utf8");
const helpText = helpSource.replace(/\s+/g, " ");

describe("How to use help", () => {
  it("has unique section anchors", () => {
    const ids = HELP_SECTIONS.flatMap((s) => [s.id, ...("children" in s ? s.children.map((c) => c.id) : [])]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("only cites pnpm scripts that exist", () => {
    const scripts = Object.keys(JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")).scripts);
    for (const script of HELP_SCRIPTS) expect(scripts).toContain(script);

    const cited = [...helpSource.matchAll(/script="([^"]+)"/g)].map((m) => m[1]);
    expect(cited.length).toBeGreaterThan(0);
    for (const script of cited) expect(HELP_SCRIPTS).toContain(script);
  });

  it("only describes routes that exist", () => {
    const appDir = path.join(root, "src/app");
    // Route groups such as (site) do not appear in the URL.
    const groups = readdirSync(appDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && /^\(.+\)$/.test(d.name))
      .map((d) => d.name);
    for (const route of HELP_ROUTES) {
      const segments = route.split("/").filter(Boolean);
      const dirs = [appDir, ...groups.map((g) => path.join(appDir, g))].map((base) => path.join(base, ...segments));
      const exists = dirs.some((dir) => ["page.tsx", "route.ts"].some((f) => existsSync(path.join(dir, f))));
      expect(exists, `${route} has no page.tsx or route.ts`).toBe(true);
    }
  });

  it("keeps destructive database commands out of the help", () => {
    expect(helpSource).not.toMatch(/db:reset|migrate reset/);
  });

  it("cites the reviewed blocking-dependent removal controls", () => {
    expect(helpSource).toContain("SERIES_DETACH.resolveHeading");
    expect(helpSource).toContain("SERIES_DETACH.resolveConfirmApply");
    expect(helpSource).toContain("SERIES_DETACH.keepChoice");
  });

  it("documents already-invalid detach blockers", () => {
    expect(helpText).toContain("A citation that is already unrestorable is also blocking");
    expect(helpText).toContain("An unavailable citation is not permission to ignore it.");
  });

  it("does not offer dedicated unshare as an Upgrade resolution for sibling citations", () => {
    expect(helpText).toContain("reviewed removal, copy, or remapping");
    expect(helpText).toContain("Dedicated unshare also refuses while those sibling dependents remain.");
    expect(helpText).not.toContain("reviewed removal, copy, remapping, or dedicated");
  });

  it("keeps glossary terms off World hub document-type lists", () => {
    expect(helpSource).toContain('t !== "glossary_term"');
    expect(helpText).toContain("Glossary terms live on");
    expect(helpText).toContain("not as hub document types");
    expect(helpText).toContain("Glossary terms are created on");
    expect(helpText).toContain("not from those generic create or import choices");
  });

  it("documents deferred scene-location remapping", () => {
    expect(helpText).toContain("scene locations, and character-development JSON stay deferred");
    expect(helpText).toContain("A series-scoped relation can remap only when the copy is shared");
  });

  it("documents Weave picker citations and series-compatible restore", () => {
    expect(helpSource).toContain("REFERENCE_PICKER.open");
    expect(helpText).toContain("including a series-shared reference whose home is another confirmed member");
    expect(helpText).toContain("Glossary terms stay on");
    expect(helpText).toContain("are not listed or cited on");
    expect(helpText).toContain("Restore accepts a Weave citation of a series-shared World record");
    expect(helpText).toContain("Weave citations of another member are blocking");
    expect(helpText).toContain("A blocking Weave citation is removed on that");
    expect(helpText).toContain("This leave page does not delete Weave citations");
    expect(helpText).toContain("Each blocking row names the dependent, the affected book, the container, the dependent type, and the cited reference");
  });

  it("documents reviewed ownership transfer", () => {
    expect(helpSource).toContain("OWNERSHIP_TRANSFER.previewAction");
    expect(helpText).toContain("Keep ownership in the current home is the default");
    expect(helpText).toContain("Images and proofread runs follow the new home");
    expect(helpText).toContain("Only live World references owned by the current book can be transferred");
    expect(helpText).toContain("Glossary terms stay on the glossary");
    expect(helpText).not.toContain("Move-to-book is unavailable");
  });

  it("documents nested-record and glossary link refusals separately", () => {
    expect(helpSource).toContain("REFERENCE_LINKS.createUnavailable");
    expect(helpText).toContain("Scene notes and other nested records show");
    expect(helpText).toContain("A glossary term is refused with that glossary rule");
    expect(helpText).not.toContain("This record cannot take a simple explicit link. Glossary terms stay on the glossary.");
  });

  it("documents that Relationships lists stored Linked rows", () => {
    expect(helpText).toContain("including typed edges and any simple");
    expect(helpText).toContain("Typed creation stays limited to characters, organizations, and places");
    expect(helpText).toContain("including a simple");
    expect(helpText).toContain("on a newly eligible standalone reference");
    expect(helpSource).toContain("WORLD.recordRelations");
    expect(helpSource).toContain("WORLD.inspectorRelationships");
    expect(helpSource).toContain("INFOBOX.heading");
    expect(helpText).toContain("series-shared sibling page");
  });
});
