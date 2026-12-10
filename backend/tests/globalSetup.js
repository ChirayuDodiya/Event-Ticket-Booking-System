require('./setupEnv');
const pool = require('../src/db/pool');
const { runMigration } = require('../src/db/migrate');

module.exports = async () => {
  await runMigration();
  await pool.end();
};
