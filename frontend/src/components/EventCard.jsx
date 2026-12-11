import CategoryBadge from './CategoryBadge';
import { formatPrice, getCategoryStyle, getEventDateParts } from '../utils/formatters';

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
 * Ticket-stub card displaying category accent, calendar date tile, venue, price, and Book action.
 */
export default function EventCard({ event, onBook }) {
  const isSoldOut = event.seats_available <= 0;
  const eventTimestamp = Date.parse(event.event_date);
  const hasStarted = !Number.isNaN(eventTimestamp) && eventTimestamp <= Date.now();
  const isBookDisabled = isSoldOut || hasStarted;
  const seatBadge = getSeatBadge(event.seats_available, hasStarted);
  const categoryStyle = getCategoryStyle(event.category);
  const dateParts = getEventDateParts(event.event_date);

  return (
    <article className="ticket-card flex flex-col justify-between overflow-hidden rounded-xl border border-line bg-surface">
      <div className={`h-1 w-full ${categoryStyle.bar}`} aria-hidden="true" />

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CategoryBadge category={event.category} />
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

          <div className="mt-4 flex items-start gap-3.5">
            <div
              className="flex w-13 shrink-0 flex-col items-center rounded-lg border border-line bg-canvas py-1.5 text-center"
              aria-hidden="true"
            >
              <span className="text-[11px] font-medium text-accent">{dateParts.month}</span>
              <span className="font-display text-lg font-bold leading-tight text-ink tabular-nums">
                {dateParts.day}
              </span>
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-semibold leading-snug text-ink">
                {event.name}
              </h2>
              <p className="mt-1 text-sm text-muted">{event.venue}</p>
              <p className="mt-0.5 text-xs font-medium text-muted tabular-nums">
                {dateParts.weekdayTime}
              </p>
            </div>
          </div>
        </div>

        <div className="ticket-perforation mt-5 flex items-center justify-between gap-3 pt-4">
          <div>
            <span className="block text-xs text-muted">Ticket price</span>
            <span className="font-display text-xl font-bold text-ink tabular-nums">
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
            className="min-h-10 rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            Book
          </button>
        </div>
      </div>
    </article>
  );
}
