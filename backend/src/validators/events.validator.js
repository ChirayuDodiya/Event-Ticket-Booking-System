const AppError = require('../utils/appError');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validateUuid(value, label = 'id') {
  if (typeof value !== 'string' || !UUID_RE.test(value)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return value;
}

function requireText(value, fieldLabel) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) {
    throw new AppError(`${fieldLabel} is required`, 400);
  }
  return trimmed;
}

function parseRequiredDate(raw, fieldLabel) {
  const parsedDate = raw ? new Date(raw) : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
    throw new AppError(`A valid ${fieldLabel} is required`, 400);
  }
  return parsedDate.toISOString();
}

function parseNonNegativeWholeNumber(raw, fieldLabel) {
  const value = typeof raw === 'number' ? raw : Number.NaN;
  if (!Number.isInteger(value) || value < 0) {
    throw new AppError(`${fieldLabel} must be a non-negative whole number`, 400);
  }
  return value;
}

function parseNonNegativeNumber(raw, fieldLabel) {
  const value =
    raw === '' || raw === null || typeof raw === 'boolean'
      ? Number.NaN
      : Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    throw new AppError(`${fieldLabel} must be a non-negative number`, 400);
  }
  return value;
}

function parseOptionalText(value) {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed || undefined;
}

function parseOptionalDate(raw, fieldLabel, endOfDay = false) {
  const trimmed = parseOptionalText(raw);
  if (!trimmed) {
    return undefined;
  }
  const normalized =
    endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
      ? `${trimmed}T23:59:59.999Z`
      : trimmed;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(`Invalid ${fieldLabel}`, 400);
  }
  return parsed;
}

/**
 * Validates and normalizes event creation payload.
 */
function validateEventInput(payload = {}) {
  return {
    eventCode: requireText(payload.event_code, 'Event code'),
    name: requireText(payload.name, 'Name'),
    venue: requireText(payload.venue, 'Venue'),
    category: requireText(payload.category, 'Category'),
    eventDate: parseRequiredDate(payload.event_date, 'event_date'),
    ticketPrice: parseNonNegativeNumber(payload.ticket_price, 'ticket_price'),
    seatsAvailable: parseNonNegativeWholeNumber(payload.seats_available, 'seats_available'),
  };
}

const UPDATE_FIELD_VALIDATORS = {
  event_code: (v) => requireText(v, 'Event code'),
  name: (v) => requireText(v, 'Name'),
  venue: (v) => requireText(v, 'Venue'),
  category: (v) => requireText(v, 'Category'),
  event_date: (v) => parseRequiredDate(v, 'event_date'),
  ticket_price: (v) => parseNonNegativeNumber(v, 'ticket_price'),
  seats_available: (v) => parseNonNegativeWholeNumber(v, 'seats_available'),
};

/**
 * Validates partial or full event update payloads and returns DB-column updates.
 */
function validateEventUpdateInput(payload = {}) {
  const updates = {};

  for (const [field, validate] of Object.entries(UPDATE_FIELD_VALIDATORS)) {
    if (Object.prototype.hasOwnProperty.call(payload, field) && payload[field] !== undefined) {
      updates[field] = validate(payload[field]);
    }
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('At least one event field is required for update', 400);
  }

  return updates;
}

/**
 * Validates and normalizes query filters for GET /api/events/search.
 */
function validateEventSearchQuery(query = {}) {
  const name = parseOptionalText(query.name);
  const venue = parseOptionalText(query.venue);
  const category = parseOptionalText(query.category);

  const startDate = parseOptionalDate(query.start_date, 'start_date', false);
  const endDate = parseOptionalDate(query.end_date, 'end_date', true);
  if (startDate && endDate && startDate > endDate) {
    throw new AppError('start_date must be before or equal to end_date', 400);
  }

  const minPrice =
    query.min_price !== undefined && query.min_price !== ''
      ? parseNonNegativeNumber(query.min_price, 'min_price')
      : undefined;
  const maxPrice =
    query.max_price !== undefined && query.max_price !== ''
      ? parseNonNegativeNumber(query.max_price, 'max_price')
      : undefined;
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new AppError('min_price cannot exceed max_price', 400);
  }

  return {
    name,
    venue,
    category,
    startDate: startDate ? startDate.toISOString() : undefined,
    endDate: endDate ? endDate.toISOString() : undefined,
    minPrice,
    maxPrice,
  };
}

module.exports = {
  validateUuid,
  validateEventInput,
  validateEventUpdateInput,
  validateEventSearchQuery,
  requireText,
};
