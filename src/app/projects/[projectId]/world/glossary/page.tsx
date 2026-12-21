import Link from "next/link";
import { WorldToolHeader } from "@/components/world/WorldToolHeader";
import { Button, ButtonLink } from "@/components/ui/Atoms/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { getDb } from "@/server/db";
import { listGlossaryTerms, listTrashedGlossaryTerms } from "@/server/services/glossaryService";
import { GLOSSARY } from "@/ui/labels";
import { worldSurfaceCrumbs } from "@/ui/worldDestinations";
import { restoreGlossaryTermAction } from "./actions";

export const dynamic = "force-dynamic";

const LETTERS = ["All", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""), "#"];

function glossaryHref(projectId: string, params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value?.trim()) search.set(key, value.trim());
  }
  const qs = search.toString();
  return `/projects/${encodeURIComponent(projectId)}/world/glossary${qs ? `?${qs}` : ""}`;
}

export default async function GlossaryPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ q?: string; category?: string; status?: string; association?: string; scope?: string; letter?: string }>;
}) {
  const { projectId } = await params;
  const query = await searchParams;
  const db = getDb();
  const terms = await listGlossaryTerms(db, projectId, {
    q: query.q,
    category: query.category,
    authorityStatus: query.status,
    associationKind: query.association,
    scope: query.scope === "book" || query.scope === "series" ? query.scope : "all",
    letter: query.letter && query.letter !== "All" ? query.letter : undefined,
  });
  const trashed = await listTrashedGlossaryTerms(db, projectId);
  const filtered = Boolean(query.q || query.category || query.status || query.association || query.scope || query.letter);

  return (
    <>
      <WorldToolHeader
        projectId={projectId}
        items={worldSurfaceCrumbs(projectId, "glossary")}
        title={GLOSSARY.heading}
        lead={GLOSSARY.lead}
        actions={<ButtonLink href={`/projects/${encodeURIComponent(projectId)}/world/glossary/new`}>{GLOSSARY.newTerm}</ButtonLink>}
      />
      <form method="get" className="stack">
        <label>
          {GLOSSARY.search}
          <input type="search" name="q" defaultValue={query.q ?? ""} />
        </label>
        <p className="muted">{GLOSSARY.searchHint}</p>
        <label>
          {GLOSSARY.filterCategory}
          <input type="text" name="category" defaultValue={query.category ?? ""} />
        </label>
        <label>
          {GLOSSARY.filterStatus}
          <input type="text" name="status" defaultValue={query.status ?? ""} />
        </label>
        <label>
          {GLOSSARY.filterAssociation}
          <select name="association" defaultValue={query.association ?? ""}>
            <option value="">Any</option>
            <option value="professional">professional</option>
            <option value="cultural">cultural</option>
            <option value="regional">regional</option>
          </select>
        </label>
        <label>
          {GLOSSARY.filterScope}
          <select name="scope" defaultValue={query.scope ?? "all"}>
            <option value="all">{GLOSSARY.scopeAll}</option>
            <option value="book">{GLOSSARY.scopeBook}</option>
            <option value="series">{GLOSSARY.scopeSeries}</option>
          </select>
        </label>
        <Button type="submit">{GLOSSARY.search}</Button>
      </form>
      <nav aria-label={GLOSSARY.letterNav}>
        {LETTERS.map((letter) => (
          <Link
            key={letter}
            href={glossaryHref(projectId, { ...query, letter: letter === "All" ? undefined : letter })}
          >
            {letter === "All" ? GLOSSARY.allLetters : letter === "#" ? GLOSSARY.otherLetter : letter}
          </Link>
        ))}
      </nav>
      {terms.length === 0 ? (
        <EmptyState>{filtered ? GLOSSARY.emptyFilters : GLOSSARY.empty}</EmptyState>
      ) : (
        <ul>
          {terms.map((term) => (
            <li key={term.record.id}>
              <Link href={`/projects/${encodeURIComponent(projectId)}/world/glossary/${encodeURIComponent(term.record.id)}`}>
                {term.record.title}
              </Link>
              {term.term.definition ? ` — ${term.term.definition}` : ""}
              {term.home ? "" : " (series)"}
            </li>
          ))}
        </ul>
      )}
      {trashed.length ? (
        <section>
          <h2>{GLOSSARY.restore}</h2>
          <ul>
            {trashed.map((term) => (
              <li key={term.id}>
                {term.title}{" "}
                <form action={restoreGlossaryTermAction.bind(null, projectId, term.id)}>
                  <Button type="submit">{GLOSSARY.restore}</Button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
