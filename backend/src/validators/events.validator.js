const AppError = require('../utils/appError');

function requireText(value, fieldLabel) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) {
    throw new AppError(`${fieldLabel} is required`, 400);
  }
  return trimmed;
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

  const rawPrice = payload.ticket_price;
  const ticketPrice =
    rawPrice === '' || rawPrice === null || typeof rawPrice === 'boolean'
      ? Number.NaN
      : Number(rawPrice);
  if (!Number.isFinite(ticketPrice) || ticketPrice < 0) {
    throw new AppError('ticket_price must be a non-negative number', 400);
  }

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

module.exports = { validateEventInput, requireText };
