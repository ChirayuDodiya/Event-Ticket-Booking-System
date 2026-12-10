const pool = require('../db/pool');
const AppError = require('../utils/appError');
const {
  validateUuid,
  validateEventInput,
  validateEventUpdateInput,
  validateEventSearchQuery,
} = require('../validators/events.validator');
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

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

/**
 * Searches upcoming events by name, venue, category, date range, and/or price range.
 */
async function searchEvents(query, db = pool) {
  const filters = validateEventSearchQuery(query);
  const conditions = ['event_date > NOW()'];
  const params = [];

  const addCondition = (clauseBuilder, value) => {
    params.push(value);
    conditions.push(clauseBuilder(`$${params.length}`));
  };

  if (filters.name) {
    addCondition((p) => `name ILIKE ${p} ESCAPE '\\'`, `%${escapeLike(filters.name)}%`);
  }
  if (filters.venue) {
    addCondition((p) => `venue ILIKE ${p} ESCAPE '\\'`, `%${escapeLike(filters.venue)}%`);
  }
  if (filters.category) {
    addCondition((p) => `LOWER(category) = LOWER(${p})`, filters.category);
  }
  if (filters.startDate) {
    addCondition((p) => `event_date >= ${p}`, filters.startDate);
  }
  if (filters.endDate) {
    addCondition((p) => `event_date <= ${p}`, filters.endDate);
  }
  if (filters.minPrice !== undefined) {
    addCondition((p) => `ticket_price >= ${p}`, filters.minPrice);
  }
  if (filters.maxPrice !== undefined) {
    addCondition((p) => `ticket_price <= ${p}`, filters.maxPrice);
  }

  const { rows } = await db.query(
    `SELECT ${EVENT_COLUMNS}
     FROM events
     WHERE ${conditions.join(' AND ')}
     ORDER BY event_date ASC`,
    params
  );
  return rows.map(serializeEvent);
}

/**
 * Updates an event by ID. Rejects duplicate event codes with 409.
 */
async function updateEvent(id, payload, db = pool) {
  validateUuid(id, 'event id');
  const updates = validateEventUpdateInput(payload);

  const entries = Object.entries(updates);
  const setClauses = entries.map(([col], idx) => `${col} = $${idx + 1}`);
  setClauses.push('updated_at = NOW()');
  const params = [...entries.map(([, value]) => value), id];

  try {
    const { rows } = await db.query(
      `UPDATE events
       SET ${setClauses.join(', ')}
       WHERE id = $${params.length}
       RETURNING ${EVENT_COLUMNS}`,
      params
    );
    if (rows.length === 0) {
      throw new AppError('Event not found', 404);
    }
    return serializeEvent(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError('Event code already exists', 409);
    }
    throw err;
  }
}

/**
 * Deletes an event by ID.
 */
async function deleteEvent(id, db = pool) {
  validateUuid(id, 'event id');

  const { rows } = await db.query(
    'DELETE FROM events WHERE id = $1 RETURNING id',
    [id]
  );
  if (rows.length === 0) {
    throw new AppError('Event not found', 404);
  }
  return { id: rows[0].id, message: 'Event deleted successfully' };
}

module.exports = {
  createEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  EVENT_COLUMNS,
};
