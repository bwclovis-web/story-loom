import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { scanSensoryText, sensorySavedBodyIdentity } from "@/writing/sensoryAnalysis";
import {
  buildSensoryWritePanelReport,
  resolveSensoryWritePanelState,
  sensoryBookReportHref,
  sensoryWriteManuscriptBodyUnsaved,
  sensoryWriteOccurrenceHref,
  sensoryWritePanelPin,
} from "@/writing/sensoryWritePanel";

const root = path.resolve(__dirname, "../..");

describe("sensory Write panel", () => {
  const body = "Mara saw the pale lamp and heard a bell.";

  it("reuses the shared sensory engine for the open chapter or scene", () => {
    expect(buildSensoryWritePanelReport(body)).toEqual(scanSensoryText(body));
    const source = readFileSync(path.join(root, "src/writing/sensoryWritePanel.ts"), "utf8");
    expect(source).toContain("scanSensoryText");
    expect(source).not.toMatch(/SENSORY_LEXICON/);
  });

  it("keeps the panel closed by default and mounts it in the Write workspace", () => {
    const panel = readFileSync(path.join(root, "src/components/writing/SensoryWritePanel.tsx"), "utf8");
    const page = readFileSync(path.join(root, "src/app/projects/[projectId]/records/[recordId]/page.tsx"), "utf8");
    const editor = readFileSync(path.join(root, "src/app/projects/[projectId]/records/[recordId]/WriteEditor.tsx"), "utf8");
    expect(panel).toContain("MenuPopover");
    expect(panel).toContain('className="sensory-write-launch"');
    expect(panel).toContain("useState(false)");
    expect(panel).not.toContain('<details className="sensory-write-panel panel">');
    expect(page).toContain("SensoryWritePanel");
    expect(page).toContain("sensoryPanel=");
    expect(page).toContain("record.type === \"manuscript_chapter\" || record.type === \"manuscript_scene\"");
    expect(page).not.toMatch(/<SensoryWritePanel[\s\S]*?\/>\s*<WriteEditor/);
    expect(page).not.toContain("record-writing-progress");
    expect(editor).toContain("sensoryPanel?: ReactNode");
    expect(editor).toContain("tools={props.sensoryPanel}");
    expect(editor).not.toMatch(/<\/header>\s*\{props\.sensoryPanel\}/);
    expect(editor).toContain("data-saved-manuscript-body");
    expect(editor).toContain("value={serverBaseline.body}");
    expect(panel).toContain("data-saved-manuscript-body");
    expect(panel).toContain("sensoryWriteManuscriptBodyUnsaved");
    expect(panel).not.toContain("hasUnsaved");
  });

  it("marks unsaved manuscript body text stale and refuses occurrence jumps", () => {
    const pin = sensoryWritePanelPin(2, body);
    const liveBody = `${body} Then she waited.`;
    expect(sensoryWriteManuscriptBodyUnsaved(liveBody, body)).toBe(true);
    const state = resolveSensoryWritePanelState(pin, {
      revision: 2,
      body: liveBody,
      unsaved: true,
    });
    expect(state.stale).toBe(true);
    expect(state.canJump).toBe(false);
    expect(state.report).toEqual(scanSensoryText(body));
    expect(state.pin.bodyIdentity).toBe(sensorySavedBodyIdentity(body));
  });

  it("keeps saved jumps when notes or title-only edits leave the saved body unchanged", () => {
    const pin = sensoryWritePanelPin(2, body);
    expect(sensoryWriteManuscriptBodyUnsaved(body, body)).toBe(false);
    const state = resolveSensoryWritePanelState(pin, {
      revision: 2,
      body,
      unsaved: false,
    });
    expect(state.stale).toBe(false);
    expect(state.canJump).toBe(true);
    expect(state.report).toEqual(scanSensoryText(body));
    expect(state.pin.bodyIdentity).toBe(sensorySavedBodyIdentity(body));
  });

  it("recomputes after a save or coalesced autosave that changes the saved body", () => {
    const pin = sensoryWritePanelPin(2, body);
    const nextBody = "Mara saw the pale lamp and heard a bell, then smelled rain.";
    const state = resolveSensoryWritePanelState(pin, {
      revision: 2,
      body: nextBody,
      unsaved: false,
    });
    expect(state.stale).toBe(false);
    expect(state.canJump).toBe(true);
    expect(state.pin.revision).toBe(2);
    expect(state.pin.bodyIdentity).toBe(sensorySavedBodyIdentity(nextBody));
    expect(state.report).toEqual(scanSensoryText(nextBody));
  });

  it("pins occurrence links to the saved revision and saved-body identity", () => {
    const pin = sensoryWritePanelPin(4, body);
    const href = sensoryWriteOccurrenceHref("proj_invented", "rec_invented", pin, { start: 5, end: 8 });
    expect(href).toContain("sensoryStart=5");
    expect(href).toContain("sensoryEnd=8");
    expect(href).toContain("sensoryRevision=4");
    expect(href).toContain(`sensoryBody=${pin.bodyIdentity}`);
    expect(sensoryBookReportHref("proj_invented")).toBe("/projects/proj_invented/write/sensory");
  });

  it("describes unsaved stale results and save-time recompute in Help and labels", () => {
    const labels = readFileSync(path.join(root, "src/ui/labels.ts"), "utf8");
    const help = readFileSync(path.join(root, "src/help/HelpContent.tsx"), "utf8");
    expect(labels).toContain("Save to recompute from the new saved revision");
    expect(labels).toContain("open chapter or scene body has unsaved text");
    expect(labels).not.toContain("Save, then open Sensory analysis again");
    expect(labels).not.toContain("the open editor has unsaved text");
    expect(help).toContain("the Write panel recomputes from the new saved");
    expect(help).toContain("revision and saved-body identity");
    expect(help).toContain("Unsaved notes, or a title-only or fields-only edit, do not stale those saved results");
    expect(help).not.toContain("If you edit the open text, save again, or a coalesced autosave");
  });
});
