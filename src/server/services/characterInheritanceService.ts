import {
  readCharacterDevelopment,
  type CharacterDevelopment,
} from "@/domain/characterDevelopment";
import {
  profileWithEffectiveInheritance,
  resolveCharacterInheritance,
  type FoundationChain,
  type FoundationHop,
  type InheritanceResolution,
} from "@/domain/characterInheritance";
import type { DbOrTx } from "../db";

export async function loadFoundationChain(
  db: DbOrTx,
  projectId: string,
  profile: CharacterDevelopment,
): Promise<FoundationChain> {
  const startId = profile.variant?.foundationRecordId;
  if (!startId) return { available: true, unavailableReason: null, hops: [] };
  const hops: FoundationHop[] = [];
  const seen = new Set<string>();
  let cursor: string | null = startId;
  while (cursor) {
    if (seen.has(cursor)) {
      return { available: false, unavailableReason: "inaccessible", hops: [] };
    }
    seen.add(cursor);
    const { listCharacterProfiles } = await import("./characterDevelopmentService");
    const profiles = await listCharacterProfiles(db, projectId);
    const available = profiles.find((row) => row.id === cursor) ?? null;
    if (!available) {
      const trashed = await db.record.findFirst({
        where: { id: cursor },
        select: { id: true, trashedAt: true },
      });
      return {
        available: false,
        unavailableReason: trashed?.trashedAt ? "trashed" : trashed ? "inaccessible" : "missing",
        hops: [],
      };
    }
    hops.push({
      recordId: available.id,
      title: available.title,
      profile: available.profile,
      revision: available.revision,
    });
    cursor = available.profile.variant?.foundationRecordId ?? null;
    if (hops.length > 12) {
      return { available: false, unavailableReason: "inaccessible", hops: [] };
    }
  }
  return { available: hops.length > 0, unavailableReason: hops.length ? null : "missing", hops };
}

export async function resolveProfileForConsumers(
  db: DbOrTx,
  projectId: string,
  recordId: string,
  profile: CharacterDevelopment,
  title: string,
  recordProtected = false,
): Promise<{ profile: CharacterDevelopment; resolution: InheritanceResolution; chain: FoundationChain }> {
  const chain = await loadFoundationChain(db, projectId, profile);
  const resolution = resolveCharacterInheritance({
    recordId,
    title,
    profile,
    chain,
    recordProtected,
  });
  return {
    profile: profileWithEffectiveInheritance(profile, resolution, chain),
    resolution,
    chain,
  };
}

export function readProfileFromFields(fields: Readonly<Record<string, unknown>>): CharacterDevelopment {
  return readCharacterDevelopment(fields).profile;
}
