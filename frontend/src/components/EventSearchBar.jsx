import { useEffect, useState } from 'react';
import { EMPTY_FILTERS } from '../api/events.api';
import { formatCategory } from '../utils/formatters';

const DEFAULT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

function validateFilters(filters) {
  if (filters.start_date && filters.end_date && filters.start_date > filters.end_date) {
    return 'Start date must be before or equal to end date.';
  }
  const hasMin = filters.min_price !== '';
  const hasMax = filters.max_price !== '';
  const minVal = hasMin ? Number(filters.min_price) : null;
  const maxVal = hasMax ? Number(filters.max_price) : null;

  if ((hasMin && minVal < 0) || (hasMax && maxVal < 0)) {
    return 'Price filters cannot be negative.';
  }
  if (hasMin && hasMax && minVal > maxVal) {
    return 'Min price cannot exceed max price.';
  }
  return '';
}

/**
 * Search and filter panel mapped directly to GET /api/events/search parameters.
 */
export default function EventSearchBar({
  filters,
  onApply,
  onClear,
  hasActiveFilters,
  categories = [],
  disabled = false,
}) {
  const [draft, setDraft] = useState(filters);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    setDraft(filters);
  }, [filters]);

  const categoryOptions = Array.from(
    new Set([
      ...DEFAULT_CATEGORIES,
      ...categories.map((c) => String(c).trim().toLowerCase()).filter(Boolean),
    ])
  ).sort();

  function updateField(key, value) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (validationError) {
      setValidationError('');
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const msg = validateFilters(draft);
    if (msg) {
      setValidationError(msg);
      return;
    }
    setValidationError('');
    onApply(draft);
  }

  function handleClear() {
    setDraft(EMPTY_FILTERS);
    setValidationError('');
    onClear();
  }

  const inputClass =
    'w-full min-h-10 rounded-lg border border-[var(--theme-input-border)] bg-surface px-3 py-1.5 text-sm text-ink placeholder:text-muted hover:border-[var(--theme-input-border-hover)]';

  return (
    <search className="mb-6 block rounded-xl border border-line bg-surface p-4">
      <form onSubmit={handleSubmit} aria-label="Search and filter upcoming events">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label htmlFor="filter-name" className="mb-1 block text-xs font-medium text-muted">
              Event name
            </label>
            <input
              id="filter-name"
              name="name"
              type="search"
              value={draft.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="Concert, summit..."
              enterKeyHint="search"
              spellCheck={false}
              autoCorrect="off"
              className={inputClass}
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-venue" className="mb-1 block text-xs font-medium text-muted">
              Venue
            </label>
            <input
              id="filter-venue"
              name="venue"
              type="search"
              value={draft.venue}
              onChange={(e) => updateField('venue', e.target.value)}
              placeholder="Arena, hall..."
              enterKeyHint="search"
              spellCheck={false}
              autoCorrect="off"
              className={inputClass}
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-category" className="mb-1 block text-xs font-medium text-muted">
              Category
            </label>
            <select
              id="filter-category"
              name="category"
              value={draft.category}
              onChange={(e) => updateField('category', e.target.value)}
              className={inputClass}
            >
              <option value="">All categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {formatCategory(cat)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-start-date" className="mb-1 block text-xs font-medium text-muted">
              From date
            </label>
            <input
              id="filter-start-date"
              name="start_date"
              type="date"
              value={draft.start_date}
              onChange={(e) => updateField('start_date', e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="filter-end-date" className="mb-1 block text-xs font-medium text-muted">
              To date
            </label>
            <input
              id="filter-end-date"
              name="end_date"
              type="date"
              value={draft.end_date}
              onChange={(e) => updateField('end_date', e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="filter-min-price" className="mb-1 block text-xs font-medium text-muted">
              Min price (₹)
            </label>
            <input
              id="filter-min-price"
              name="min_price"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={draft.min_price}
              onChange={(e) => updateField('min_price', e.target.value)}
              placeholder="0"
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="filter-max-price" className="mb-1 block text-xs font-medium text-muted">
              Max price (₹)
            </label>
            <input
              id="filter-max-price"
              name="max_price"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={draft.max_price}
              onChange={(e) => updateField('max_price', e.target.value)}
              placeholder="Any"
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div className="flex items-end gap-2 sm:col-span-2">
            <button
              type="submit"
              disabled={disabled}
              className="min-h-10 flex-1 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              Apply filters
            </button>
            {hasActiveFilters || Object.values(draft).some((v) => String(v).trim() !== '') ? (
              <button
                type="button"
                onClick={handleClear}
                disabled={disabled}
                className="min-h-10 rounded-lg border border-line bg-canvas px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60"
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>

        {validationError ? (
          <p role="alert" className="mt-3 text-sm text-danger">
            {validationError}
          </p>
        ) : null}
      </form>
    </search>
  );
}
