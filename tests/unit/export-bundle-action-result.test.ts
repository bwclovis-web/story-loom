import { describe, expect, it } from "vitest";
import {
  CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE,
  CHARACTER_DEVELOPMENT_UNSUPPORTED_MESSAGE,
  CharacterDevelopmentPreserveError,
} from "@/domain/characterDevelopment";
import {
  CONTEXT_BUNDLE_UNEXPECTED_MESSAGE,
  exportBundleFailure,
} from "@/app/projects/[projectId]/export/bundleActionResult";

describe("context bundle action refusal mapping", () => {
  it("returns the stored-unchanged preserve message for nested-key refusal", () => {
    const result = exportBundleFailure(
      new CharacterDevelopmentPreserveError(CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE),
    );
    expect(result).toEqual({ ok: false, message: CHARACTER_DEVELOPMENT_NESTED_PRESERVE_MESSAGE });
    expect(result.ok === false && result.message).toContain("The stored profile was left unchanged.");
  });

  it("returns the stored-unchanged preserve message for an unsupported stored version", () => {
    const result = exportBundleFailure(
      new CharacterDevelopmentPreserveError(CHARACTER_DEVELOPMENT_UNSUPPORTED_MESSAGE),
    );
    expect(result).toEqual({ ok: false, message: CHARACTER_DEVELOPMENT_UNSUPPORTED_MESSAGE });
  });

  it("hides unexpected server details behind a generic refusal", () => {
    const result = exportBundleFailure(new Error("SQLITE_ERROR: no such table Record at prisma/dev.db"));
    expect(result).toEqual({ ok: false, message: CONTEXT_BUNDLE_UNEXPECTED_MESSAGE });
    expect(result.ok === false && result.message).not.toContain("prisma/dev.db");
    expect(result.ok === false && result.message).not.toContain("SQLITE_ERROR");
  });
});
