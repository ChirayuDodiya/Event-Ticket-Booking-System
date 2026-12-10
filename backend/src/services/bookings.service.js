const pool = require('../db/pool');
const AppError = require('../utils/appError');
const {
  validateUuid,
  validateBookTicketsInput,
  validateAddSeatsInput,
} = require('../validators/bookings.validator');
const { serializeBooking } = require('../serializers/bookings.serializer');
const { serializeEvent } = require('../serializers/events.serializer');
const { EVENT_COLUMNS } = require('./events.service');

const BOOKING_COLUMNS = `
  id, user_id, event_id, tickets, total_price, booked_at, status
`;

/**
 * Books tickets for an upcoming event inside a row-locked transaction.
 */
async function bookTickets({ userId, eventId, tickets }, db = pool) {
  validateUuid(eventId, 'event id');
  const { tickets: count } = validateBookTicketsInput({ tickets });

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    const { rows: eventRows } = await client.query(
      `SELECT id, event_date, ticket_price, seats_available
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [eventId]
    );

    const event = eventRows[0];
    if (!event) {
      throw new AppError('Event not found', 404);
    }
    if (new Date(event.event_date) <= new Date()) {
      throw new AppError('Cannot book tickets for a past event', 400);
    }
    if (count > event.seats_available) {
      throw new AppError('Not enough seats available', 400);
    }

    await client.query(
      `UPDATE events
       SET seats_available = seats_available - $1, updated_at = NOW()
       WHERE id = $2`,
      [count, eventId]
    );

    const { rows: bookingRows } = await client.query(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
       VALUES ($1, $2, $3, ($4::numeric * $3::integer), 'confirmed')
       RETURNING ${BOOKING_COLUMNS}`,
      [userId, eventId, count, event.ticket_price]
    );

    await client.query('COMMIT');
    return serializeBooking(bookingRows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Adds seats to an existing event (Admin only).
 */
async function addSeats({ eventId, seats }, db = pool) {
  validateUuid(eventId, 'event id');
  const { seats: count } = validateAddSeatsInput({ seats });

  const { rows } = await db.query(
    `UPDATE events
     SET seats_available = seats_available + $1, updated_at = NOW()
     WHERE id = $2
     RETURNING ${EVENT_COLUMNS}`,
    [count, eventId]
  );

  if (rows.length === 0) {
    throw new AppError('Event not found', 404);
  }

  return serializeEvent(rows[0]);
}

module.exports = {
  bookTickets,
  addSeats,
  BOOKING_COLUMNS,
};
