const { Pool, types } = require('pg');
const { config } = require('../config');

// Return DATE columns as plain "YYYY-MM-DD" strings (no time zone shifting).
types.setTypeParser(1082, (v) => v);

const pool = new Pool({ connectionString: config.databaseUrl });

module.exports = { pool, query: (text, params) => pool.query(text, params) };
