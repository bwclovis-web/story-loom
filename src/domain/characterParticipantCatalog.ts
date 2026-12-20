/**
 * Selector eligibility for character-profile catalogs.
 *
 * Relationship participants may include the originating character. Variant
 * foundations and other self-reference pickers keep excluding that character.
 */

export interface CharacterCatalogChoice {
  id: string;
  label: string;
}

export function uniqueParticipantIds(ids: readonly string[]): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const id of ids) {
    const trimmed = id.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    unique.push(trimmed);
  }
  return unique;
}

export function addParticipantId(ids: readonly string[], id: string): string[] {
  return uniqueParticipantIds([...ids, id]);
}

export function removeParticipantId(ids: readonly string[], id: string): string[] {
  return uniqueParticipantIds(ids).filter((item) => item !== id);
}

export function relationshipParticipantChoices(
  characters: readonly CharacterCatalogChoice[],
): CharacterCatalogChoice[] {
  const seen = new Set<string>();
  const rows: CharacterCatalogChoice[] = [];
  for (const character of characters) {
    if (!character.id || seen.has(character.id)) continue;
    seen.add(character.id);
    rows.push({ id: character.id, label: character.label });
  }
  return rows;
}

export function otherCharacterChoices(
  characters: readonly CharacterCatalogChoice[],
  recordId: string,
): CharacterCatalogChoice[] {
  return relationshipParticipantChoices(characters).filter((character) => character.id !== recordId);
}

export function newRelationshipParticipantIds(originatorId: string): string[] {
  return uniqueParticipantIds([originatorId]);
}
