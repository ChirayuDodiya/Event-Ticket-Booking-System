const pool = require('../db/pool');
const AppError = require('../utils/appError');
const { validateEventInput } = require('../validators/events.validator');
const { serializeEvent } = require('../serializers/events.serializer');

const EVENT_COLUMNS = `
  id, event_code, name, venue, category,
  event_date, ticket_price, seats_available,
  created_at, updated_at
`;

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
  EVENT_COLUMNS,
};
