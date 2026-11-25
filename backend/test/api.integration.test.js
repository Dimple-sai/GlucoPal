// Integration tests: need a real PostgreSQL database.
// Set TEST_DATABASE_URL (see .env.example). WARNING: the tables are wiped.
const test = require('node:test');
const assert = require('node:assert/strict');

try {
  require('dotenv').config();
} catch {
  // dotenv not installed yet; fall back to real environment variables only
}
const TEST_DB = process.env.TEST_DATABASE_URL;

if (!TEST_DB) {
  test('API integration tests', { skip: 'TEST_DATABASE_URL is not set' }, () => {});
} else {
  process.env.DATABASE_URL = TEST_DB;
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
  process.env.APP_TIMEZONE = 'UTC';

  const { migrate } = require('../src/db/migrate');
  const { pool } = require('../src/db/pool');
  const { createApp } = require('../src/app');
  const { todayInTimeZone } = require('../src/utils/dates');

  let server;
  let base;
  const today = todayInTimeZone('UTC');

  const call = async (method, path, { token, body } = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  };

  const register = async (email) =>
    (await call('POST', '/api/auth/register', { body: { name: 'Test', email, password: 'password123' } })).body;

  test.before(async () => {
    await migrate(TEST_DB);
    await pool.query('TRUNCATE readings, users RESTART IDENTITY CASCADE');
    server = createApp().listen(0);
    base = `http://127.0.0.1:${server.address().port}`;
  });

  test.after(async () => {
    server.close();
    await pool.end();
  });

  test('registers, hashes the password and logs in', async () => {
    const { token } = await register('a@test.com');
    assert.ok(token);
    const { rows } = await pool.query("SELECT password_hash FROM users WHERE email = 'a@test.com'");
    assert.notEqual(rows[0].password_hash, 'password123');
    assert.match(rows[0].password_hash, /^\$2[aby]\$/);

    const login = await call('POST', '/api/auth/login', { body: { email: 'a@test.com', password: 'password123' } });
    assert.equal(login.status, 200);
    const bad = await call('POST', '/api/auth/login', { body: { email: 'a@test.com', password: 'wrongpass' } });
    assert.equal(bad.status, 401);
    const dup = await call('POST', '/api/auth/register', {
      body: { name: 'T', email: 'a@test.com', password: 'password123' },
    });
    assert.equal(dup.status, 409);
  });

  test('readings require authentication', async () => {
    assert.equal((await call('GET', '/api/readings')).status, 401);
  });

  test('enforces reading validation rules', async () => {
    const { token } = await register('b@test.com');
    const post = (body) => call('POST', '/api/readings', { token, body });

    let r = await post({ date: today, slot: 'morning' });
    assert.equal(r.body.error, 'Please enter a glucose value.');
    r = await post({ date: today, slot: 'morning', value: 20 });
    assert.equal(r.body.error, 'Value must be between 40 and 600 mg/dl.');
    r = await post({ date: '2999-01-01', slot: 'morning', value: 100 });
    assert.equal(r.body.error, 'Date cannot be in the future.');

    r = await post({ date: today, slot: 'after_lunch', value: 140 });
    assert.equal(r.status, 201);
    r = await post({ date: today, slot: 'after_lunch', value: 150 });
    assert.equal(r.status, 409);
    assert.equal(r.body.error, 'You already have an After lunch reading for this date.');
  });

  test('caps a day at 4 readings and supports edit and delete', async () => {
    const { token } = await register('c@test.com');
    const ids = [];
    for (const slot of ['morning', 'after_breakfast', 'after_lunch', 'after_dinner']) {
      const r = await call('POST', '/api/readings', { token, body: { date: today, slot, value: 100 } });
      assert.equal(r.status, 201);
      ids.push(r.body.reading.id);
    }
    const list = await call('GET', `/api/readings?date=${today}`, { token });
    assert.equal(list.body.total, 4);

    // Editing into a slot that is taken is rejected.
    const clash = await call('PUT', `/api/readings/${ids[0]}`, {
      token,
      body: { date: today, slot: 'after_dinner', value: 100 },
    });
    assert.equal(clash.status, 409);

    const edit = await call('PUT', `/api/readings/${ids[0]}`, {
      token,
      body: { date: today, slot: 'morning', value: 90 },
    });
    assert.equal(edit.body.reading.value, 90);

    assert.equal((await call('DELETE', `/api/readings/${ids[0]}`, { token })).status, 204);
    assert.equal((await call('GET', `/api/readings/${ids[0]}`, { token })).status, 404);
  });

  test("users cannot see or change each other's readings", async () => {
    const a = await register('d@test.com');
    const b = await register('e@test.com');
    const created = await call('POST', '/api/readings', {
      token: a.token,
      body: { date: today, slot: 'morning', value: 111 },
    });
    const id = created.body.reading.id;
    assert.equal((await call('GET', `/api/readings/${id}`, { token: b.token })).status, 404);
    assert.equal((await call('DELETE', `/api/readings/${id}`, { token: b.token })).status, 404);
    const list = await call('GET', '/api/readings', { token: b.token });
    assert.equal(list.body.total, 0);
  });

  test('daily report returns stats and the empty state', async () => {
    const { token } = await register('f@test.com');
    let r = await call('GET', `/api/reports/daily?date=${today}`, { token });
    assert.equal(r.body.isEmpty, true);
    assert.equal(r.body.count, 0);

    await call('POST', '/api/readings', { token, body: { date: today, slot: 'morning', value: 100 } });
    await call('POST', '/api/readings', { token, body: { date: today, slot: 'after_lunch', value: 131 } });
    r = await call('GET', `/api/reports/daily?date=${today}`, { token });
    assert.equal(r.body.count, 2);
    assert.equal(r.body.highest, 131);
    assert.equal(r.body.lowest, 100);
    assert.equal(r.body.average, 115.5);
    assert.equal(r.body.readings.length, 2);
  });
}
