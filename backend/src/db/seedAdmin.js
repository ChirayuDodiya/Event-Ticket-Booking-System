const bcrypt = require('bcryptjs');
const pool = require('./pool');
const { validateRegisterInput } = require('../validators/auth.validator');
const { serializeUser } = require('../serializers/auth.serializer');

/**
 * Creates or updates an admin user account idempotently.
 */
async function seedAdmin({ name, email, password } = {}, db = pool) {
  const clean = validateRegisterInput({ name, email, password });
  const passwordHash = await bcrypt.hash(clean.password, 10);

  const { rows } = await db.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (LOWER(email))
     DO UPDATE SET
       name = EXCLUDED.name,
       password_hash = EXCLUDED.password_hash,
       role = 'admin'
     RETURNING id, name, email, role, created_at`,
    [clean.name, clean.email, passwordHash]
  );

  return serializeUser(rows[0]);
}

if (require.main === module) {
  const email = process.argv[2] || process.env.ADMIN_EMAIL;
  const password = process.argv[3] || process.env.ADMIN_PASSWORD;
  const name = process.argv[4] || process.env.ADMIN_NAME || 'Admin';

  seedAdmin({ name, email, password })
    .then(async (user) => {
      console.log(`Admin account ready: ${user.email} (id: ${user.id})`);
      await pool.end();
    })
    .catch(async (err) => {
      console.error('Failed to seed admin:', err.message);
      await pool.end();
      process.exit(1);
    });
}

module.exports = { seedAdmin };
