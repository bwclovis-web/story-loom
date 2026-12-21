import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createCharacterVariant,
  loadCharacterDevelopment,
  profileExport,
  profileExportResolved,
  saveCharacterDevelopment,
} from "@/server/services/characterDevelopmentService";
import { resolveProfileForConsumers } from "@/server/services/characterInheritanceService";
import { getRecord, moveRecordToTrash, setProtection } from "@/server/services/recordService";
import { emptyCharacterDevelopment, readCharacterDevelopment } from "@/domain/characterDevelopment";
import { renderCharacterContextSlice } from "@/domain/characterDevelopment";
import { createWorkspaceBackup, restoreWorkspaceBackup } from "@/server/services/backupService";
import { buildWorldBibleExportModel } from "@/server/services/worldBibleModel";
import { createTestDb, IDS, seedProject, type TestDb } from "../helpers";

describe("character variant creation and inheritance", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await seedProject(t.db);
  });
  afterEach(() => t.cleanup());

  it("creates an independent variant atomically with no default inheritance", async () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.pronouns = "she/her";
    foundation.knowledge = [
      {
        id: "know_found_1",
        kind: "secret",
        statement: "The vault code",
        approval: "draft",
        planned: false,
        bookProjectId: null,
        fromStoryEventId: null,
        untilStoryEventId: null,
        sceneRecordId: null,
        holder: "character",
        aiVisibility: "omit",
        establishedFactId: null,
        provenance: { origin: "author", note: "" },
      },
    ];
    const current = await getRecord(t.db, IDS.project, IDS.dossier);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: current.currentRevision,
      profile: foundation,
    });
    const created = await createCharacterVariant(t.db, IDS.project, {
      title: "Mara of the other shore",
      foundationRecordId: IDS.dossier,
      relationshipKind: "parallel_world",
      relationshipLabel: "shore counterpart",
      fieldInheritance: {},
    });
    const loaded = await loadCharacterDevelopment(t.db, IDS.project, created.recordId);
    expect(loaded.record.id).not.toBe(IDS.dossier);
    expect(loaded.record.title).toBe("Mara of the other shore");
    expect(loaded.profile.variant?.foundationRecordId).toBe(IDS.dossier);
    expect(loaded.profile.variant?.fieldInheritance).toEqual({});
    expect(loaded.profile.knowledge).toEqual([]);
    expect(loaded.effectiveProfile.foundation.pronouns).toBe("");
    expect(loaded.record.body).toBe("");
  });

  it("resolves inherited fields for profile, context, and export without copying knowledge", async () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.pronouns = "she/her";
    foundation.voice.emotionalExpression = "flat";
    foundation.psychology.emotionalExpression = "guarded";
    const current = await getRecord(t.db, IDS.project, IDS.dossier);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: current.currentRevision,
      profile: foundation,
    });
    const created = await createCharacterVariant(t.db, IDS.project, {
      title: "Mara variant",
      foundationRecordId: IDS.dossier,
      relationshipKind: "alternate_timeline",
      fieldInheritance: {
        "foundation.pronouns": { state: "inherited" },
        "voice.emotionalExpression": { state: "inherited" },
      },
    });
    const loaded = await loadCharacterDevelopment(t.db, IDS.project, created.recordId);
    expect(loaded.effectiveProfile.foundation.pronouns).toBe("she/her");
    expect(loaded.effectiveProfile.voice.emotionalExpression).toBe("flat");
    expect(loaded.effectiveProfile.psychology.emotionalExpression).toBe("");
    const resolved = await resolveProfileForConsumers(
      t.db,
      IDS.project,
      created.recordId,
      loaded.profile,
      loaded.record.title,
    );
    const slice = renderCharacterContextSlice({
      title: loaded.record.title,
      body: loaded.record.body,
      profile: resolved.profile,
      slice: "continuity",
    });
    expect(slice).toContain("she/her");
    expect(slice).not.toContain("The vault code");
    const exported = await profileExportResolved(t.db, IDS.project, loaded.record);
    const humanProfile = exported?.effectiveCharacterDevelopment as {
      foundation?: { pronouns?: string };
      variant?: { acceptedInherited?: unknown };
    };
    expect(String(exported?.markdown)).toContain("foundation.pronouns");
    expect(String(exported?.markdown)).toContain(IDS.dossier);
    expect(exported?.kind).toBe("human-context");
    expect(humanProfile.foundation?.pronouns).toBe("she/her");
    expect(humanProfile.variant?.acceptedInherited).toBeUndefined();
    expect(String(exported?.markdown)).toContain("she/her");
  });

  it("refuses a cyclic foundation and keeps a stored link when the foundation is trashed", async () => {
    const created = await createCharacterVariant(t.db, IDS.project, {
      title: "Cycle variant",
      foundationRecordId: IDS.dossier,
      relationshipKind: "other",
      fieldInheritance: { "foundation.pronouns": { state: "inherited" } },
    });
    const foundation = await getRecord(t.db, IDS.project, IDS.dossier);
    await expect(
      saveCharacterDevelopment(t.db, IDS.project, {
        recordId: IDS.dossier,
        expectedRevision: foundation.currentRevision,
        profile: {
          ...emptyCharacterDevelopment(),
          variant: {
            foundationRecordId: created.recordId,
            inheritedKeys: [],
            relationshipKind: "other",
            relationshipLabel: "",
            fieldInheritance: {},
          },
        },
      }),
    ).rejects.toThrow(/cycle|leads back/i);

    await moveRecordToTrash(t.db, IDS.project, IDS.dossier, true);
    const loaded = await loadCharacterDevelopment(t.db, IDS.project, created.recordId);
    expect(loaded.profile.variant?.foundationRecordId).toBe(IDS.dossier);
    expect(loaded.foundationAvailable).toBe(false);
    expect(loaded.effectiveProfile.foundation.pronouns).toBe("");
    const variant = await getRecord(t.db, IDS.project, created.recordId);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: created.recordId,
      expectedRevision: variant.currentRevision,
      profile: {
        ...loaded.profile,
        foundation: { ...loaded.profile.foundation, occupation: "cartographer" },
      },
    });
    const again = await loadCharacterDevelopment(t.db, IDS.project, created.recordId);
    expect(again.profile.foundation.occupation).toBe("cartographer");
    expect(again.profile.variant?.foundationRecordId).toBe(IDS.dossier);
  });

  it("does not rewrite unset presence when book importance changes", async () => {
    const current = await getRecord(t.db, IDS.project, IDS.dossier);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: current.currentRevision,
      profile: {
        ...emptyCharacterDevelopment(),
        bookImportance: [{ projectId: IDS.project, importance: "minor", narrativeRole: null, presence: null }],
      },
    });
    const loaded = await loadCharacterDevelopment(t.db, IDS.project, IDS.dossier);
    expect(loaded.profile.bookImportance[0]?.presence).toBeNull();
  });

  it("requires a decision before a protected inherited value changes", async () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.pronouns = "she/her";
    const current = await getRecord(t.db, IDS.project, IDS.dossier);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: current.currentRevision,
      profile: foundation,
    });
    const created = await createCharacterVariant(t.db, IDS.project, {
      title: "Protected variant",
      foundationRecordId: IDS.dossier,
      relationshipKind: "parallel_world",
      fieldInheritance: { "foundation.pronouns": { state: "inherited" } },
    });
    await setProtection(t.db, IDS.project, created.recordId, true);
    const variant = await loadCharacterDevelopment(t.db, IDS.project, created.recordId);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: created.recordId,
      expectedRevision: variant.record.currentRevision,
      profile: variant.profile,
      unlockProtected: true,
    });
    const foundationNow = await getRecord(t.db, IDS.project, IDS.dossier);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: foundationNow.currentRevision,
      profile: { ...foundation, foundation: { ...foundation.foundation, pronouns: "they/them" } },
    });
    const pending = await loadCharacterDevelopment(t.db, IDS.project, created.recordId);
    expect(pending.resolution.pendingProtected.some((field) => field.path === "foundation.pronouns")).toBe(true);
    expect(pending.effectiveProfile.foundation.pronouns).toBe("she/her");
    await expect(
      saveCharacterDevelopment(t.db, IDS.project, {
        recordId: created.recordId,
        expectedRevision: pending.record.currentRevision,
        profile: pending.profile,
        unlockProtected: true,
      }),
    ).rejects.toThrow(/protected inherited/i);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: created.recordId,
      expectedRevision: pending.record.currentRevision,
      profile: pending.profile,
      unlockProtected: true,
      pendingInheritanceDecision: "accept",
    });
    const accepted = await loadCharacterDevelopment(t.db, IDS.project, created.recordId);
    expect(accepted.effectiveProfile.foundation.pronouns).toBe("they/them");
  });

  it("keeps the accepted inherited value in human export while a protected change is pending", async () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.pronouns = "she/her";
    const current = await getRecord(t.db, IDS.project, IDS.dossier);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: current.currentRevision,
      profile: foundation,
    });
    const created = await createCharacterVariant(t.db, IDS.project, {
      title: "Protected export variant",
      foundationRecordId: IDS.dossier,
      relationshipKind: "parallel_world",
      fieldInheritance: { "foundation.pronouns": { state: "inherited" } },
    });
    await setProtection(t.db, IDS.project, created.recordId, true);
    const variant = await loadCharacterDevelopment(t.db, IDS.project, created.recordId);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: created.recordId,
      expectedRevision: variant.record.currentRevision,
      profile: variant.profile,
      unlockProtected: true,
    });
    const foundationNow = await getRecord(t.db, IDS.project, IDS.dossier);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: foundationNow.currentRevision,
      profile: { ...foundation, foundation: { ...foundation.foundation, pronouns: "they/them" } },
    });
    const pending = await loadCharacterDevelopment(t.db, IDS.project, created.recordId);
    const human = await profileExportResolved(t.db, IDS.project, pending.record);
    const machine = profileExport(pending.record);
    expect(pending.resolution.pendingProtected.some((field) => field.path === "foundation.pronouns")).toBe(true);
    const effective = human?.effectiveCharacterDevelopment as {
      foundation?: { pronouns?: string };
      variant?: { acceptedInherited?: unknown };
    };
    expect(String(human?.markdown)).toContain("she/her");
    expect(String(human?.markdown)).toContain("pending review");
    expect(String(human?.markdown)).not.toContain("they/them");
    expect(effective.foundation?.pronouns).toBe("she/her");
    expect(JSON.stringify(human?.effectiveCharacterDevelopment)).not.toContain("they/them");
    expect(effective.variant?.acceptedInherited).toBeUndefined();
    expect(JSON.stringify(human?.inheritance)).toContain("pending review");
    const stored = machine?.characterDevelopment as {
      foundation?: { pronouns?: string };
      variant?: { acceptedInherited?: Record<string, { value?: string; originRecordId?: string }> };
    };
    expect(stored.foundation?.pronouns ?? "").toBe("");
    expect(stored.variant?.acceptedInherited?.["foundation.pronouns"]?.value).toBe("she/her");
    expect(stored.variant?.acceptedInherited?.["foundation.pronouns"]?.originRecordId).toBe(IDS.dossier);
  });

  it("keeps stored inheritance on preserve-ID restore and remaps origin IDs on new-workspace restore", async () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.pronouns = "she/her";
    const current = await getRecord(t.db, IDS.project, IDS.dossier);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: current.currentRevision,
      profile: foundation,
    });
    const created = await createCharacterVariant(t.db, IDS.project, {
      title: "Restore variant",
      foundationRecordId: IDS.dossier,
      relationshipKind: "parallel_world",
      fieldInheritance: { "foundation.pronouns": { state: "inherited" } },
    });
    const before = await loadCharacterDevelopment(t.db, IDS.project, created.recordId);
    expect(before.profile.foundation.pronouns).toBe("");
    expect(before.profile.variant?.acceptedInherited?.["foundation.pronouns"]?.originRecordId).toBe(IDS.dossier);

    const backup = await createWorkspaceBackup(t.db, IDS.workspace);
    const preserved = await createTestDb();
    try {
      const preserveOutcome = await restoreWorkspaceBackup(preserved.db, backup, { idStrategy: "preserve" });
      expect(preserveOutcome.ok).toBe(true);
      const restored = await loadCharacterDevelopment(preserved.db, IDS.project, created.recordId);
      expect(restored.profile.variant?.foundationRecordId).toBe(IDS.dossier);
      expect(restored.profile.variant?.acceptedInherited?.["foundation.pronouns"]?.originRecordId).toBe(IDS.dossier);
      expect(restored.profile.variant?.fieldInheritance?.["foundation.pronouns"]?.state).toBe("inherited");
      expect(restored.profile.foundation.pronouns).toBe("");
      expect(restored.effectiveProfile.foundation.pronouns).toBe("she/her");
    } finally {
      await preserved.cleanup();
    }

    const remapped = await restoreWorkspaceBackup(t.db, backup, { idStrategy: "remap" });
    expect(remapped.ok).toBe(true);
    if (!remapped.ok) return;
    const copyProjectId = remapped.projects[0]!.id;
    const copyRecords = await t.db.record.findMany({ where: { projectId: copyProjectId, type: "character_dossier" } });
    const copyFoundation = copyRecords.find((row) => row.title === "Mara Venn");
    const copyVariant = copyRecords.find((row) => row.title === "Restore variant");
    expect(copyFoundation?.id).toBeTruthy();
    expect(copyVariant?.id).toBeTruthy();
    expect(copyFoundation!.id).not.toBe(IDS.dossier);
    const remappedLoaded = await loadCharacterDevelopment(t.db, copyProjectId, copyVariant!.id);
    expect(remappedLoaded.profile.variant?.foundationRecordId).toBe(copyFoundation!.id);
    expect(remappedLoaded.profile.variant?.acceptedInherited?.["foundation.pronouns"]?.originRecordId).toBe(copyFoundation!.id);
    expect(remappedLoaded.profile.foundation.pronouns).toBe("");
    expect(remappedLoaded.effectiveProfile.foundation.pronouns).toBe("she/her");
  });

  it("exports effective inherited values in full and point World Bible character slices", async () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.pronouns = "she/her";
    const current = await getRecord(t.db, IDS.project, IDS.dossier);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: current.currentRevision,
      profile: foundation,
    });
    const created = await createCharacterVariant(t.db, IDS.project, {
      title: "Bible variant",
      foundationRecordId: IDS.dossier,
      relationshipKind: "clone",
      fieldInheritance: { "foundation.pronouns": { state: "inherited" } },
    });
    const full = await buildWorldBibleExportModel(
      t.db,
      IDS.project,
      { recordIds: [created.recordId] },
      { mode: "full", approvedOnly: false },
    );
    const point = await buildWorldBibleExportModel(
      t.db,
      IDS.project,
      { recordIds: [created.recordId] },
      { mode: "point", approvedOnly: false },
    );
    expect(full.entries[0]?.characterSlice).toContain("she/her");
    expect(full.entries[0]?.characterSlice).toContain(IDS.dossier);
    expect(point.entries[0]?.characterSlice).toContain("she/her");
    expect(point.entries[0]?.characterSlice).toContain(IDS.dossier);
  });

  it("keeps human Markdown and JSON aligned on effective values and leaves machine recovery stored", async () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.pronouns = "she/her";
    const current = await getRecord(t.db, IDS.project, IDS.dossier);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: current.currentRevision,
      profile: foundation,
    });
    const created = await createCharacterVariant(t.db, IDS.project, {
      title: "Export variant",
      foundationRecordId: IDS.dossier,
      relationshipKind: "other",
      fieldInheritance: { "foundation.pronouns": { state: "inherited" } },
    });
    const loaded = await loadCharacterDevelopment(t.db, IDS.project, created.recordId);
    const beforeFields = JSON.stringify(loaded.record.fields);
    const human = await profileExportResolved(t.db, IDS.project, loaded.record);
    const machine = profileExport(loaded.record);
    const after = await getRecord(t.db, IDS.project, created.recordId);
    const effective = human?.effectiveCharacterDevelopment as {
      foundation?: { pronouns?: string };
      variant?: { acceptedInherited?: unknown; fieldInheritance?: Record<string, { state: string }> };
    };
    expect(String(human?.markdown)).toContain("she/her");
    expect(effective.foundation?.pronouns).toBe("she/her");
    expect(JSON.stringify(human?.inheritance)).toContain(IDS.dossier);
    expect(effective.variant?.acceptedInherited).toBeUndefined();
    expect(effective.variant?.fieldInheritance?.["foundation.pronouns"]?.state).toBe("inherited");
    expect(machine?.kind).toBe("machine-recovery");
    const stored = machine?.characterDevelopment as { foundation?: { pronouns?: string }; variant?: { fieldInheritance?: Record<string, { state: string }>; acceptedInherited?: Record<string, { value?: string }> } };
    expect(stored.foundation?.pronouns ?? "").toBe("");
    expect(stored.variant?.fieldInheritance?.["foundation.pronouns"]?.state).toBe("inherited");
    expect(stored.variant?.acceptedInherited?.["foundation.pronouns"]?.value).toBe("she/her");
    expect(readCharacterDevelopment(loaded.record.fields).profile.foundation.pronouns).toBe("");
    expect(JSON.stringify(after.fields)).toBe(beforeFields);
    expect(after.currentRevision).toBe(loaded.record.currentRevision);
  });

  it("does not invent inherited values in human export when the foundation is unavailable", async () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.pronouns = "she/her";
    const current = await getRecord(t.db, IDS.project, IDS.dossier);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: current.currentRevision,
      profile: foundation,
    });
    const created = await createCharacterVariant(t.db, IDS.project, {
      title: "Unavailable variant",
      foundationRecordId: IDS.dossier,
      relationshipKind: "other",
      fieldInheritance: { "foundation.pronouns": { state: "inherited" } },
    });
    await moveRecordToTrash(t.db, IDS.project, IDS.dossier, true);
    const loaded = await loadCharacterDevelopment(t.db, IDS.project, created.recordId);
    const human = await profileExportResolved(t.db, IDS.project, loaded.record);
    const machine = profileExport(loaded.record);
    const effective = human?.effectiveCharacterDevelopment as {
      foundation?: { pronouns?: string };
      variant?: { acceptedInherited?: unknown };
    };
    expect(loaded.foundationAvailable).toBe(false);
    expect(loaded.effectiveProfile.foundation.pronouns).toBe("");
    expect(String(human?.markdown)).toContain("Foundation unavailable");
    expect(String(human?.markdown)).not.toContain("she/her");
    expect(effective.foundation?.pronouns ?? "").toBe("");
    expect(JSON.stringify(human?.effectiveCharacterDevelopment)).not.toContain("she/her");
    expect(JSON.stringify(human?.inheritance)).toContain("Foundation unavailable");
    expect(effective.variant?.acceptedInherited).toBeUndefined();
    const stored = machine?.characterDevelopment as {
      foundation?: { pronouns?: string };
      variant?: { acceptedInherited?: Record<string, { value?: string; originRecordId?: string }> };
    };
    expect(stored.foundation?.pronouns ?? "").toBe("");
    expect(stored.variant?.acceptedInherited?.["foundation.pronouns"]?.value).toBe("she/her");
    expect(stored.variant?.acceptedInherited?.["foundation.pronouns"]?.originRecordId).toBe(IDS.dossier);
  });

  it("exports a local override as the current effective value", async () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.pronouns = "she/her";
    const current = await getRecord(t.db, IDS.project, IDS.dossier);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: current.currentRevision,
      profile: foundation,
    });
    const created = await createCharacterVariant(t.db, IDS.project, {
      title: "Override variant",
      foundationRecordId: IDS.dossier,
      relationshipKind: "other",
      fieldInheritance: { "foundation.pronouns": { state: "inherited" } },
    });
    const variant = await loadCharacterDevelopment(t.db, IDS.project, created.recordId);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: created.recordId,
      expectedRevision: variant.record.currentRevision,
      profile: {
        ...variant.profile,
        foundation: { ...variant.profile.foundation, pronouns: "they/them" },
        variant: {
          ...variant.profile.variant!,
          fieldInheritance: { "foundation.pronouns": { state: "overridden" } },
        },
      },
    });
    const loaded = await loadCharacterDevelopment(t.db, IDS.project, created.recordId);
    const human = await profileExportResolved(t.db, IDS.project, loaded.record);
    const machine = profileExport(loaded.record);
    const effective = human?.effectiveCharacterDevelopment as {
      foundation?: { pronouns?: string };
      variant?: { acceptedInherited?: unknown; fieldInheritance?: Record<string, { state: string }> };
    };
    expect(loaded.effectiveProfile.foundation.pronouns).toBe("they/them");
    expect(String(human?.markdown)).toContain("they/them");
    expect(String(human?.markdown)).not.toContain("she/her");
    expect(effective.foundation?.pronouns).toBe("they/them");
    expect(effective.variant?.acceptedInherited).toBeUndefined();
    expect(effective.variant?.fieldInheritance?.["foundation.pronouns"]?.state).toBe("overridden");
    expect(JSON.stringify(human?.inheritance)).toContain("[overridden]");
    const stored = machine?.characterDevelopment as {
      foundation?: { pronouns?: string };
      variant?: { fieldInheritance?: Record<string, { state: string }> };
    };
    expect(stored.foundation?.pronouns).toBe("they/them");
    expect(stored.variant?.fieldInheritance?.["foundation.pronouns"]?.state).toBe("overridden");
  });

  it("exports a suppressed inherited field as empty rather than the foundation value", async () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.pronouns = "she/her";
    const current = await getRecord(t.db, IDS.project, IDS.dossier);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: current.currentRevision,
      profile: foundation,
    });
    const created = await createCharacterVariant(t.db, IDS.project, {
      title: "Suppressed variant",
      foundationRecordId: IDS.dossier,
      relationshipKind: "other",
      fieldInheritance: { "foundation.pronouns": { state: "suppressed" } },
    });
    const loaded = await loadCharacterDevelopment(t.db, IDS.project, created.recordId);
    const human = await profileExportResolved(t.db, IDS.project, loaded.record);
    const machine = profileExport(loaded.record);
    const effective = human?.effectiveCharacterDevelopment as {
      foundation?: { pronouns?: string };
      variant?: { acceptedInherited?: unknown; fieldInheritance?: Record<string, { state: string }> };
    };
    expect(loaded.effectiveProfile.foundation.pronouns).toBe("");
    expect(String(human?.markdown)).not.toContain("she/her");
    expect(effective.foundation?.pronouns ?? "").toBe("");
    expect(JSON.stringify(human?.inheritance)).toContain("[suppressed]");
    expect(effective.variant?.acceptedInherited).toBeUndefined();
    expect(effective.variant?.fieldInheritance?.["foundation.pronouns"]?.state).toBe("suppressed");
    const stored = machine?.characterDevelopment as {
      variant?: { fieldInheritance?: Record<string, { state: string }> };
    };
    expect(stored.variant?.fieldInheritance?.["foundation.pronouns"]?.state).toBe("suppressed");
  });

  it("keeps unset and intentionally empty inherited fields distinct in human export", async () => {
    const foundation = emptyCharacterDevelopment();
    foundation.foundation.pronouns = "she/her";
    foundation.foundation.occupation = "archivist";
    const current = await getRecord(t.db, IDS.project, IDS.dossier);
    await saveCharacterDevelopment(t.db, IDS.project, {
      recordId: IDS.dossier,
      expectedRevision: current.currentRevision,
      profile: foundation,
    });
    const unset = await createCharacterVariant(t.db, IDS.project, {
      title: "Unset variant",
      foundationRecordId: IDS.dossier,
      relationshipKind: "other",
      fieldInheritance: {},
    });
    const empty = await createCharacterVariant(t.db, IDS.project, {
      title: "Empty variant",
      foundationRecordId: IDS.dossier,
      relationshipKind: "other",
      fieldInheritance: { "foundation.pronouns": { state: "intentionally_empty" } },
    });
    const unsetLoaded = await loadCharacterDevelopment(t.db, IDS.project, unset.recordId);
    const emptyLoaded = await loadCharacterDevelopment(t.db, IDS.project, empty.recordId);
    const unsetHuman = await profileExportResolved(t.db, IDS.project, unsetLoaded.record);
    const emptyHuman = await profileExportResolved(t.db, IDS.project, emptyLoaded.record);
    const unsetEffective = unsetHuman?.effectiveCharacterDevelopment as {
      foundation?: { pronouns?: string; occupation?: string };
      variant?: { fieldInheritance?: Record<string, { state: string }> };
    };
    const emptyEffective = emptyHuman?.effectiveCharacterDevelopment as {
      foundation?: { pronouns?: string };
      variant?: { acceptedInherited?: unknown; fieldInheritance?: Record<string, { state: string }> };
    };
    expect(unsetLoaded.resolution.fields.find((field) => field.path === "foundation.pronouns")?.state).toBe("unset");
    expect(emptyLoaded.resolution.fields.find((field) => field.path === "foundation.pronouns")?.state).toBe("intentionally_empty");
    expect(unsetEffective.foundation?.pronouns ?? "").toBe("");
    expect(unsetEffective.foundation?.occupation ?? "").toBe("");
    expect(unsetEffective.variant?.fieldInheritance ?? {}).toEqual({});
    expect(String(unsetHuman?.markdown)).not.toContain("she/her");
    expect(JSON.stringify(unsetHuman?.inheritance)).not.toContain("foundation.pronouns");
    expect(emptyEffective.foundation?.pronouns ?? "").toBe("");
    expect(emptyEffective.variant?.fieldInheritance?.["foundation.pronouns"]?.state).toBe("intentionally_empty");
    expect(emptyEffective.variant?.acceptedInherited).toBeUndefined();
    expect(String(emptyHuman?.markdown)).toContain("[intentionally_empty]");
    expect(String(emptyHuman?.markdown)).not.toContain("she/her");
    expect(JSON.stringify(emptyHuman?.inheritance)).toContain("[intentionally_empty]");
  });
});
