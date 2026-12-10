import { useEffect, useState } from 'react';
import { toDateTimeLocalValue } from '../utils/formatters';

const EMPTY_FORM = {
  event_code: '',
  name: '',
  venue: '',
  category: 'concert',
  event_date: '',
  ticket_price: '',
  seats_available: '',
};

function toFormState(event) {
  if (!event) return EMPTY_FORM;
  return {
    event_code: event.event_code ?? '',
    name: event.name ?? '',
    venue: event.venue ?? '',
    category: event.category ?? 'concert',
    event_date: toDateTimeLocalValue(event.event_date),
    ticket_price: String(event.ticket_price ?? ''),
    seats_available: String(event.seats_available ?? ''),
  };
}

/**
 * Reusable Admin form for creating or updating an event.
 */
export default function AdminEventForm({ editingEvent, onSave, onCancelEdit, isSubmitting }) {
  const [form, setForm] = useState(() => toFormState(editingEvent));
  const [error, setError] = useState('');
  const isEditing = Boolean(editingEvent);

  useEffect(() => {
    setForm(toFormState(editingEvent));
    setError('');
  }, [editingEvent]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const eventCode = form.event_code.trim();
    const name = form.name.trim();
    const venue = form.venue.trim();
    const category = form.category.trim();
    const parsedDate = form.event_date ? new Date(form.event_date) : null;
    const ticketPrice = Number(form.ticket_price);
    const seatsAvailable = Number(form.seats_available);

    if (!eventCode || !name || !venue || !category) {
      setError('Event code, name, venue, and category are required.');
      return;
    }
    if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
      setError('Enter a valid event date and time.');
      return;
    }
    if (form.ticket_price === '' || !Number.isFinite(ticketPrice) || ticketPrice < 0) {
      setError('Ticket price must be 0 or greater.');
      return;
    }
    if (form.seats_available === '' || !Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
      setError('Seats available must be a whole number of 0 or greater.');
      return;
    }

    try {
      await onSave({
        event_code: eventCode,
        name,
        venue,
        category,
        event_date: parsedDate.toISOString(),
        ticket_price: ticketPrice,
        seats_available: seatsAvailable,
      });
      if (!isEditing) {
        setForm(EMPTY_FORM);
      }
    } catch (err) {
      setError(err.message || 'Unable to save event.');
    }
  }

  const inputClass =
    'w-full min-h-10 rounded-lg border border-[var(--theme-input-border)] bg-surface px-3 py-1.5 text-sm text-ink hover:border-[var(--theme-input-border-hover)]';

  return (
    <section
      aria-labelledby="admin-event-form-title"
      className="mb-8 rounded-xl border border-line bg-surface p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="admin-event-form-title" className="text-xl font-semibold text-ink">
            {isEditing ? `Edit event: ${editingEvent.name}` : 'Add new event'}
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            {isEditing
              ? 'Update details below and save changes.'
              : 'All fields are required. Event codes must be unique.'}
          </p>
        </div>

        {isEditing ? (
          <button
            type="button"
            onClick={onCancelEdit}
            className="rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface"
          >
            Cancel edit
          </button>
        ) : null}
      </div>

      {error ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-danger/30 bg-danger-bg px-3.5 py-2.5 text-sm text-danger"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4" noValidate>
        <div>
          <label htmlFor="admin-event-code" className="mb-1 block text-xs font-medium text-muted">
            Event code
          </label>
          <input
            id="admin-event-code"
            name="event_code"
            type="text"
            required
            value={form.event_code}
            onChange={(e) => updateField('event_code', e.target.value)}
            placeholder="EVT-101"
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="admin-event-name" className="mb-1 block text-xs font-medium text-muted">
            Event name
          </label>
          <input
            id="admin-event-name"
            name="name"
            type="text"
            required
            value={form.name}
            onChange={(e) => updateField('name', e.target.value)}
            placeholder="Midnight Synthwave Live"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="admin-event-category" className="mb-1 block text-xs font-medium text-muted">
            Category
          </label>
          <input
            id="admin-event-category"
            name="category"
            type="text"
            list="admin-category-options"
            required
            value={form.category}
            onChange={(e) => updateField('category', e.target.value)}
            className={inputClass}
          />
          <datalist id="admin-category-options">
            <option value="concert" />
            <option value="conference" />
            <option value="sports" />
            <option value="theatre" />
          </datalist>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="admin-event-venue" className="mb-1 block text-xs font-medium text-muted">
            Venue
          </label>
          <input
            id="admin-event-venue"
            name="venue"
            type="text"
            required
            value={form.venue}
            onChange={(e) => updateField('venue', e.target.value)}
            placeholder="Grand Civic Arena"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="admin-event-date" className="mb-1 block text-xs font-medium text-muted">
            Date &amp; time
          </label>
          <input
            id="admin-event-date"
            name="event_date"
            type="datetime-local"
            required
            value={form.event_date}
            onChange={(e) => updateField('event_date', e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="admin-ticket-price" className="mb-1 block text-xs font-medium text-muted">
              Price (₹)
            </label>
            <input
              id="admin-ticket-price"
              name="ticket_price"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              required
              value={form.ticket_price}
              onChange={(e) => updateField('ticket_price', e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="admin-seats-available" className="mb-1 block text-xs font-medium text-muted">
              Seats
            </label>
            <input
              id="admin-seats-available"
              name="seats_available"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              required
              value={form.seats_available}
              onChange={(e) => updateField('seats_available', e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
        </div>

        <div className="flex items-end sm:col-span-2 lg:col-span-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-10 rounded-lg bg-accent px-5 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting
              ? isEditing
                ? 'Saving changes...'
                : 'Adding event...'
              : isEditing
                ? 'Save changes'
                : 'Add event'}
          </button>
        </div>
      </form>
    </section>
  );
}
