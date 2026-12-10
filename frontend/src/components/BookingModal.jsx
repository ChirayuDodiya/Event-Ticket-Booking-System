import { useEffect, useRef, useState } from 'react';
import { bookEventTickets } from '../api/bookings.api';
import { formatEventDate, formatPrice } from '../utils/formatters';

function isPointerOutsideDialog(event, dialog) {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

/**
 * Native modal <dialog> for choosing ticket quantity and confirming a booking.
 */
export default function BookingModal({ event, onClose, onBooked, onUnauthorized }) {
  const dialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);
  const [ticketsInput, setTicketsInput] = useState('1');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (event) {
      setTicketsInput('1');
      setError('');
      setIsSubmitting(false);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [event]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const handlePointerDown = (e) => {
      pressedOutsideRef.current = isPointerOutsideDialog(e, dialog);
    };
    const handlePointerUp = (e) => {
      if (pressedOutsideRef.current && isPointerOutsideDialog(e, dialog)) {
        dialog.close();
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const maxSeats = event?.seats_available ?? 1;
  const parsedTickets = Number(ticketsInput);
  const validCount =
    Number.isInteger(parsedTickets) && parsedTickets >= 1 && parsedTickets <= maxSeats;
  const totalEstimate = validCount && event ? parsedTickets * event.ticket_price : 0;

  function stepTickets(delta) {
    const current = Number.isInteger(parsedTickets) ? parsedTickets : 1;
    const next = Math.min(maxSeats, Math.max(1, current + delta));
    setTicketsInput(String(next));
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!event) return;

    if (!Number.isInteger(parsedTickets) || parsedTickets < 1) {
      setError('Enter a whole number of at least 1 ticket.');
      return;
    }
    if (parsedTickets > event.seats_available) {
      setError(`Only ${event.seats_available} seats are available.`);
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const data = await bookEventTickets(event.id, parsedTickets);
      onBooked(data.booking, event);
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err.message || 'Unable to complete booking.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="booking-dialog-title"
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = '';
        }
        onClose();
      }}
      className="m-auto w-[min(92vw,28rem)] rounded-xl border border-line bg-surface p-0 text-ink shadow-xl"
    >
      {event ? (
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 id="booking-dialog-title" className="text-xl font-semibold text-ink">
                Book tickets
              </h1>
              <p className="mt-0.5 text-xs font-medium text-muted tabular-nums">
                {event.event_code}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close booking dialog"
              className="rounded-md border border-line px-2.5 py-1 text-xs font-medium text-muted hover:bg-canvas hover:text-ink"
            >
              Close
            </button>
          </div>

          <div className="mt-4 rounded-lg border border-line bg-canvas p-3.5 text-sm">
            <p className="font-display font-semibold text-ink">{event.name}</p>
            <p className="mt-1 text-xs text-muted">{event.venue}</p>
            <p className="mt-0.5 text-xs text-muted tabular-nums">
              {formatEventDate(event.event_date)}
            </p>
            <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2.5 text-xs">
              <span className="text-muted">
                Price: <strong className="text-ink tabular-nums">{formatPrice(event.ticket_price)}</strong>
              </span>
              <span className="text-muted">
                Available: <strong className="text-ink tabular-nums">{event.seats_available}</strong>
              </span>
            </div>
          </div>

          {error ? (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-danger/30 bg-danger-bg px-3 py-2 text-sm text-danger"
            >
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-4" noValidate>
            <label htmlFor="booking-ticket-count" className="block text-sm font-medium text-ink">
              Number of tickets
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => stepTickets(-1)}
                disabled={isSubmitting || parsedTickets <= 1}
                aria-label="Decrease ticket count"
                className="min-h-10 min-w-10 rounded-lg border border-line bg-canvas text-base font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-45"
              >
                -
              </button>
              <input
                id="booking-ticket-count"
                name="tickets"
                type="number"
                min={1}
                max={event.seats_available}
                step={1}
                inputMode="numeric"
                required
                autoFocus
                value={ticketsInput}
                onChange={(e) => {
                  setTicketsInput(e.target.value);
                  if (error) setError('');
                }}
                className="field-input text-center font-semibold tabular-nums"
              />
              <button
                type="button"
                onClick={() => stepTickets(1)}
                disabled={isSubmitting || parsedTickets >= event.seats_available}
                aria-label="Increase ticket count"
                className="min-h-10 min-w-10 rounded-lg border border-line bg-canvas text-base font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-45"
              >
                +
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-lg bg-canvas px-3.5 py-2.5 text-sm">
              <span className="text-muted">Total</span>
              <span className="text-base font-semibold text-ink tabular-nums">
                {formatPrice(totalEstimate)}
              </span>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                disabled={isSubmitting}
                className="min-h-10 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-canvas disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-10 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Booking...' : 'Confirm booking'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </dialog>
  );
}
