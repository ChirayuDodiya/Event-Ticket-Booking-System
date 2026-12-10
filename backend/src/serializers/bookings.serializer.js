/**
 * Formats a booking database row (and optional joined event columns) for JSON responses.
 */
function serializeBooking(row) {
  const booking = {
    ...row,
    total_price: Number(row.total_price),
  };

  if (row.ticket_price !== undefined) {
    booking.ticket_price = Number(row.ticket_price);
  }

  return booking;
}

module.exports = { serializeBooking };
