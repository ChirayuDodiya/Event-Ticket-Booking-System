import { formatCategory, formatEventDate, formatPrice } from '../utils/formatters';

function getSeatBadge(seats, hasStarted) {
  if (hasStarted) {
    return {
      text: 'Event started',
      className: 'bg-danger-bg text-danger border border-danger/30',
    };
  }
  if (seats <= 0) {
    return {
      text: 'Sold out',
      className: 'bg-danger-bg text-danger border border-danger/30',
    };
  }
  if (seats <= 5) {
    return {
      text: `${seats} ${seats === 1 ? 'seat' : 'seats'} left`,
      className: 'bg-amber-500/10 text-warn border border-warn/30',
    };
  }
  return {
    text: `${seats} seats left`,
    className: 'bg-canvas text-ink border border-line',
  };
}

/**
 * Ticket-stub card displaying an upcoming event's details, price, seat status, and Book action.
 */
export default function EventCard({ event, onBook }) {
  const isSoldOut = event.seats_available <= 0;
  const eventTimestamp = Date.parse(event.event_date);
  const hasStarted = !Number.isNaN(eventTimestamp) && eventTimestamp <= Date.now();
  const isBookDisabled = isSoldOut || hasStarted;
  const seatBadge = getSeatBadge(event.seats_available, hasStarted);

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-xl border border-line bg-surface p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-[var(--theme-badge-bg)] px-2.5 py-0.5 text-xs font-medium text-accent">
              {formatCategory(event.category)}
            </span>
            <span className="text-xs font-medium text-muted tabular-nums">
              {event.event_code}
            </span>
          </div>

          <span
            className={`rounded-md px-2 py-0.5 text-xs font-medium tabular-nums ${seatBadge.className}`}
          >
            {seatBadge.text}
          </span>
        </div>

        <h2 className="mt-3 text-lg font-semibold leading-snug text-ink">
          {event.name}
        </h2>

        <dl className="mt-3 space-y-1.5 text-sm">
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-muted">Venue</dt>
            <dd className="text-right font-medium text-ink">{event.venue}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-muted">Date &amp; time</dt>
            <dd className="text-right font-medium text-ink tabular-nums">
              {formatEventDate(event.event_date)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="ticket-perforation mt-5 flex items-center justify-between gap-3 pt-4">
        <div>
          <span className="block text-xs text-muted">Ticket price</span>
          <span className="text-lg font-semibold text-ink tabular-nums">
            {formatPrice(event.ticket_price)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onBook?.(event)}
          disabled={isBookDisabled}
          title={
            hasStarted
              ? 'This event has already started'
              : isSoldOut
                ? 'This event is sold out'
                : `Book tickets for ${event.name}`
          }
          className="min-h-10 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-45"
        >
          Book
        </button>
      </div>
    </article>
  );
}
