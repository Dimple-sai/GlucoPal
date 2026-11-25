const fs = require('fs');
const path = require('path');
const { assertConfig } = require('../config');

async function migrate(databaseUrl) {
  assertConfig();
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: databaseUrl || require('../config').config.databaseUrl });
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
  await pool.end();
}

if (require.main === module) {
  migrate()
    .then(() => console.log('Database schema is up to date.'))
    .catch((err) => {
      console.error('Migration failed:', err.message);
      process.exit(1);
    });
}

module.exports = { migrate };
