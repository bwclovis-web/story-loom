import { describe, expect, it } from "vitest";
import { characterFieldLabel } from "@/components/world/CharacterDevelopment/characterFieldLabel";

describe("character field labels", () => {
  it("uses the written name for a stored path", () => {
    expect(characterFieldLabel("voice.linesTheyAvoid")).toBe("Lines they avoid");
    expect(characterFieldLabel("foundation.pronouns")).toBe("Pronouns");
    expect(characterFieldLabel("psychology.coreDesire")).toBe("Core desire");
    expect(characterFieldLabel("voice.linesTheyAvoid")).not.toContain("voice.");
  });
});
