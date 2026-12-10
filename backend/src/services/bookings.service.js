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

async function withTransaction(db, work) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Books tickets for an upcoming event inside a row-locked transaction.
 */
async function bookTickets({ userId, eventId, tickets }, db = pool) {
  validateUuid(eventId, 'event id');
  const { tickets: count } = validateBookTicketsInput({ tickets });

  return withTransaction(db, async (client) => {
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

    return serializeBooking(bookingRows[0]);
  });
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

/**
 * Lists all bookings belonging to the authenticated user, newest first.
 */
async function getMyBookings(userId, db = pool) {
  const { rows } = await db.query(
    `SELECT
       b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.booked_at, b.status,
       e.event_code, e.name AS event_name, e.venue, e.category, e.event_date, e.ticket_price
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.user_id = $1
     ORDER BY b.booked_at DESC`,
    [userId]
  );
  return rows.map(serializeBooking);
}

/**
 * Cancels an upcoming confirmed booking owned by the caller and restores seats.
 */
async function cancelBooking({ userId, bookingId }, db = pool) {
  validateUuid(bookingId, 'booking id');

  return withTransaction(db, async (client) => {
    const { rows } = await client.query(
      `SELECT
         b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.booked_at, b.status,
         e.event_date
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.id = $1
       FOR UPDATE OF b, e`,
      [bookingId]
    );

    const record = rows[0];
    if (!record) {
      throw new AppError('Booking not found', 404);
    }
    if (record.user_id !== userId) {
      throw new AppError('You can only cancel your own bookings', 403);
    }
    if (record.status === 'cancelled') {
      throw new AppError('Booking is already cancelled', 400);
    }
    if (new Date(record.event_date) <= new Date()) {
      throw new AppError('Cannot cancel a booking after the event has started', 400);
    }

    const { rows: updatedRows } = await client.query(
      `UPDATE bookings
       SET status = 'cancelled'
       WHERE id = $1
       RETURNING ${BOOKING_COLUMNS}`,
      [bookingId]
    );

    await client.query(
      `UPDATE events
       SET seats_available = seats_available + $1, updated_at = NOW()
       WHERE id = $2`,
      [record.tickets, record.event_id]
    );

    return serializeBooking(updatedRows[0]);
  });
}

module.exports = {
  bookTickets,
  addSeats,
  getMyBookings,
  cancelBooking,
  BOOKING_COLUMNS,
};
