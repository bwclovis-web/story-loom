import {
  EditorialVocabularyError,
  editorialSchemaAvailability,
  listSeriesEditorialPreferences,
} from "@/server/services/editorialVocabularyService";
import type { DbOrTx } from "@/server/db";
import { EDITORIAL } from "@/ui/labels";
import { PreferenceForm, RemovePreferenceButton } from "@/app/projects/[projectId]/write/vocabulary/VocabularyForms";

export async function EditorialSeriesPanel({
  db,
  workspaceId,
  seriesId,
}: {
  db: DbOrTx;
  workspaceId: string;
  seriesId: string;
}) {
  const schema = await editorialSchemaAvailability(db);
  if (schema.status === "absent") return null;
  if (schema.status === "partial") {
    return (
      <section aria-labelledby="series-editorial">
        <h2 id="series-editorial">{EDITORIAL.seriesHeading}</h2>
        <p>{schema.message}</p>
      </section>
    );
  }
  let preferences;
  try {
    preferences = await listSeriesEditorialPreferences(db, workspaceId, seriesId);
  } catch (error) {
    const message =
      error instanceof EditorialVocabularyError || error instanceof Error
        ? error.message
        : EDITORIAL.seriesUnavailable;
    return (
      <section aria-labelledby="series-editorial">
        <h2 id="series-editorial">{EDITORIAL.seriesHeading}</h2>
        <p>{message}</p>
      </section>
    );
  }
  return (
    <section aria-labelledby="series-editorial">
      <h2 id="series-editorial">{EDITORIAL.seriesHeading}</h2>
      <p>{EDITORIAL.seriesLead}</p>
      <PreferenceForm workspaceId={workspaceId} seriesId={seriesId} />
      {preferences.length === 0 ? <p className="muted">{EDITORIAL.empty}</p> : null}
      <ul>
        {preferences.map((row) => (
          <li key={row.id}>
            {row.kind === "avoid" ? EDITORIAL.kindAvoid : EDITORIAL.kindPreferred}: {row.phrase}{" "}
            <RemovePreferenceButton workspaceId={workspaceId} seriesId={seriesId} preferenceId={row.id} />
          </li>
        ))}
      </ul>
    </section>
  );
}
