import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EMPTY_FILTERS, searchEvents } from '../api/events.api';
import EventCard from '../components/EventCard';
import EventSearchBar from '../components/EventSearchBar';
import { useAuth } from '../context/AuthContext';

export default function EventsPage() {
  const { isAdmin, logout } = useAuth();
  const [events, setEvents] = useState([]);
  const [knownCategories, setKnownCategories] = useState([]);
  const [activeFilters, setActiveFilters] = useState(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const hasActiveFilters = Object.values(activeFilters).some(
    (v) => String(v).trim() !== ''
  );

  const loadEvents = useCallback(
    async (filtersToApply) => {
      setLoading(true);
      setError('');
      try {
        const data = await searchEvents(filtersToApply);
        const list = data.events || [];
        setEvents(list);
        if (!Object.values(filtersToApply).some((v) => String(v).trim() !== '')) {
          setKnownCategories(list.map((e) => e.category).filter(Boolean));
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          return;
        }
        setError(err.message || 'Could not load upcoming events.');
      } finally {
        setLoading(false);
      }
    },
    [logout]
  );

  useEffect(() => {
    loadEvents(activeFilters);
  }, [activeFilters, loadEvents]);

  function handleApplyFilters(nextFilters) {
    setActiveFilters({ ...nextFilters });
  }

  function handleClearFilters() {
    setActiveFilters({ ...EMPTY_FILTERS });
  }

  return (
    <section aria-labelledby="events-heading">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 id="events-heading" className="text-2xl font-bold text-ink sm:text-3xl">
            Upcoming events
          </h1>
          <p className="mt-1 text-sm text-muted">
            {loading
              ? 'Loading schedule...'
              : `${events.length} ${events.length === 1 ? 'event' : 'events'}${
                  hasActiveFilters ? ' matching your filters' : ' open for booking'
                }`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadEvents(activeFilters)}
          disabled={loading}
          className="rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <EventSearchBar
        filters={activeFilters}
        onApply={handleApplyFilters}
        onClear={handleClearFilters}
        hasActiveFilters={hasActiveFilters}
        categories={knownCategories}
        disabled={loading}
      />

      {error ? (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadEvents(activeFilters)}
            className="rounded-md border border-danger/40 px-3 py-1 text-xs font-semibold hover:bg-surface"
          >
            Try again
          </button>
        </div>
      ) : null}

      {loading ? (
        <div
          aria-busy="true"
          aria-label="Loading upcoming events"
          className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-xl border border-line bg-surface p-5"
            />
          ))}
        </div>
      ) : null}

      {!loading && !error && events.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface p-8 text-center">
          <h2 className="text-lg font-semibold text-ink">
            {hasActiveFilters ? 'No events match these filters' : 'No upcoming events yet'}
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            {hasActiveFilters
              ? 'Try widening your date or price range, or clear the filters to see all upcoming events.'
              : 'Check back soon for new shows, conferences, and matches.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-4 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg hover:bg-accent-hover"
            >
              Clear filters
            </button>
          ) : isAdmin ? (
            <Link
              to="/admin"
              className="mt-4 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg hover:bg-accent-hover"
            >
              Add an event
            </Link>
          ) : null}
        </div>
      ) : null}

      {!loading && !error && events.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
