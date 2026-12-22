import { describe, expect, it } from "vitest";
import { runStyleCheck, type StyleCheckKind } from "@/writing/styleCheck";
import {
  parseSensoryRangeQuery,
  resolveSensoryOccurrenceSelection,
  scanSensoryText,
  sensorySavedBodyIdentity,
  SENSORY_CATEGORIES,
} from "@/writing/sensoryAnalysis";

const STYLE_KINDS: readonly StyleCheckKind[] = [
  "echo",
  "filter",
  "filler",
  "vague",
  "qualifier",
  "redundancy",
  "adverb",
  "long_sentence",
  "name_repeat",
  "passive",
  "weak_verb",
];

describe("scanSensoryText", () => {
  it("counts the eight built-in senses on invented Markdown and keeps source offsets", () => {
    const text =
      "I saw the pale lamp. A bell rang. The hall smelled of rain. The tea tasted bitter. She felt the rough stone. The air was cold. Hunger ached. She stumbled, then stood.";
    const report = scanSensoryText(text);
    expect(SENSORY_CATEGORIES).toHaveLength(8);
    expect(report.counts.sight).toBeGreaterThan(0);
    expect(report.counts.sound).toBeGreaterThan(0);
    expect(report.counts.smell).toBeGreaterThan(0);
    expect(report.counts.taste).toBeGreaterThan(0);
    expect(report.counts.touch).toBeGreaterThan(0);
    expect(report.counts.temperature).toBeGreaterThan(0);
    expect(report.counts.internal).toBeGreaterThan(0);
    expect(report.counts.proprioception).toBeGreaterThan(0);
    const saw = report.occurrences.find((row) => row.term.toLowerCase() === "saw");
    expect(saw).toBeDefined();
    expect(text.slice(saw!.start, saw!.end)).toBe("saw");
    expect(saw!.sentence.length).toBeGreaterThan(0);
    expect(report.density.sight).toBe(report.counts.sight / report.words);
  });

  it("treats absent senses as zero counts, not failures", () => {
    const report = scanSensoryText("The ledger stayed closed.");
    for (const category of SENSORY_CATEGORIES) {
      expect(report.counts[category]).toBe(0);
      expect(report.density[category]).toBe(0);
    }
    expect(report.occurrences).toEqual([]);
  });

  it("does not add sensory kinds to the style-check contract", () => {
    const issues = runStyleCheck("She was very quiet.");
    expect(issues.every((issue) => STYLE_KINDS.includes(issue.kind))).toBe(true);
    expect(STYLE_KINDS).not.toContain("sight" as StyleCheckKind);
  });
});

describe("sensory occurrence navigation", () => {
  const body = "Mara saw the lamp.";
  const identity = sensorySavedBodyIdentity(body);

  it("pins a saved revision and saved-body identity", () => {
    expect(
      parseSensoryRangeQuery({
        sensoryStart: "5",
        sensoryEnd: "8",
        sensoryRevision: "2",
        sensoryBody: identity,
      }),
    ).toEqual({
      start: 5,
      end: 8,
      revision: 2,
      bodyIdentity: identity,
    });
    expect(parseSensoryRangeQuery({ sensoryStart: "5", sensoryEnd: "8", sensoryRevision: "2" })).toBeNull();
    expect(
      resolveSensoryOccurrenceSelection(
        { start: 5, end: 8, revision: 2, bodyIdentity: identity },
        { revision: 2, bodyIdentity: identity },
      ),
    ).toEqual({
      stale: false,
      range: { start: 5, end: 8 },
    });
  });

  it("refuses old offsets after a revision-incrementing save", () => {
    const nextIdentity = sensorySavedBodyIdentity("Mara heard the bell.");
    expect(
      resolveSensoryOccurrenceSelection(
        { start: 5, end: 8, revision: 2, bodyIdentity: identity },
        { revision: 3, bodyIdentity: nextIdentity },
      ),
    ).toEqual({
      stale: true,
      range: null,
    });
  });

  it("refuses old offsets after coalesced autosave that keeps the same revision", () => {
    const nextIdentity = sensorySavedBodyIdentity("Mara saw the lamp and heard a bell.");
    expect(nextIdentity).not.toBe(identity);
    expect(
      resolveSensoryOccurrenceSelection(
        { start: 5, end: 8, revision: 2, bodyIdentity: identity },
        { revision: 2, bodyIdentity: nextIdentity },
      ),
    ).toEqual({
      stale: true,
      range: null,
    });
  });
});
