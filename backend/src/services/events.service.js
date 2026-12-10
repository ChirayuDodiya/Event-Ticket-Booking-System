const pool = require('../db/pool');
const AppError = require('../utils/appError');

const EVENT_COLUMNS = `
  id, event_code, name, venue, category,
  event_date, ticket_price, seats_available,
  created_at, updated_at
`;

function serializeEvent(row) {
  return {
    ...row,
    ticket_price: Number(row.ticket_price),
  };
}

function requireText(value, fieldLabel) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) {
    throw new AppError(`${fieldLabel} is required`, 400);
  }
  return trimmed;
}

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

/**
 * Creates a new event. Rejects duplicate event codes with 409.
 */
async function createEvent(payload, db = pool) {
  const data = validateEventInput(payload);

  try {
    const { rows } = await db.query(
      `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, seats_available)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING ${EVENT_COLUMNS}`,
      [
        data.eventCode,
        data.name,
        data.venue,
        data.category,
        data.eventDate,
        data.ticketPrice,
        data.seatsAvailable,
      ]
    );
    return serializeEvent(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError('Event code already exists', 409);
    }
    throw err;
  }
}

/**
 * Lists all upcoming events sorted soonest first.
 */
async function listUpcomingEvents(db = pool) {
  const { rows } = await db.query(
    `SELECT ${EVENT_COLUMNS}
     FROM events
     WHERE event_date > NOW()
     ORDER BY event_date ASC`
  );
  return rows.map(serializeEvent);
}

module.exports = {
  createEvent,
  listUpcomingEvents,
  serializeEvent,
  validateEventInput,
  EVENT_COLUMNS,
};
