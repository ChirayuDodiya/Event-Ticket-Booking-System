const AppError = require('../utils/appError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

/**
 * Validates and normalizes user registration input.
 */
function validateRegisterInput({ name, email, password } = {}) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!cleanName) {
    throw new AppError('Name is required', 400);
  }
  if (!EMAIL_RE.test(cleanEmail)) {
    throw new AppError('A valid email is required', 400);
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new AppError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`, 400);
  }

  return { name: cleanName, email: cleanEmail, password };
}

/**
 * Validates and normalizes login credentials.
 */
function validateLoginInput({ email, password } = {}) {
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!cleanEmail || typeof password !== 'string' || !password) {
    throw new AppError('Email and password are required', 400);
  }

  return { email: cleanEmail, password };
}

module.exports = { validateRegisterInput, validateLoginInput };
