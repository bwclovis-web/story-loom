import { CharacterDevelopmentPreserveError } from "@/domain/characterDevelopment";

export type ExportBundleResult =
  | { ok: true; bundle: string }
  | { ok: false; message: string };

/** Generic client text for unexpected export failures. Does not include server details. */
export const CONTEXT_BUNDLE_UNEXPECTED_MESSAGE = "The context bundle could not be generated.";

/**
 * Maps a context-bundle action failure to a structured refusal.
 * Expected preserve errors keep their stored-unchanged message.
 * Unexpected errors stay generic so production clients never depend on thrown server text.
 */
export function exportBundleFailure(error: unknown): ExportBundleResult {
  if (error instanceof CharacterDevelopmentPreserveError) {
    return { ok: false, message: error.message };
  }
  return { ok: false, message: CONTEXT_BUNDLE_UNEXPECTED_MESSAGE };
}
