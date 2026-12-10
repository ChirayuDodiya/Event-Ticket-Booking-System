const fs = require('fs');
const path = require('path');
const pool = require('./pool');

/**
 * Applies schema.sql to the configured PostgreSQL database.
 */
async function runMigration() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(sql);
}

if (require.main === module) {
  runMigration()
    .then(async () => {
      console.log('Database schema applied successfully.');
      await pool.end();
    })
    .catch(async (err) => {
      console.error('Failed to apply database schema:', err.message);
      await pool.end();
      process.exit(1);
    });
}

module.exports = { runMigration };
