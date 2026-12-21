"use client";

import { useActionState, useState } from "react";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Atoms/Button";
import { RadioGroup } from "@/components/ui/RadioGroup";
import { AUTHORITY_STATUSES } from "@/domain/statuses";
import { WORLD_SCOPES } from "@/domain/assignments";
import { GLOSSARY } from "@/ui/labels";
import {
  approveGlossaryTermAction,
  createGlossaryTermAction,
  trashGlossaryTermAction,
  updateGlossaryTermAction,
  type GlossaryFormResult,
} from "@/app/projects/[projectId]/world/glossary/actions";

export interface GlossaryFormValues {
  title: string;
  body: string;
  definition: string;
  alternatives: string;
  pronunciation: string;
  usageExamples: string;
  dialogueExamples: string;
  categories: string;
  associations: string;
  citations: string;
  visibility: "author" | "restricted" | "public";
  authorityStatus: string;
  worldScope: string;
  expectedRevision?: number;
}

export function GlossaryTermForm({
  projectId,
  recordId,
  values,
  home,
  citations,
}: {
  projectId: string;
  recordId?: string;
  values: GlossaryFormValues;
  home: boolean;
  citations?: Array<{ recordId: string; title: string | null; unresolved: boolean }>;
}) {
  const action = recordId
    ? updateGlossaryTermAction.bind(null, projectId, recordId)
    : createGlossaryTermAction.bind(null, projectId);
  const [state, formAction, pending] = useActionState<GlossaryFormResult, FormData>(action, { ok: true });
  const [visibility, setVisibility] = useState(values.visibility);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionPending, setActionPending] = useState(false);

  return (
    <form action={formAction} className="stack">
      {!state.ok ? <Banner tone="error">{state.message}</Banner> : null}
      {actionError ? <Banner tone="error">{actionError}</Banner> : null}
      {!home ? <Banner>{GLOSSARY.homeOnly}</Banner> : null}
      {recordId ? <input type="hidden" name="expectedRevision" value={values.expectedRevision ?? 1} /> : null}
      <label>
        {GLOSSARY.canonical}
        <input type="text" name="title" defaultValue={values.title} required disabled={!home} />
      </label>
      <label>
        {GLOSSARY.definition}
        <textarea name="definition" defaultValue={values.definition} rows={4} disabled={!home} />
      </label>
      <label>
        {GLOSSARY.alternatives}
        <textarea name="alternatives" defaultValue={values.alternatives} rows={2} disabled={!home} />
      </label>
      <label>
        {GLOSSARY.pronunciation}
        <input type="text" name="pronunciation" defaultValue={values.pronunciation} disabled={!home} />
      </label>
      <label>
        {GLOSSARY.usage}
        <textarea name="usageExamples" defaultValue={values.usageExamples} rows={3} disabled={!home} />
      </label>
      <label>
        {GLOSSARY.dialogue}
        <textarea name="dialogueExamples" defaultValue={values.dialogueExamples} rows={3} disabled={!home} />
      </label>
      <label>
        {GLOSSARY.categories}
        <input type="text" name="categories" defaultValue={values.categories} disabled={!home} />
      </label>
      <label>
        {GLOSSARY.associations}
        <textarea
          name="associations"
          defaultValue={values.associations}
          rows={3}
          disabled={!home}
          placeholder="professional|rec_…|optional label"
        />
      </label>
      <label>
        {GLOSSARY.citations}
        <textarea name="citations" defaultValue={values.citations} rows={2} disabled={!home} />
      </label>
      <p className="muted">{GLOSSARY.citationHint}</p>
      {citations?.length ? (
        <ul>
          {citations.map((citation) => (
            <li key={citation.recordId}>
              {citation.unresolved ? `${citation.recordId} — ${GLOSSARY.unresolved}` : `${citation.title} (${citation.recordId})`}
            </li>
          ))}
        </ul>
      ) : null}
      <RadioGroup
        name="visibility"
        legend={GLOSSARY.visibility}
        value={visibility}
        onValueChange={(value) => {
          if (value === "author" || value === "restricted" || value === "public") setVisibility(value);
        }}
        options={[
          { value: "author", label: GLOSSARY.visibilityAuthor, disabled: !home },
          { value: "restricted", label: GLOSSARY.visibilityRestricted, disabled: !home },
          { value: "public", label: GLOSSARY.visibilityPublic, disabled: !home },
        ]}
      />
      <label>
        {GLOSSARY.filterStatus}
        <select name="authorityStatus" defaultValue={values.authorityStatus} disabled={!home}>
          {AUTHORITY_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </label>
      {!recordId ? (
        <label>
          {GLOSSARY.filterScope}
          <select name="worldScope" defaultValue={values.worldScope} disabled={!home}>
            <option value="">Unassigned</option>
            {WORLD_SCOPES.map((scope) => (
              <option key={scope} value={scope}>
                {scope === "book" ? GLOSSARY.scopeBook : GLOSSARY.scopeSeries}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <label>
        {GLOSSARY.notes}
        <textarea name="body" defaultValue={values.body} rows={4} disabled={!home} />
      </label>
      {home ? (
        <div className="row">
          <Button type="submit" disabled={pending || actionPending}>
            {recordId ? GLOSSARY.save : GLOSSARY.newTerm}
          </Button>
        </div>
      ) : null}
      {home && recordId ? (
        <div className="row">
          <Button
            type="button"
            disabled={pending || actionPending}
            onClick={() => {
              setActionError(null);
              setActionPending(true);
              void approveGlossaryTermAction(projectId, recordId, values.expectedRevision ?? 1)
                .then((result) => {
                  if (!result.ok) setActionError(result.message);
                })
                .finally(() => {
                  setActionPending(false);
                });
            }}
          >
            {GLOSSARY.approve}
          </Button>
          <Button
            type="button"
            disabled={pending || actionPending}
            onClick={() => {
              setActionError(null);
              setActionPending(true);
              void trashGlossaryTermAction(projectId, recordId)
                .then((result) => {
                  if (result && !result.ok) setActionError(result.message);
                })
                .catch((error: unknown) => {
                  const digest = (error as { digest?: string }).digest;
                  if (digest?.startsWith("NEXT_REDIRECT")) throw error;
                  setActionError(error instanceof Error ? error.message : "The glossary term could not be moved to the Trash.");
                })
                .finally(() => {
                  setActionPending(false);
                });
            }}
          >
            {GLOSSARY.trash}
          </Button>
        </div>
      ) : null}
    </form>
  );
}
