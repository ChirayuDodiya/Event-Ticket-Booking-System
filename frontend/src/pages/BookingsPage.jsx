import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBooking, fetchMyBookings } from '../api/bookings.api';
import CategoryBadge from '../components/CategoryBadge';
import { useAuth } from '../context/AuthContext';
import { formatEventDate, formatPrice, getCategoryStyle, getEventDateParts } from '../utils/formatters';

function getBookingStatusBadge(booking, hasStarted) {
  if (booking.status === 'cancelled') {
    return {
      text: 'Cancelled',
      className: 'border border-line bg-canvas text-muted',
    };
  }
  if (hasStarted) {
    return {
      text: 'Completed',
      className: 'border border-line bg-canvas text-muted',
    };
  }
  return {
    text: 'Confirmed',
    className: 'border border-ok/30 bg-emerald-500/10 text-ok',
  };
}

export default function BookingsPage() {
  const { logout } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchMyBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message || 'Could not load your bookings.');
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  async function handleConfirmCancel(booking) {
    setError('');
    setNotice('');
    setCancellingId(booking.id);
    try {
      const data = await cancelBooking(booking.id);
      const updated = data.booking;
      setBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id ? { ...item, status: updated.status } : item
        )
      );
      setConfirmingId(null);
      setNotice(`Cancelled booking for ${booking.event_name}.`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message || 'Unable to cancel this booking.');
      setConfirmingId(null);
    } finally {
      setCancellingId(null);
    }
  }

  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const activeUpcomingCount = confirmedBookings.filter(
    (b) => Date.parse(b.event_date) > Date.now()
  ).length;
  const totalConfirmedTickets = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
  const totalConfirmedSpend = confirmedBookings.reduce((sum, b) => sum + b.total_price, 0);

  return (
    <section aria-labelledby="bookings-heading">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 id="bookings-heading" className="text-2xl font-bold text-ink sm:text-3xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-muted">
            {loading
              ? 'Loading your passes...'
              : `${bookings.length} ${bookings.length === 1 ? 'booking' : 'bookings'} on record`}
          </p>
        </div>

        <button
          type="button"
          onClick={loadBookings}
          disabled={loading}
          className="rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {!loading && bookings.length > 0 ? (
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-surface px-4 py-3">
            <span className="text-xs text-muted">Upcoming active passes</span>
            <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">
              {activeUpcomingCount}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface px-4 py-3">
            <span className="text-xs text-muted">Confirmed tickets</span>
            <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">
              {totalConfirmedTickets}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface px-4 py-3">
            <span className="text-xs text-muted">Confirmed spend</span>
            <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">
              {formatPrice(totalConfirmedSpend)}
            </p>
          </div>
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-ok/30 bg-emerald-500/10 px-4 py-3 text-sm text-ok"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-xs font-medium hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={loadBookings}
            className="rounded-md border border-danger/40 px-3 py-1 text-xs font-semibold hover:bg-surface"
          >
            Try again
          </button>
        </div>
      ) : null}

      {loading ? (
        <div
          aria-busy="true"
          aria-label="Loading your bookings"
          className="grid grid-cols-1 gap-5 md:grid-cols-2"
        >
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-52 animate-pulse rounded-xl border border-line bg-surface p-5"
            />
          ))}
        </div>
      ) : null}

      {!loading && !error && bookings.length === 0 ? (
        <div className="ticket-card rounded-xl border border-line bg-surface p-8 text-center">
          <h2 className="text-lg font-semibold text-ink">No bookings yet</h2>
          <p className="mt-1.5 text-sm text-muted">
            Reserve tickets from the upcoming events schedule to see your passes here.
          </p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg hover:bg-accent-hover"
          >
            Browse upcoming events
          </Link>
        </div>
      ) : null}

      {!loading && !error && bookings.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {bookings.map((booking) => {
            const eventTs = Date.parse(booking.event_date);
            const hasStarted = !Number.isNaN(eventTs) && eventTs <= Date.now();
            const canCancel = booking.status === 'confirmed' && !hasStarted;
            const badge = getBookingStatusBadge(booking, hasStarted);
            const categoryStyle = getCategoryStyle(booking.category);
            const dateParts = getEventDateParts(booking.event_date);
            const isConfirming = confirmingId === booking.id;
            const isCancelling = cancellingId === booking.id;
            const isMutedPass = booking.status === 'cancelled' || hasStarted;

            return (
              <article
                key={booking.id}
                className={`ticket-card flex flex-col justify-between overflow-hidden rounded-xl border border-line bg-surface ${
                  isMutedPass ? 'opacity-85' : ''
                }`}
              >
                <div
                  className={`h-1 w-full ${
                    booking.status === 'cancelled' ? 'bg-line' : categoryStyle.bar
                  }`}
                  aria-hidden="true"
                />

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CategoryBadge category={booking.category} />
                        <span className="text-xs font-medium text-muted tabular-nums">
                          {booking.event_code}
                        </span>
                      </div>

                      <span className={`rounded-md px-2.5 py-0.5 text-xs font-medium ${badge.className}`}>
                        {badge.text}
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
                          {booking.event_name}
                        </h2>
                        <p className="mt-1 text-sm text-muted">{booking.venue}</p>
                        <p className="mt-0.5 text-xs text-muted tabular-nums">
                          {dateParts.weekdayTime}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-muted tabular-nums">
                      Booked {formatEventDate(booking.booked_at)}
                    </p>
                  </div>

                  <div className="ticket-perforation mt-5 flex flex-wrap items-center justify-between gap-3 pt-4">
                    <div className="flex items-baseline gap-5">
                      <div>
                        <span className="block text-xs text-muted">Tickets</span>
                        <span className="font-display text-lg font-bold text-ink tabular-nums">
                          {booking.tickets}
                        </span>
                      </div>
                      <div>
                        <span className="block text-xs text-muted">Total paid</span>
                        <span className="font-display text-lg font-bold text-ink tabular-nums">
                          {formatPrice(booking.total_price)}
                        </span>
                      </div>
                    </div>

                    {canCancel ? (
                      isConfirming ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmingId(null)}
                            disabled={isCancelling}
                            autoFocus
                            className="min-h-9 rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface disabled:opacity-50"
                          >
                            Keep
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmCancel(booking)}
                            disabled={isCancelling}
                            className="min-h-9 rounded-lg border border-danger/40 bg-danger-bg px-3 py-1.5 text-xs font-semibold text-danger hover:opacity-90 disabled:opacity-60"
                          >
                            {isCancelling ? 'Cancelling...' : 'Confirm cancel'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmingId(booking.id)}
                          aria-label={`Cancel booking for ${booking.event_name}`}
                          className="min-h-9 rounded-lg border border-danger/40 bg-danger-bg px-4 py-1.5 text-sm font-medium text-danger transition-colors hover:opacity-90"
                        >
                          Cancel
                        </button>
                      )
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
