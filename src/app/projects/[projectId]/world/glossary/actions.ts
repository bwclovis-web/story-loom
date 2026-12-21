"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  GLOSSARY_ASSOCIATION_KINDS,
  GLOSSARY_EXAMPLE_KINDS,
  isGlossaryVisibility,
  type GlossaryAssociation,
  type GlossaryExample,
  type GlossaryTermV1,
} from "@/domain/glossaryTerm";
import { isWorldScope } from "@/domain/assignments";
import { errorIssue } from "@/domain/issues";
import { isAuthorityStatus } from "@/domain/statuses";
import { getDb } from "@/server/db";
import { MutationRejectedError, NotFoundError, StaleRevisionError } from "@/server/services/errors";
import {
  approveGlossaryTerm,
  createGlossaryTerm,
  restoreGlossaryTerm,
  trashGlossaryTerm,
  updateGlossaryTerm,
} from "@/server/services/glossaryService";

export type GlossaryFormResult = { ok: true } | { ok: false; message: string };

function str(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

function splitList(value: string): string[] {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseExamples(form: FormData): GlossaryExample[] {
  const usage = str(form, "usageExamples");
  const dialogue = str(form, "dialogueExamples");
  const examples: GlossaryExample[] = [];
  for (const text of usage.split("\n").map((item) => item.trim()).filter(Boolean)) {
    examples.push({ kind: "usage", text });
  }
  for (const text of dialogue.split("\n").map((item) => item.trim()).filter(Boolean)) {
    examples.push({ kind: "dialogue", text });
  }
  return examples.filter((item) => (GLOSSARY_EXAMPLE_KINDS as readonly string[]).includes(item.kind));
}

function parseAssociations(form: FormData): GlossaryAssociation[] {
  const raw = str(form, "associations");
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .flatMap((line) => {
      const [kind, recordId, ...labelParts] = line.split("|").map((part) => part.trim());
      if (!kind || !(GLOSSARY_ASSOCIATION_KINDS as readonly string[]).includes(kind)) return [];
      const label = labelParts.join("|").trim();
      return [
        {
          kind: kind as GlossaryAssociation["kind"],
          ...(recordId ? { recordId } : {}),
          ...(label ? { label } : {}),
        },
      ];
    });
}

function failure(error: unknown): GlossaryFormResult {
  if (error instanceof MutationRejectedError) return { ok: false, message: error.issues[0]?.message ?? error.message };
  if (error instanceof StaleRevisionError) return { ok: false, message: error.issues[0]?.message ?? error.message };
  if (error instanceof NotFoundError) return { ok: false, message: error.message };
  return { ok: false, message: errorIssue("INVALID_CHANGE", (error as Error).message).message };
}

function termFromForm(form: FormData): Partial<GlossaryTermV1> {
  const visibility = str(form, "visibility");
  return {
    definition: str(form, "definition"),
    alternatives: splitList(str(form, "alternatives")),
    pronunciation: str(form, "pronunciation"),
    examples: parseExamples(form),
    categories: splitList(str(form, "categories")),
    associations: parseAssociations(form),
    citations: splitList(str(form, "citations")),
    visibility: isGlossaryVisibility(visibility) ? visibility : "author",
  };
}

export async function createGlossaryTermAction(projectId: string, _prev: GlossaryFormResult, form: FormData): Promise<GlossaryFormResult> {
  const status = str(form, "authorityStatus") || "draft";
  if (!isAuthorityStatus(status)) return { ok: false, message: "Choose a canon status." };
  const scopeText = str(form, "worldScope");
  try {
    const created = await createGlossaryTerm(getDb(), projectId, {
      title: str(form, "title"),
      body: str(form, "body"),
      term: termFromForm(form),
      authorityStatus: status,
      worldScope: isWorldScope(scopeText) ? scopeText : null,
    });
    revalidatePath(`/projects/${projectId}/world/glossary`);
    redirect(`/projects/${projectId}/world/glossary/${created.record.id}`);
  } catch (error) {
    if ((error as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw error;
    return failure(error);
  }
}

export async function updateGlossaryTermAction(
  projectId: string,
  recordId: string,
  _prev: GlossaryFormResult,
  form: FormData,
): Promise<GlossaryFormResult> {
  const status = str(form, "authorityStatus");
  try {
    await updateGlossaryTerm(getDb(), projectId, {
      recordId,
      expectedRevision: Number(str(form, "expectedRevision")),
      title: str(form, "title"),
      body: str(form, "body"),
      term: termFromForm(form),
      authorityStatus: isAuthorityStatus(status) ? status : undefined,
    });
    revalidatePath(`/projects/${projectId}/world/glossary`);
    revalidatePath(`/projects/${projectId}/world/glossary/${recordId}`);
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}

export async function approveGlossaryTermAction(projectId: string, recordId: string, expectedRevision: number): Promise<GlossaryFormResult> {
  try {
    await approveGlossaryTerm(getDb(), projectId, { recordId, expectedRevision });
    revalidatePath(`/projects/${projectId}/world/glossary/${recordId}`);
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}

export async function trashGlossaryTermAction(projectId: string, recordId: string): Promise<GlossaryFormResult> {
  try {
    await trashGlossaryTerm(getDb(), projectId, recordId);
    revalidatePath(`/projects/${projectId}/world/glossary`);
    redirect(`/projects/${projectId}/world/glossary`);
  } catch (error) {
    if ((error as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw error;
    return failure(error);
  }
}

export async function restoreGlossaryTermAction(projectId: string, recordId: string): Promise<void> {
  try {
    await restoreGlossaryTerm(getDb(), projectId, recordId);
    revalidatePath(`/projects/${projectId}/world/glossary`);
    redirect(`/projects/${projectId}/world/glossary/${recordId}`);
  } catch (error) {
    if ((error as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw error;
    throw error;
  }
}
