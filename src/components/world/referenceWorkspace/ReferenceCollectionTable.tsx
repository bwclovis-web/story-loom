import Link from "next/link";
import { CanonBadge, ProtectionStateBadge, SavedVersionBadge } from "@/components/Badges";
import type { AuthorityStatus } from "@/domain/statuses";
import { SERIES, WORLD } from "@/ui/labels";
import "./referenceWorkspace.css";

export type ReferenceCollectionTableRow = {
  id: string;
  href: string;
  title: string;
  typeLabel: string;
  taxonomyLabel?: string | null;
  secondaryLabels?: readonly string[];
  scopeLabel?: string | null;
  homeLabel?: string | null;
  homeHref?: string | null;
  authorityStatus: AuthorityStatus;
  revision: number;
  isProtected: boolean;
};

export function ReferenceCollectionTable({
  rows,
  caption,
}: {
  rows: readonly ReferenceCollectionTableRow[];
  caption: string;
}) {
  return (
    <div className="rw-root rw-table-wrap">
      <table className="rw-table">
        <caption className="rw-muted">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Title</th>
            <th scope="col">{WORLD.documentType}</th>
            <th scope="col">{WORLD.canonStatus}</th>
            <th scope="col">{WORLD.savedVersion}</th>
            <th scope="col">{WORLD.protection}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>
                <Link href={row.href}>{row.title}</Link>
                <p className="rw-table-meta">
                  {row.taxonomyLabel ? <span className="badge">{row.taxonomyLabel}</span> : null}
                  {row.secondaryLabels?.map((label) => (
                    <span key={label} className="badge badge-muted">
                      + {label}
                    </span>
                  ))}
                  {row.scopeLabel ? <span className="badge badge-muted">{row.scopeLabel}</span> : null}
                </p>
                {row.homeLabel ? (
                  <p className="rw-table-home">
                    <span className="muted">{SERIES.homeBadge(row.homeLabel)}</span>
                    {row.homeHref ? <Link href={row.homeHref}>{SERIES.editIn(row.homeLabel)}</Link> : null}
                  </p>
                ) : null}
                <p className="small muted">
                  <code>{row.id}</code>
                </p>
              </td>
              <td>{row.typeLabel}</td>
              <td>
                <CanonBadge status={row.authorityStatus} />
              </td>
              <td>
                <SavedVersionBadge revision={row.revision} />
              </td>
              <td>
                <ProtectionStateBadge isProtected={row.isProtected} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
