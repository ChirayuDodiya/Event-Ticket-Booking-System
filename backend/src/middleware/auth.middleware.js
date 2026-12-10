const jwt = require('jsonwebtoken');
const AppError = require('../utils/appError');

/**
 * Verifies the Bearer JWT from the Authorization header and populates req.user.
 */
function authenticate(req, _res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError('Authentication required', 401));
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return next(new Error('JWT_SECRET environment variable is required'));
  }

  const token = header.slice(7).trim();
  if (!token) {
    return next(new AppError('Authentication required', 401));
  }

  try {
    const payload = jwt.verify(token, secret);
    req.user = { id: payload.sub, email: payload.email, role: payload.role };
    return next();
  } catch {
    return next(new AppError('Invalid or expired token', 401));
  }
}

/**
 * Restricts route access to users with the admin role.
 */
function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError('Admin access required', 403));
  }
  return next();
}

module.exports = { authenticate, requireAdmin };
