const AppError = require('../utils/appError');
const { validateUuid } = require('./events.validator');

function requirePositiveWholeNumber(value, fieldLabel) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new AppError(`${fieldLabel} must be a whole number of at least 1`, 400);
  }
  return value;
}

/**
 * Validates payload for POST /api/events/:id/book.
 */
function validateBookTicketsInput(payload = {}) {
  return {
    tickets: requirePositiveWholeNumber(payload.tickets, 'tickets'),
  };
}

/**
 * Validates payload for POST /api/events/:id/add-seats.
 */
function validateAddSeatsInput(payload = {}) {
  return {
    seats: requirePositiveWholeNumber(payload.seats, 'seats'),
  };
}

module.exports = {
  validateUuid,
  validateBookTicketsInput,
  validateAddSeatsInput,
};
