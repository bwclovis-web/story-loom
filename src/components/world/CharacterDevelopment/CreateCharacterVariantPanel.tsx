"use client";

import { useMemo, useState } from "react";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { RadioGroup } from "@/components/ui/RadioGroup";
import { Select } from "@/components/ui/Select";
import {
  VARIANT_RELATIONSHIP_KINDS,
  type CharacterDevelopment,
  type VariantRelationshipKind,
} from "@/domain/characterDevelopment";
import {
  ELIGIBLE_FIELD_PATHS,
  localFieldDisplay,
  type FieldInheritanceEntry,
} from "@/domain/characterInheritance";
import { characterFieldGroupLabel, characterFieldLabel } from "./characterFieldLabel";
import { createCharacterVariantAction } from "@/app/projects/[projectId]/records/[recordId]/characterDevelopmentActions";

const COPY = {
  open: "Create character variant",
  lead: "Create a new independent character identity. Shared past is not inferred from names, aliases, or series membership.",
  name: "Variant name",
  foundation: "Foundation (optional)",
  none: "No foundation",
  kind: "Identity relationship",
  label: "Relationship label",
  inherit: "Inherit selected fields",
  inheritHint: "Default inheritance is none. Tick only the fields this variant should inherit.",
  review: "Review inherited fields",
  confirm: "Create variant",
  cancel: "Cancel",
  created: "Variant created.",
  kinds: {
    alternate_timeline: "Alternate timeline",
    parallel_world: "Parallel world",
    clone: "Clone",
    reincarnation: "Reincarnation",
    other: "Other",
  },
};

export function CreateCharacterVariantPanel({
  projectId,
  characters,
  foundationProfiles,
  defaultFoundationId = "",
  readOnly,
}: {
  projectId: string;
  characters: Array<{ id: string; label: string }>;
  foundationProfiles: Record<string, CharacterDevelopment>;
  defaultFoundationId?: string;
  readOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [foundationId, setFoundationId] = useState(defaultFoundationId);
  const [kind, setKind] = useState<VariantRelationshipKind>("parallel_world");
  const [label, setLabel] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [reviewing, setReviewing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const foundation = foundationId ? foundationProfiles[foundationId] ?? null : null;
  const foundationTitle = characters.find((character) => character.id === foundationId)?.label ?? foundationId;
  const reviewRows = useMemo(() => {
    if (!foundation) return [];
    return selected.map((path) => ({
      path,
      value: localFieldDisplay(foundation, path),
      origin: foundationTitle,
      originId: foundationId,
    }));
  }, [foundation, foundationId, foundationTitle, selected]);

  if (readOnly) return null;

  if (!open) {
    return (
      <Button type="button" variant="secondary" onClick={() => setOpen(true)}>
        {COPY.open}
      </Button>
    );
  }

  return (
    <section className="stack" aria-labelledby="create-character-variant">
      <h3 id="create-character-variant">{COPY.open}</h3>
      <p className="small muted">{COPY.lead}</p>
      {message ? <Banner>{message}</Banner> : null}
      <label>
        {COPY.name}
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <Select label={COPY.foundation} size="sm" value={foundationId} onChange={(event) => setFoundationId(event.target.value)}>
        <option value="">{COPY.none}</option>
        {characters.map((character) => (
          <option key={character.id} value={character.id}>
            {character.label}
          </option>
        ))}
      </Select>
      <RadioGroup
        legend={COPY.kind}
        name="variant-relationship-kind"
        value={kind}
        onValueChange={(value) => setKind(value as VariantRelationshipKind)}
        options={VARIANT_RELATIONSHIP_KINDS.map((item) => ({ value: item, label: COPY.kinds[item] }))}
      />
      <label>
        {COPY.label}
        <input value={label} onChange={(event) => setLabel(event.target.value)} />
      </label>
      {foundation ? (
        <fieldset className="stack">
          <legend>{COPY.inherit}</legend>
          <p className="small muted">{COPY.inheritHint}</p>
          {(["identity", "psychology", "voice", "behavior"] as const).map((group) => (
            <details key={group} className="stack">
              <summary>{characterFieldGroupLabel(group)}</summary>
              {ELIGIBLE_FIELD_PATHS.filter((field) => field.group === group).map((field) => (
                <Checkbox
                  key={field.path}
                  className="small"
                  checked={selected.includes(field.path)}
                  onChange={(event) =>
                    setSelected((current) =>
                      event.target.checked ? [...current, field.path] : current.filter((item) => item !== field.path),
                    )
                  }
                  label={characterFieldLabel(field.path)}
                />
              ))}
            </details>
          ))}
        </fieldset>
      ) : null}
      {reviewing ? (
        <div className="stack">
          <strong>{COPY.review}</strong>
          {reviewRows.length ? (
            <ul className="small">
              {reviewRows.map((row) => (
                <li key={row.path}>
                  {characterFieldLabel(row.path)}: {row.value || "(empty on foundation)"} · from {row.origin} ({row.originId})
                </li>
              ))}
            </ul>
          ) : (
            <p className="small muted">No fields selected. The variant will inherit nothing.</p>
          )}
        </div>
      ) : null}
      <div className="row" style={{ gap: "0.5rem", flexWrap: "wrap" }}>
        <Button type="button" variant="secondary" onClick={() => setReviewing(true)}>
          {COPY.review}
        </Button>
        <Button
          type="button"
          disabled={pending || !reviewing || !name.trim()}
          onClick={async () => {
            setPending(true);
            setMessage(null);
            const fieldInheritance: Record<string, FieldInheritanceEntry> = {};
            for (const path of selected) fieldInheritance[path] = { state: "inherited" };
            const result = await createCharacterVariantAction(projectId, {
              title: name,
              foundationRecordId: foundationId || null,
              relationshipKind: kind,
              relationshipLabel: label,
              fieldInheritance,
            });
            setPending(false);
            if (!result.ok) {
              setMessage(result.issues?.[0]?.message ?? result.message ?? "The variant could not be created.");
              return;
            }
            setMessage(COPY.created);
            if ("recordId" in result && result.recordId) {
              window.location.href = `/projects/${encodeURIComponent(projectId)}/records/${encodeURIComponent(result.recordId)}#character-development`;
            }
          }}
        >
          {COPY.confirm}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            setOpen(false);
            setReviewing(false);
            setFoundationId(defaultFoundationId);
            setSelected([]);
            setName("");
            setLabel("");
          }}
        >
          {COPY.cancel}
        </Button>
      </div>
    </section>
  );
}
