import { describe, expect, it } from "vitest";
import {
  manuscriptSavedBodyIdentity,
  parseManuscriptRangeQuery,
  resolveManuscriptOccurrenceSelection,
  scanManuscriptText,
} from "@/writing/manuscriptAnalysis";
import { runStyleCheck } from "@/writing/styleCheck";

describe("scanManuscriptText", () => {
  it("counts dialogue proportion as a measured statistic", () => {
    const text = 'Narration here. "Hello there," she said. More narration.';
    const report = scanManuscriptText(text);
    expect(report.dialogue.dialogueWords).toBeGreaterThan(0);
    expect(report.dialogue.narrationWords).toBeGreaterThan(0);
    expect(report.dialogue.dialogueShare).toBeGreaterThan(0);
    expect(report.dialogue.dialogueShare).toBeLessThan(1);
    expect(report.dialogue.dialogueWords + report.dialogue.narrationWords).toBe(report.words);
    expect(report.dialogue.totalWords).toBe(report.words);
    expect(report.dialogue.dialogueShare).toBeLessThanOrEqual(1);
  });

  it("reports echo, near repetition, phrases, openings, and long sentences separately from style-check kinds", () => {
    const long = Array.from({ length: 45 }, (_, i) => `word${i}`).join(" ");
    const text = `She walked on. She walked again. Walking felt strange. The cat sat. The dog ran. ${long}. "Hi," he said. "Hi," she said.`;
    const report = scanManuscriptText(text, { echoMinLetters: 3, longSentenceWords: 40 });
    expect(report.findings.some((row) => row.kind === "echo")).toBe(true);
    expect(report.findings.some((row) => row.kind === "near_echo")).toBe(true);
    expect(report.findings.some((row) => row.kind === "long_sentence")).toBe(true);
    expect(report.rhythm.veryLongSentences).toBeGreaterThan(0);
    const styleKinds = new Set(runStyleCheck(text).map((row) => row.kind));
    expect(styleKinds.has("echo")).toBe(true);
    expect(report.findings.every((row) => row.sentence.length > 0)).toBe(true);
  });

  it("reports repeated three-word phrases without rewriting text", () => {
    const phrase = "the pale lamp";
    const text = `${phrase} glowed. Later ${phrase} flickered.`;
    const report = scanManuscriptText(text);
    expect(report.findings.some((row) => row.kind === "repeated_phrase")).toBe(true);
  });

  it("reports repeated sentence openings without rewriting text", () => {
    const text = "The cat sat quietly. The cat slept afterward.";
    const report = scanManuscriptText(text);
    expect(report.findings.some((row) => row.kind === "repeated_opening")).toBe(true);
  });
});

describe("manuscript occurrence navigation", () => {
  const body = "Mara walked through the hall.";
  const identity = manuscriptSavedBodyIdentity(body);

  it("parses pinned offsets", () => {
    expect(
      parseManuscriptRangeQuery({
        mraStart: "0",
        mraEnd: "4",
        mraRevision: "2",
        mraBody: identity,
      }),
    ).toEqual({ start: 0, end: 4, revision: 2, bodyIdentity: identity });
  });

  it("marks stale when revision or body identity changes", () => {
    const pinned = { start: 0, end: 4, revision: 1, bodyIdentity: identity };
    expect(resolveManuscriptOccurrenceSelection(pinned, { revision: 2, bodyIdentity: identity })).toEqual({
      stale: true,
      range: null,
    });
    expect(
      resolveManuscriptOccurrenceSelection(pinned, {
        revision: 1,
        bodyIdentity: manuscriptSavedBodyIdentity("Different saved text."),
      }),
    ).toEqual({ stale: true, range: null });
    expect(resolveManuscriptOccurrenceSelection(pinned, { revision: 1, bodyIdentity: identity })).toEqual({
      stale: false,
      range: { start: 0, end: 4 },
    });
  });
});