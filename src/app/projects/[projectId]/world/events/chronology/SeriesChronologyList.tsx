import { ButtonLink } from "@/components/ui/Atoms/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import type { SeriesChronologyBook, SeriesChronologyListing } from "@/server/services/seriesChronologyService";
import { WORLD } from "@/ui/labels";

function seriesOrderLabel(book: SeriesChronologyBook): string {
  if (book.seriesOrderKind === "valid" && book.seriesOrder != null) {
    return WORLD.seriesChronologySeriesOrder(book.seriesOrder);
  }
  if (book.seriesOrderKind === "invalid" && book.seriesOrder != null) {
    return WORLD.seriesChronologySeriesOrderInvalid(book.seriesOrder);
  }
  return WORLD.seriesChronologySeriesOrderUnset;
}

/** Read-only groups. Book sequence follows the sibling resolver, not a story order. */
export function SeriesChronologyList({ listing }: { listing: SeriesChronologyListing }) {
  if (listing.membershipBasis === "none") {
    return <EmptyState>{WORLD.seriesChronologyEmpty}</EmptyState>;
  }
  const confirmed = listing.membershipBasis === "confirmed";
  return (
    <div className="series-chronology">
      <p className="small muted">
        {confirmed ? WORLD.seriesChronologyGroupNote : WORLD.seriesChronologyLegacyNote}
      </p>
      {listing.books.map((book) => {
        const headingId = `series-chronology-${book.projectId}`;
        return (
          <section key={book.projectId} className="series-chronology-book" aria-labelledby={headingId}>
            <h2 id={headingId}>{WORLD.seriesChronologyOwningBook(book.bookName, book.title)}</h2>
            <p>{confirmed ? seriesOrderLabel(book) : WORLD.seriesChronologyNotConfirmed}</p>
            {book.events.length === 0 ? (
              <EmptyState>{WORLD.seriesChronologyBookEmpty}</EmptyState>
            ) : (
              <ul className="series-chronology-events">
                {book.events.map((event) => (
                  <li key={event.id}>
                    <span>{event.title}</span>
                    <ul className="series-chronology-marks" aria-label={WORLD.seriesChronologyMarks}>
                      {event.planned ? <li>{WORLD.plannedEvent}</li> : null}
                      {event.timeUnknown ? <li>{WORLD.timeUnknown}</li> : null}
                      {event.undated ? <li>{WORLD.undatedEvent}</li> : null}
                      {event.structuredTime ? <li>{event.structuredTime}</li> : null}
                      {event.timeLabel ? <li>{event.timeLabel}</li> : null}
                    </ul>
                    <ButtonLink
                      variant="secondary"
                      size="sm"
                      href={`/projects/${encodeURIComponent(book.projectId)}/world/events?event=${encodeURIComponent(event.id)}`}
                    >
                      {WORLD.seriesChronologyOpenEvent}
                    </ButtonLink>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
