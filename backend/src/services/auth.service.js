const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const AppError = require('../utils/appError');
const { validateRegisterInput, validateLoginInput } = require('../validators/auth.validator');
const { serializeUser } = require('../serializers/auth.serializer');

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
async function registerUser(payload, db = pool) {
  const { name, email, password } = validateRegisterInput(payload);
  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const { rows } = await db.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'user')
       RETURNING id, name, email, role, created_at`,
      [name, email, passwordHash]
    );
    const user = serializeUser(rows[0]);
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
async function loginUser(payload, db = pool) {
  const { email, password } = validateLoginInput(payload);

  const { rows } = await db.query(
    `SELECT id, name, email, password_hash, role, created_at
     FROM users
     WHERE LOWER(email) = $1`,
    [email]
  );

  const record = rows[0];
  if (!record || !(await bcrypt.compare(password, record.password_hash))) {
    throw new AppError('Invalid email or password', 401);
  }

  const user = serializeUser(record);
  return { token: signToken(user), user };
}

module.exports = { registerUser, loginUser };
