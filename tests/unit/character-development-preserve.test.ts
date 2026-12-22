import { describe, expect, it } from "vitest";
import {
  CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE,
  CHARACTER_DEVELOPMENT_UNSUPPORTED_MESSAGE,
  CHARACTER_DEVELOPMENT_VERSION,
  CharacterDevelopmentPreserveError,
  characterDevelopmentStoredWriteProblems,
  emptyCharacterDevelopment,
  readCharacterDevelopment,
  withCharacterDevelopment,
  type CharacterDevelopment,
  type KnowledgeItem,
} from "@/domain/characterDevelopment";
import { redactCharacterFieldsForExport, writingContextPolicy } from "@/domain/characterWritingContext";

function knowledge(partial: Partial<KnowledgeItem> & Pick<KnowledgeItem, "id" | "statement">): KnowledgeItem {
  return {
    kind: "knowledge",
    approval: "approved",
    planned: false,
    bookProjectId: "book-1",
    fromStoryEventId: null,
    untilStoryEventId: null,
    sceneRecordId: null,
    holder: "character",
    aiVisibility: "include",
    establishedFactId: null,
    provenance: { origin: "author", note: "" },
    ...partial,
  };
}

function storedOverlay(profile: CharacterDevelopment, extras: Record<string, unknown> = {}) {
  const stored = withCharacterDevelopment({}, profile);
  const blob = stored.characterDevelopment as Record<string, unknown>;
  const knowledgeRows = Array.isArray(blob.knowledge) ? blob.knowledge : [];
  blob.knowledge = knowledgeRows.map((item) => {
    const row = item as Record<string, unknown>;
    const extra = extras[String(row.id)];
    return extra && typeof extra === "object" ? { ...row, ...(extra as Record<string, unknown>) } : row;
  });
  return stored;
}

describe("character development nested-key preserve-or-refuse", () => {
  it("keeps CHARACTER_DEVELOPMENT_VERSION at 1 and copies unknown nested knowledge keys", () => {
    expect(CHARACTER_DEVELOPMENT_VERSION).toBe(1);
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [knowledge({ id: "know_keep_01", statement: "Knows the quay office" })];
    const previous = storedOverlay(profile, {
      know_keep_01: { persistMode: "later_books", futureHint: { keep: true } },
    });
    profile.psychology.coreDesire = "to keep the record";
    const stored = withCharacterDevelopment(previous, profile);
    const blob = stored.characterDevelopment as Record<string, unknown>;
    const item = (blob.knowledge as Record<string, unknown>[])[0];
    expect(blob.version).toBe(1);
    expect(item?.persistMode).toBe("later_books");
    expect(item?.futureHint).toEqual({ keep: true });
    expect(item?.statement).toBe("Knows the quay office");
    expect(readCharacterDevelopment(stored).profile.knowledge[0]?.persistMode).toBe("later_books");
  });

  it("lets an author-deleted knowledge item take its nested keys with it", () => {
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [
      knowledge({ id: "know_keep_01", statement: "Knows the quay office" }),
      knowledge({ id: "know_drop_01", statement: "Knows the sealed drawer" }),
    ];
    const previous = storedOverlay(profile, {
      know_keep_01: { persistMode: "this_book" },
      know_drop_01: { persistMode: "later_books" },
    });
    profile.knowledge = [knowledge({ id: "know_keep_01", statement: "Knows the quay office" })];
    const stored = withCharacterDevelopment(previous, profile);
    const rows = ((stored.characterDevelopment as Record<string, unknown>).knowledge ?? []) as Record<string, unknown>[];
    expect(rows).toHaveLength(1);
    expect(rows[0]?.id).toBe("know_keep_01");
    expect(rows[0]?.persistMode).toBe("this_book");
  });

  it("refuses a rewrite when a nested-key knowledge item cannot be matched by id", () => {
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [knowledge({ id: "know_keep_01", statement: "Knows the quay office" })];
    const previous = {
      characterDevelopment: {
        version: 1,
        knowledge: [
          {
            id: "short",
            kind: "knowledge",
            statement: "Knows the quay office",
            persistMode: "later_books",
          },
        ],
      },
    };
    expect(() => withCharacterDevelopment(previous, profile)).toThrow(CharacterDevelopmentPreserveError);
    expect(() => withCharacterDevelopment(previous, profile)).toThrow(CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE);
  });

  it("refuses to rewrite an unsupported stored development version", () => {
    const profile = emptyCharacterDevelopment();
    expect(() =>
      withCharacterDevelopment({ characterDevelopment: { version: 9, knowledge: [] } }, profile),
    ).toThrow(CHARACTER_DEVELOPMENT_UNSUPPORTED_MESSAGE);
  });

  it("preserves nested keys on kept export items and refuses an unsupported stored version", () => {
    const profile = emptyCharacterDevelopment();
    profile.knowledge = [
      knowledge({ id: "know_open_01", statement: "Knows the harbour", fromStoryEventId: "ev-1" }),
      knowledge({
        id: "know_hide_01",
        statement: "Spoiler reveal",
        aiVisibility: "spoiler",
        fromStoryEventId: "ev-1",
      }),
    ];
    const previous = storedOverlay(profile, {
      know_open_01: { persistMode: "later_books" },
      know_hide_01: { persistMode: "named_books", persistBookProjectIds: ["book-2"] },
    });
    const redacted = redactCharacterFieldsForExport(previous, writingContextPolicy("drafting"), {
      point: { bookProjectId: "book-1", storyEventId: "ev-1", sequence: null },
      edges: [],
    });
    const rows = ((redacted.characterDevelopment as Record<string, unknown>).knowledge ?? []) as Record<
      string,
      unknown
    >[];
    expect(rows.map((row) => row.id)).toEqual(["know_open_01"]);
    expect(rows[0]?.persistMode).toBe("later_books");
    expect(rows[0]?.statement).toBe("Knows the harbour");

    expect(() =>
      redactCharacterFieldsForExport(
        { characterDevelopment: { version: 9, knowledge: [] } },
        writingContextPolicy("drafting"),
      ),
    ).toThrow(CHARACTER_DEVELOPMENT_UNSUPPORTED_MESSAGE);
  });

  it("refuses export rewrite when nested-key preservation cannot be established", () => {
    expect(() =>
      redactCharacterFieldsForExport(
        {
          characterDevelopment: {
            version: 1,
            knowledge: [
              {
                id: "short",
                kind: "knowledge",
                statement: "Knows the quay office",
                persistMode: "later_books",
              },
            ],
          },
        },
        writingContextPolicy("drafting"),
      ),
    ).toThrow(CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE);
  });

  it("refuses a stored overlay rewrite that would drop nested keys, without merging", () => {
    const stored = {
      characterDevelopment: {
        version: 1,
        knowledge: [
          {
            id: "know_keep_01",
            kind: "knowledge",
            statement: "Knows the quay office",
            persistMode: "later_books",
          },
        ],
      },
    };
    const stripped = {
      version: 1,
      knowledge: [{ id: "know_keep_01", kind: "knowledge", statement: "Knows the quay office" }],
    };
    expect(characterDevelopmentStoredWriteProblems(stored, { overlay: stripped })).toEqual([
      {
        path: "knowledge.know_keep_01.persistMode",
        message: CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE,
      },
    ]);
    expect(
      characterDevelopmentStoredWriteProblems(stored, {
        overlay: stored.characterDevelopment,
      }),
    ).toEqual([]);
    expect(
      characterDevelopmentStoredWriteProblems(stored, {
        overlay: {
          version: 1,
          knowledge: [
            {
              id: "know_keep_01",
              kind: "knowledge",
              statement: "Knows the quay office",
              persistMode: "named_books",
              persistBookProjectIds: ["book-2"],
            },
          ],
        },
      }),
    ).toEqual([]);
    expect(
      characterDevelopmentStoredWriteProblems(
        { characterDevelopment: { version: 9, knowledge: [] } },
        { overlay: { version: 1, knowledge: [] } },
      ),
    ).toEqual([{ path: "version", message: CHARACTER_DEVELOPMENT_UNSUPPORTED_MESSAGE }]);
  });
});
