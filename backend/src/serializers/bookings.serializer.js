/**
 * Formats a booking database row for JSON responses.
 */
function serializeBooking(row) {
  return {
    ...row,
    total_price: Number(row.total_price),
  };
}

module.exports = { serializeBooking };
