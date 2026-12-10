const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const AppError = require('../utils/appError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required');
  }

  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    secret,
    { expiresIn: '24h' }
  );
}

/**
 * Registers a standard user account and returns a signed JWT with sanitized user fields.
 */
async function registerUser({ name, email, password } = {}, db = pool) {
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

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const { rows } = await db.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'user')
       RETURNING id, name, email, role, created_at`,
      [cleanName, cleanEmail, passwordHash]
    );
    const user = rows[0];
    return { token: signToken(user), user };
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError('Email is already registered', 409);
    }
    throw err;
  }
}

/**
 * Authenticates an existing user by email and password and returns a signed JWT.
 */
async function loginUser({ email, password } = {}, db = pool) {
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!cleanEmail || typeof password !== 'string' || !password) {
    throw new AppError('Email and password are required', 400);
  }

  const { rows } = await db.query(
    `SELECT id, name, email, password_hash, role, created_at
     FROM users
     WHERE LOWER(email) = $1`,
    [cleanEmail]
  );

  const record = rows[0];
  if (!record || !(await bcrypt.compare(password, record.password_hash))) {
    throw new AppError('Invalid email or password', 401);
  }

  const { password_hash: _omitted, ...user } = record;
  return { token: signToken(user), user };
}

module.exports = { registerUser, loginUser };
