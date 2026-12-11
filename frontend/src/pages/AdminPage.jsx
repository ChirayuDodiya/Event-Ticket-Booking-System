import { useCallback, useEffect, useState } from 'react';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  fetchUpcomingEvents,
  updateEvent,
} from '../api/events.api';
import AdminEventForm from '../components/AdminEventForm';
import CategoryBadge from '../components/CategoryBadge';
import { useAuth } from '../context/AuthContext';
import { formatEventDate, formatPrice } from '../utils/formatters';

export default function AdminPage() {
  const { logout } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingEvent, setEditingEvent] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [seatInputs, setSeatInputs] = useState({});
  const [addingSeatsId, setAddingSeatsId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchUpcomingEvents();
      setEvents(data.events || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message || 'Could not load events.');
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  async function handleSaveEvent(payload) {
    setIsSaving(true);
    setNotice('');
    setError('');
    try {
      if (editingEvent) {
        const data = await updateEvent(editingEvent.id, payload);
        setNotice(`Updated "${data.event.name}".`);
        setEditingEvent(null);
      } else {
        const data = await createEvent(payload);
        setNotice(`Added "${data.event.name}".`);
      }
      await loadEvents();
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      throw err;
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAddSeats(e, event) {
    e.preventDefault();
    const raw = seatInputs[event.id];
    const seats = Number(raw);
    if (!Number.isInteger(seats) || seats < 1) {
      setError(`Enter a whole number of at least 1 seat to add to "${event.name}".`);
      return;
    }

    setError('');
    setNotice('');
    setAddingSeatsId(event.id);
    try {
      const data = await addEventSeats(event.id, seats);
      setEvents((prev) =>
        prev.map((item) => (item.id === event.id ? data.event : item))
      );
      setSeatInputs((prev) => ({ ...prev, [event.id]: '' }));
      setNotice(`Added ${seats} seats to "${event.name}".`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message || 'Could not add seats.');
    } finally {
      setAddingSeatsId(null);
    }
  }

  async function handleConfirmDelete(event) {
    setError('');
    setNotice('');
    setDeletingId(event.id);
    try {
      await deleteEvent(event.id);
      setEvents((prev) => prev.filter((item) => item.id !== event.id));
      if (editingEvent?.id === event.id) {
        setEditingEvent(null);
      }
      setConfirmDeleteId(null);
      setNotice(`Deleted "${event.name}".`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message || 'Could not delete event.');
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  }

  const totalSeats = events.reduce((sum, e) => sum + Math.max(0, e.seats_available), 0);
  const soldOutCount = events.filter((e) => e.seats_available <= 0).length;

  return (
    <section aria-labelledby="admin-heading">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 id="admin-heading" className="text-2xl font-bold text-ink sm:text-3xl">
            Admin event management
          </h1>
          <p className="mt-1 text-sm text-muted">
            Create, edit, delete upcoming events, and manage seat inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={loadEvents}
          disabled={loading}
          className="rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-canvas disabled:opacity-60"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {!loading ? (
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-surface px-4 py-3">
            <span className="text-xs text-muted">Upcoming events</span>
            <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">
              {events.length}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface px-4 py-3">
            <span className="text-xs text-muted">Total seats open</span>
            <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">
              {totalSeats.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface px-4 py-3">
            <span className="text-xs text-muted">Sold-out events</span>
            <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">
              {soldOutCount}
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
          className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            className="text-xs font-medium hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <AdminEventForm
        editingEvent={editingEvent}
        onSave={handleSaveEvent}
        onCancelEdit={() => setEditingEvent(null)}
        isSubmitting={isSaving}
      />

      <div className="ticket-card rounded-xl border border-line bg-surface p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="admin-events-caption" className="text-lg font-semibold text-ink">
            Event inventory ({events.length})
          </h2>
        </div>

        {loading ? (
          <p className="py-6 text-sm text-muted">Loading events...</p>
        ) : events.length === 0 ? (
          <p className="py-6 text-sm text-muted">
            No upcoming events yet. Use the form above to add one.
          </p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="admin-events-caption"
            className="admin-table-wrap"
          >
            <table className="admin-table w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface text-xs font-medium text-muted">
                  <th className="py-2.5 pr-3">Event</th>
                  <th className="py-2.5 pr-3">Code</th>
                  <th className="py-2.5 pr-3">Category</th>
                  <th className="py-2.5 pr-3">Date &amp; time</th>
                  <th className="py-2.5 pr-3">Price</th>
                  <th className="py-2.5 pr-3">Seats</th>
                  <th className="py-2.5 pr-3">Add seats</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => {
                  const isConfirmingDelete = confirmDeleteId === event.id;
                  const isDeleting = deletingId === event.id;
                  const isAdding = addingSeatsId === event.id;
                  const seatBadgeClass =
                    event.seats_available <= 0
                      ? 'text-danger'
                      : event.seats_available <= 5
                        ? 'text-warn'
                        : 'text-ink';

                  return (
                    <tr
                      key={event.id}
                      className="border-b border-line transition-colors hover:bg-canvas/60 last:border-b-0"
                    >
                      <th scope="row" className="py-3 pr-3 font-medium text-ink">
                        <div>{event.name}</div>
                        <div className="text-xs font-normal text-muted">{event.venue}</div>
                      </th>
                      <td data-label="Code" className="py-3 pr-3 text-muted tabular-nums">
                        {event.event_code}
                      </td>
                      <td data-label="Category" className="py-3 pr-3">
                        <CategoryBadge category={event.category} />
                      </td>
                      <td data-label="Date" className="py-3 pr-3 text-muted tabular-nums">
                        {formatEventDate(event.event_date)}
                      </td>
                      <td data-label="Price" className="py-3 pr-3 font-medium tabular-nums">
                        {formatPrice(event.ticket_price)}
                      </td>
                      <td data-label="Seats" className={`py-3 pr-3 font-semibold tabular-nums ${seatBadgeClass}`}>
                        {event.seats_available}
                      </td>
                      <td data-label="Add seats" className="py-3 pr-3">
                        <form
                          onSubmit={(e) => handleAddSeats(e, event)}
                          className="flex items-center gap-1.5"
                        >
                          <label htmlFor={`add-seats-${event.id}`} className="sr-only">
                            Seats to add for {event.name}
                          </label>
                          <input
                            id={`add-seats-${event.id}`}
                            type="number"
                            min="1"
                            step="1"
                            inputMode="numeric"
                            placeholder="+50"
                            value={seatInputs[event.id] ?? ''}
                            onChange={(e) =>
                              setSeatInputs((prev) => ({
                                ...prev,
                                [event.id]: e.target.value,
                              }))
                            }
                            className="w-20 rounded-md border border-[var(--theme-input-border)] bg-surface px-2 py-1 text-xs text-ink tabular-nums"
                          />
                          <button
                            type="submit"
                            disabled={isAdding}
                            className="rounded-md border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface disabled:opacity-50"
                          >
                            {isAdding ? 'Adding...' : 'Add'}
                          </button>
                        </form>
                      </td>
                      <td data-label="Actions" className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEvent(event);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-canvas"
                          >
                            Edit
                          </button>

                          {isConfirmingDelete ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                disabled={isDeleting}
                                className="rounded-md border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface"
                              >
                                Keep
                              </button>
                              <button
                                type="button"
                                onClick={() => handleConfirmDelete(event)}
                                disabled={isDeleting}
                                className="rounded-md border border-danger/40 bg-danger-bg px-2.5 py-1 text-xs font-semibold text-danger hover:opacity-90 disabled:opacity-60"
                              >
                                {isDeleting ? 'Deleting...' : 'Confirm delete'}
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(event.id)}
                              className="rounded-md border border-danger/40 bg-danger-bg px-2.5 py-1 text-xs font-medium text-danger hover:opacity-90"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
