// Creates a demo user with sample readings for the previous and current month.
const bcrypt = require('bcrypt');
const { assertConfig, config } = require('../config');
const { todayInTimeZone, previousMonthRange } = require('../utils/dates');
const { SLOT_KEYS } = require('../constants');

const DEMO = { name: 'Demo Patient', email: 'demo@sweety.app', password: 'Demo@1234' };

// Small deterministic pseudo-random generator so the seed is repeatable.
function makeRng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function* eachDate(from, to) {
  const [fy, fm, fd] = from.split('-').map(Number);
  const [ty, tm, td] = to.split('-').map(Number);
  const end = Date.UTC(ty, tm - 1, td);
  for (let t = Date.UTC(fy, fm - 1, fd); t <= end; t += 86400000) {
    yield new Date(t).toISOString().slice(0, 10);
  }
}

async function seed() {
  assertConfig();
  const { pool } = require('./pool');
  const today = todayInTimeZone(config.timeZone);
  const start = previousMonthRange(today).from;
  const rand = makeRng(42);

  const hash = await bcrypt.hash(DEMO.password, config.bcryptRounds);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
     RETURNING id`,
    [DEMO.name, DEMO.email, hash]
  );
  const userId = rows[0].id;
  await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);

  // Typical glucose level per slot (mg/dl) plus some variation.
  const base = { morning: 105, after_breakfast: 150, after_lunch: 145, after_dinner: 140 };
  let inserted = 0;
  for (const date of eachDate(start, today)) {
    for (const slot of SLOT_KEYS) {
      if (rand() < 0.15) continue; // skip some readings so days are not always complete
      const value = Math.round(base[slot] + (rand() - 0.5) * 60);
      await pool.query(
        'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)',
        [userId, date, slot, value]
      );
      inserted += 1;
    }
  }

  console.log(`Seeded ${inserted} readings for ${DEMO.email} (${start} to ${today}).`);
  console.log(`Log in with  email: ${DEMO.email}   password: ${DEMO.password}`);
  await pool.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
