const AppError = require('../utils/appError');

function requireText(value, fieldLabel) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) {
    throw new AppError(`${fieldLabel} is required`, 400);
  }
  return trimmed;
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
  const eventCode = requireText(payload.event_code, 'Event code');
  const name = requireText(payload.name, 'Name');
  const venue = requireText(payload.venue, 'Venue');
  const category = requireText(payload.category, 'Category');

  const parsedDate = payload.event_date ? new Date(payload.event_date) : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
    throw new AppError('A valid event_date is required', 400);
  }

  const ticketPrice = parseNonNegativeNumber(payload.ticket_price, 'ticket_price');

  const rawSeats = payload.seats_available;
  const seatsAvailable =
    typeof rawSeats === 'number' ? rawSeats : Number.NaN;
  if (!Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
    throw new AppError('seats_available must be a non-negative whole number', 400);
  }

  return {
    eventCode,
    name,
    venue,
    category,
    eventDate: parsedDate.toISOString(),
    ticketPrice,
    seatsAvailable,
  };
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

module.exports = { validateEventInput, validateEventSearchQuery, requireText };
