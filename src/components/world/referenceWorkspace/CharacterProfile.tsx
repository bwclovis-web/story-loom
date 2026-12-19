"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Atoms/Button";
import { Checkbox } from "@/components/ui/Atoms/Checkbox";
import { TextField } from "@/components/ui/TextField";
import {
  BEHAVIOR_TEXT_KEYS,
  CAPABILITIES_TEXT_KEYS,
  FOUNDATION_TEXT_KEYS,
  PSYCHOLOGY_TEXT_KEYS,
  VOICE_TEXT_KEYS,
  fieldMetaOf,
  validateCharacterDevelopment,
  type CharacterDevelopment,
} from "@/domain/characterDevelopment";
import { CHARACTER_DEVELOPMENT, SERIES } from "@/ui/labels";
import { HorizontalSectionNav, SectionNavigator } from "./SectionNavigator";
import "./referenceWorkspace.css";

function cloneProfile(profile: CharacterDevelopment): CharacterDevelopment {
  return JSON.parse(JSON.stringify(profile)) as CharacterDevelopment;
}

type CharacterField = {
  path: string;
  label: string;
  value: string;
  section: "identity" | "psychology" | "voice" | "behavior" | "capabilities";
};

function characterFields(profile: CharacterDevelopment): CharacterField[] {
  return [
    {
      path: "importance",
      label: CHARACTER_DEVELOPMENT.importance,
      value: profile.importance ? CHARACTER_DEVELOPMENT.importanceLevels[profile.importance] : "",
      section: "identity",
    },
    {
      path: "narrativeRole",
      label: CHARACTER_DEVELOPMENT.narrativeRole,
      value: profile.narrativeRole ?? "",
      section: "identity",
    },
    ...FOUNDATION_TEXT_KEYS.map((key) => ({
      path: `foundation.${key}`,
      label: CHARACTER_DEVELOPMENT.foundationFields[key],
      value: profile.foundation[key],
      section: "identity" as const,
    })),
    ...PSYCHOLOGY_TEXT_KEYS.map((key) => ({
      path: `psychology.${key}`,
      label: CHARACTER_DEVELOPMENT.fields[key],
      value: profile.psychology[key],
      section: "psychology" as const,
    })),
    ...VOICE_TEXT_KEYS.map((key) => ({
      path: `voice.${key}`,
      label: CHARACTER_DEVELOPMENT.voiceFields[key],
      value: profile.voice[key],
      section: "voice" as const,
    })),
    ...BEHAVIOR_TEXT_KEYS.map((key) => ({
      path: `behavior.${key}`,
      label: CHARACTER_DEVELOPMENT.behaviorFields[key],
      value: profile.behavior[key],
      section: "behavior" as const,
    })),
    ...CAPABILITIES_TEXT_KEYS.map((key) => ({
      path: `capabilities.${key}`,
      label: CHARACTER_DEVELOPMENT.capabilitiesFields[key],
      value: profile.capabilities[key],
      section: "capabilities" as const,
    })),
  ];
}

const SECTION_LABELS = {
  identity: CHARACTER_DEVELOPMENT.identityTab,
  psychology: CHARACTER_DEVELOPMENT.psychology,
  voice: CHARACTER_DEVELOPMENT.voiceTab,
  behavior: CHARACTER_DEVELOPMENT.behaviorTab,
  capabilities: CHARACTER_DEVELOPMENT.capabilitiesTab,
} as const;

export function CharacterProfile({
  profile,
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
  profile: CharacterDevelopment;
  mode?: "read" | "edit";
  editable?: boolean;
  isProtected?: boolean;
  siblingHomeBook?: string | null;
  narrow?: boolean;
  sectionNav?: "vertical" | "horizontal";
  artworkSrc?: string | null;
  artworkAlt?: string;
  onSave?: (next: CharacterDevelopment) => void;
}) {
  const [saved, setSaved] = useState(() => cloneProfile(profile));
  const [draft, setDraft] = useState(() => cloneProfile(profile));
  const [mode, setMode] = useState<"read" | "edit">(initialMode);
  const [showEmpty, setShowEmpty] = useState(false);
  const [unlockProtected, setUnlockProtected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canEdit = editable && !siblingHomeBook;
  const current = mode === "edit" ? draft : saved;
  const fields = characterFields(current).filter((field) => showEmpty || mode === "edit" || field.value.trim());
  const sections = (Object.keys(SECTION_LABELS) as Array<keyof typeof SECTION_LABELS>).filter((section) =>
    fields.some((field) => field.section === section),
  );
  const headings = useMemo(
    () => sections.map((section) => ({ id: `rw-character-${section}`, level: 2, text: SECTION_LABELS[section] })),
    [sections],
  );
  const horizontal = sectionNav === "horizontal";

  const setField = (path: string, raw: string) => {
    setDraft((previous) => {
      const next = cloneProfile(previous);
      if (path === "importance" || path === "narrativeRole") return next;
      const [group, key] = path.split(".");
      if (group === "foundation" && key) next.foundation[key as keyof typeof next.foundation] = raw;
      if (group === "psychology" && key && key in next.psychology && key !== "frameworks") {
        (next.psychology as unknown as Record<string, unknown>)[key] = raw;
      }
      if (group === "voice" && key) next.voice[key as keyof typeof next.voice] = raw;
      if (group === "behavior" && key) next.behavior[key as keyof typeof next.behavior] = raw;
      if (group === "capabilities" && key && key !== "linkedRecordIds") {
        (next.capabilities as unknown as Record<string, unknown>)[key] = raw;
      }
      return next;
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
    const problems = validateCharacterDevelopment(draft);
    if (problems.length) {
      setError(problems[0]?.message ?? CHARACTER_DEVELOPMENT.emptyDetails);
      return;
    }
    if (isProtected && !unlockProtected) {
      setError(CHARACTER_DEVELOPMENT.unlock);
      return;
    }
    const next = cloneProfile(draft);
    setSaved(next);
    setMode("read");
    setUnlockProtected(false);
    setError(null);
    onSave?.(next);
  };

  return (
    <div className={`rw-root${narrow ? " rw-narrow" : ""}${horizontal ? " rw-profile-split" : ""}`}>
      {horizontal ? (
        <HorizontalSectionNav headings={headings} title={CHARACTER_DEVELOPMENT.sectionsNav} collapsed={narrow} />
      ) : null}
      <div className={`rw-document-layout${narrow || horizontal ? " rw-narrow" : ""}`}>
        {horizontal ? null : (
          <SectionNavigator
            headings={headings}
            title={CHARACTER_DEVELOPMENT.sectionsNav}
            numbered={false}
            narrow={narrow}
          />
        )}
        <section className="rw-profile" aria-labelledby="rw-character-heading">
          <div className="rw-profile-identity">
            {artworkSrc ? (
              <img
                className="rw-profile-art"
                src={artworkSrc}
                alt={artworkAlt || CHARACTER_DEVELOPMENT.heading}
                width={96}
                height={96}
              />
            ) : null}
            <div>
              <h2 id="rw-character-heading" className="rw-record-title">
                {CHARACTER_DEVELOPMENT.heading}
              </h2>
              <p className="rw-muted">{CHARACTER_DEVELOPMENT.lead}</p>
            </div>
          </div>
          {siblingHomeBook ? <Banner>{SERIES.readOnly(siblingHomeBook)}</Banner> : null}
          {error ? <Banner tone="error">{error}</Banner> : null}

          {mode === "read" ? (
            <>
              <div className="rw-profile-actions">
                {canEdit ? (
                  <Button type="button" onClick={startEdit}>
                    {CHARACTER_DEVELOPMENT.editProfile}
                  </Button>
                ) : null}
                <Button type="button" variant="secondary" onClick={() => setShowEmpty((open) => !open)}>
                  {showEmpty ? CHARACTER_DEVELOPMENT.hideEmptyFields : CHARACTER_DEVELOPMENT.showEmptyFields}
                </Button>
              </div>
              {sections.map((section) => (
                <section key={section} className="rw-profile-group" aria-labelledby={`rw-character-${section}`}>
                  <h3 id={`rw-character-${section}`} tabIndex={-1}>
                    {SECTION_LABELS[section]}
                  </h3>
                  <dl className="rw-profile-facts">
                    {fields
                      .filter((field) => field.section === section)
                      .map((field) => {
                        const meta = fieldMetaOf(saved, field.path);
                        return (
                          <div key={field.path} className="rw-profile-fact">
                            <dt>{field.label}</dt>
                            <dd>{field.value || CHARACTER_DEVELOPMENT.notSet}</dd>
                            <dd className="rw-profile-meta">
                              {CHARACTER_DEVELOPMENT.fieldAuthority}: {meta.approval} · {CHARACTER_DEVELOPMENT.fieldProvenance}:{" "}
                              {meta.provenance.origin}
                            </dd>
                          </div>
                        );
                      })}
                  </dl>
                </section>
              ))}
              <p className="rw-muted">{CHARACTER_DEVELOPMENT.profileSeparateNote}</p>
            </>
          ) : (
            <form
              className="rw-profile-edit"
              onSubmit={(event) => {
                event.preventDefault();
                save();
              }}
            >
              <p className="rw-muted">{CHARACTER_DEVELOPMENT.saveDoesNotChangeDocument}</p>
              {characterFields(draft).map((field) => (
                <TextField
                  key={field.path}
                  label={field.label}
                  value={field.value}
                  disabled={field.path === "importance" || field.path === "narrativeRole"}
                  multiline={field.value.length > 48}
                  onChange={(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
                    setField(field.path, event.target.value)
                  }
                />
              ))}
              {isProtected ? (
                <Checkbox
                  label={CHARACTER_DEVELOPMENT.unlock}
                  checked={unlockProtected}
                  onChange={(event) => setUnlockProtected(event.target.checked)}
                />
              ) : null}
              <div className="rw-card-actions">
                <Button type="submit" disabled={isProtected && !unlockProtected}>
                  {CHARACTER_DEVELOPMENT.save}
                </Button>
                <Button type="button" variant="secondary" onClick={cancelEdit}>
                  {CHARACTER_DEVELOPMENT.cancel}
                </Button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
