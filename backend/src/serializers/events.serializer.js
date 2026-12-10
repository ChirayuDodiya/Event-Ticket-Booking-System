/**
 * Formats an event database row for JSON responses.
 */
function serializeEvent(row) {
  return {
    ...row,
    ticket_price: Number(row.ticket_price),
  };
}

module.exports = { serializeEvent };
