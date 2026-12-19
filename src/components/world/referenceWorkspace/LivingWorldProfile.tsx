"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { TextField } from "@/components/ui/TextField";
import {
  worldFieldMetaOf,
  type WorldProfile,
  type WorldProfileFieldValue,
} from "@/domain/worldProfile";
import { SERIES, WORLD_PROFILE } from "@/ui/labels";
import {
  getBuiltinWorldProfileDefinition,
  validateProfileValuesAgainstDefinition,
  type WorldProfileDefinition,
  type WorldProfileFieldDef,
} from "@/world/worldProfileRegistry";
import { displayProfileValue, profileFieldValue, visibleProfileFields } from "./profileFields";
import { HorizontalSectionNav, SectionNavigator } from "./SectionNavigator";
import "./referenceWorkspace.css";

function cloneProfile(profile: WorldProfile): WorldProfile {
  return JSON.parse(JSON.stringify(profile)) as WorldProfile;
}

function fieldEditorValue(value: WorldProfileFieldValue): string {
  return displayProfileValue(value);
}

export function LivingWorldProfile({
  profile,
  definition,
  flatFields = {},
  mode: initialMode = "read",
  editable = true,
  isProtected = false,
  siblingHomeBook = null,
  narrow = false,
  sectionNav = "vertical",
  artworkSrc,
  artworkAlt,
  onSave,
}: {
  profile: WorldProfile;
  definition: WorldProfileDefinition | null;
  flatFields?: Readonly<Record<string, unknown>>;
  mode?: "read" | "edit";
  editable?: boolean;
  isProtected?: boolean;
  siblingHomeBook?: string | null;
  narrow?: boolean;
  sectionNav?: "vertical" | "horizontal";
  artworkSrc?: string | null;
  artworkAlt?: string;
  onSave?: (next: WorldProfile) => void;
}) {
  const resolvedDefinition =
    definition ?? (profile.definitionId ? getBuiltinWorldProfileDefinition(profile.definitionId) : null);
  const [saved, setSaved] = useState(() => cloneProfile(profile));
  const [draft, setDraft] = useState(() => cloneProfile(profile));
  const [mode, setMode] = useState<"read" | "edit">(initialMode);
  const [showEmpty, setShowEmpty] = useState(false);
  const [unlockProtected, setUnlockProtected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canEdit = editable && !siblingHomeBook;
  const current = mode === "edit" ? draft : saved;
  const fields = visibleProfileFields(resolvedDefinition, current, flatFields, showEmpty || mode === "edit");
  const kindFields = fields.filter((field) => field.storage === "flat");
  const profileFields = fields.filter((field) => field.storage !== "flat");
  const headings = useMemo(() => {
    const items: { id: string; level: number; text: string }[] = [
      { id: "rw-profile-summary", level: 2, text: WORLD_PROFILE.summary },
    ];
    if (kindFields.length) items.push({ id: "rw-profile-kind", level: 2, text: WORLD_PROFILE.definition });
    if (profileFields.length) items.push({ id: "rw-profile-fields", level: 2, text: WORLD_PROFILE.values });
    return items;
  }, [kindFields.length, profileFields.length]);

  const setField = (field: WorldProfileFieldDef, raw: string) => {
    setDraft((previous) => {
      if (field.storage === "flat") return previous;
      return { ...previous, values: { ...previous.values, [field.key]: raw } };
    });
  };

  const startEdit = () => {
    setDraft(cloneProfile(saved));
    setError(null);
    setUnlockProtected(false);
    setMode("edit");
  };

  const cancelEdit = () => {
    setDraft(cloneProfile(saved));
    setError(null);
    setUnlockProtected(false);
    setMode("read");
  };

  const save = () => {
    if (!resolvedDefinition) {
      setError(WORLD_PROFILE.emptyDetails);
      return;
    }
    const problems = validateProfileValuesAgainstDefinition(resolvedDefinition, draft, flatFields);
    if (problems.length) {
      setError(problems[0]?.message ?? WORLD_PROFILE.emptyDetails);
      return;
    }
    if (isProtected && !unlockProtected) {
      setError(WORLD_PROFILE.unlockProtected);
      return;
    }
    const next = cloneProfile(draft);
    setSaved(next);
    setMode("read");
    setUnlockProtected(false);
    setError(null);
    onSave?.(next);
  };

  const horizontal = sectionNav === "horizontal";

  return (
    <div className={`rw-root${narrow ? " rw-narrow" : ""}${horizontal ? " rw-profile-split" : ""}`}>
      {horizontal ? (
        <HorizontalSectionNav headings={headings} title={WORLD_PROFILE.sectionsNav} collapsed={narrow} />
      ) : null}
      <div className={`rw-document-layout${narrow || horizontal ? " rw-narrow" : ""}`}>
        {horizontal ? null : (
          <SectionNavigator headings={headings} title={WORLD_PROFILE.sectionsNav} narrow={narrow} />
        )}
        <section className="rw-profile" aria-labelledby="rw-profile-heading">
          <div className="rw-profile-identity">
            {artworkSrc ? (
              <img className="rw-profile-art" src={artworkSrc} alt={artworkAlt || WORLD_PROFILE.heading} width={96} height={96} />
            ) : null}
            <div>
              <h2 id="rw-profile-heading" className="rw-record-title">
                {WORLD_PROFILE.heading}
              </h2>
              <p className="rw-muted">{WORLD_PROFILE.lead}</p>
            </div>
          </div>
          {siblingHomeBook ? <Banner>{SERIES.readOnly(siblingHomeBook)}</Banner> : null}
          {error ? <Banner tone="error">{error}</Banner> : null}

          {mode === "read" ? (
            <>
              <div className="rw-profile-actions">
                {canEdit ? (
                  <Button type="button" onClick={startEdit}>
                    {WORLD_PROFILE.editProfile}
                  </Button>
                ) : null}
                <Button type="button" variant="secondary" onClick={() => setShowEmpty((open) => !open)}>
                  {showEmpty ? WORLD_PROFILE.hideEmptyFields : WORLD_PROFILE.showEmptyFields}
                </Button>
              </div>
              <section className="rw-profile-group" aria-labelledby="rw-profile-summary">
                <h3 id="rw-profile-summary" tabIndex={-1}>
                  {WORLD_PROFILE.summary}
                </h3>
                <dl className="rw-profile-facts">
                  <div className="rw-profile-fact">
                    <dt>{WORLD_PROFILE.summary}</dt>
                    <dd>{saved.summary || WORLD_PROFILE.notSet}</dd>
                    <dd className="rw-profile-meta">
                      {WORLD_PROFILE.approval}: {worldFieldMetaOf(saved, "summary").approval} · {WORLD_PROFILE.provenance}:{" "}
                      {worldFieldMetaOf(saved, "summary").provenance.origin}
                    </dd>
                  </div>
                </dl>
              </section>
              {kindFields.length ? (
                <ProfileFactGroup
                  id="rw-profile-kind"
                  title={WORLD_PROFILE.definition}
                  note={WORLD_PROFILE.flatFieldsNote}
                  fields={kindFields}
                  profile={saved}
                  flatFields={flatFields}
                />
              ) : null}
              {profileFields.length ? (
                <ProfileFactGroup
                  id="rw-profile-fields"
                  title={WORLD_PROFILE.values}
                  fields={profileFields}
                  profile={saved}
                  flatFields={flatFields}
                />
              ) : fields.length ? null : (
                <p className="rw-muted">{WORLD_PROFILE.emptyDetails}</p>
              )}
              <p className="rw-muted">{WORLD_PROFILE.profileSeparateNote}</p>
            </>
          ) : (
            <form
              className="rw-profile-edit"
              onSubmit={(event) => {
                event.preventDefault();
                save();
              }}
            >
              <p className="rw-muted">{WORLD_PROFILE.saveDoesNotChangeDocument}</p>
              <TextField
                label={WORLD_PROFILE.summary}
                value={draft.summary}
                onChange={(event) => setDraft((previous) => ({ ...previous, summary: event.target.value }))}
              />
              {resolvedDefinition?.fields.map((field) => (
                <TextField
                  key={field.key}
                  label={field.label}
                  hint={field.storage === "flat" ? WORLD_PROFILE.flatFieldsNote : field.description}
                  multiline={field.type === "long_text" || field.multiline === true}
                  value={
                    field.storage === "flat"
                      ? String(flatFields[field.key] ?? "")
                      : fieldEditorValue(draft.values[field.key] ?? null)
                  }
                  disabled={field.storage === "flat"}
                  onChange={(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
                    setField(field, event.target.value)
                  }
                />
              ))}
              {isProtected ? (
                <Checkbox
                  label={WORLD_PROFILE.unlockProtected}
                  checked={unlockProtected}
                  onChange={(event) => setUnlockProtected(event.target.checked)}
                />
              ) : null}
              <div className="rw-card-actions">
                <Button type="submit" disabled={isProtected && !unlockProtected}>
                  {WORLD_PROFILE.save}
                </Button>
                <Button type="button" variant="secondary" onClick={cancelEdit}>
                  {WORLD_PROFILE.cancel}
                </Button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

function ProfileFactGroup({
  id,
  title,
  note,
  fields,
  profile,
  flatFields,
}: {
  id: string;
  title: string;
  note?: string;
  fields: readonly WorldProfileFieldDef[];
  profile: WorldProfile;
  flatFields: Readonly<Record<string, unknown>>;
}) {
  return (
    <section className="rw-profile-group" aria-labelledby={id}>
      <h3 id={id} tabIndex={-1}>
        {title}
      </h3>
      {note ? <p className="rw-muted">{note}</p> : null}
      <dl className="rw-profile-facts">
        {fields.map((field) => {
          const value = profileFieldValue(field, profile, flatFields);
          const meta = worldFieldMetaOf(profile, field.storage === "flat" ? field.key : `values.${field.key}`);
          return (
            <div key={field.key} className="rw-profile-fact">
              <dt>{field.label}</dt>
              <dd>{displayProfileValue(value) || WORLD_PROFILE.notSet}</dd>
              <dd className="rw-profile-meta">
                {WORLD_PROFILE.approval}: {meta.approval} · {WORLD_PROFILE.provenance}: {meta.provenance.origin}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
