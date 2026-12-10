/**
 * Strips sensitive fields from a user record before sending in responses.
 */
function serializeUser(row) {
  const { password_hash: _omitted, ...user } = row;
  return user;
}

module.exports = { serializeUser };
