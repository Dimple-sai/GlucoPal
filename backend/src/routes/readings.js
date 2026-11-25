const express = require('express');
const { query } = require('../db/pool');
const { config } = require('../config');
const { requireAuth } = require('../middleware/auth');
const { SLOT_LABELS, MAX_READINGS_PER_DAY } = require('../constants');
const { validateReadingInput } = require('../utils/validation');
const { todayInTimeZone, isValidDateString } = require('../utils/dates');

const router = express.Router();
router.use(requireAuth);

const SLOT_ORDER_SQL = `CASE slot WHEN 'morning' THEN 1 WHEN 'after_breakfast' THEN 2
  WHEN 'after_lunch' THEN 3 ELSE 4 END`;

const toReading = (r) => ({
  id: r.id,
  date: r.reading_date,
  slot: r.slot,
  slotLabel: SLOT_LABELS[r.slot],
  value: r.value,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const fail = (res, status, errors) =>
  res.status(status).json({ error: Object.values(errors)[0], errors });

// Checks the "one per slot" and "max 4 per day" rules.
// `excludeId` lets an edit ignore the reading being edited.
async function checkSlotRules(userId, { date, slot }, excludeId = null) {
  const dup = await query(
    `SELECT 1 FROM readings
     WHERE user_id = $1 AND reading_date = $2 AND slot = $3 AND ($4::int IS NULL OR id <> $4)`,
    [userId, date, slot, excludeId]
  );
  if (dup.rowCount > 0) {
    return { slot: `You already have an ${SLOT_LABELS[slot]} reading for this date.` };
  }
  const count = await query(
    `SELECT COUNT(*)::int AS n FROM readings
     WHERE user_id = $1 AND reading_date = $2 AND ($3::int IS NULL OR id <> $3)`,
    [userId, date, excludeId]
  );
  if (count.rows[0].n >= MAX_READINGS_PER_DAY) {
    return { date: 'You can add only 4 readings per day.' };
  }
  return null;
}

const parseId = (value) => (/^\d+$/.test(value) ? Number(value) : null);

// GET /api/readings?date=YYYY-MM-DD | from=&to= &page=1&limit=20&order=asc|desc
router.get('/', async (req, res, next) => {
  try {
    const { date, from, to } = req.query;
    const order = req.query.order === 'asc' ? 'ASC' : 'DESC';
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 200);

    for (const [name, v] of Object.entries({ date, from, to })) {
      if (v !== undefined && !isValidDateString(v)) {
        return res.status(400).json({ error: `"${name}" must be a valid date (YYYY-MM-DD).` });
      }
    }

    const where = ['user_id = $1'];
    const params = [req.user.id];
    if (date) {
      params.push(date);
      where.push(`reading_date = $${params.length}`);
    }
    if (from) {
      params.push(from);
      where.push(`reading_date >= $${params.length}`);
    }
    if (to) {
      params.push(to);
      where.push(`reading_date <= $${params.length}`);
    }
    const whereSql = where.join(' AND ');

    const total = (await query(`SELECT COUNT(*)::int AS n FROM readings WHERE ${whereSql}`, params))
      .rows[0].n;
    const { rows } = await query(
      `SELECT * FROM readings WHERE ${whereSql}
       ORDER BY reading_date ${order}, ${SLOT_ORDER_SQL}
       LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      params
    );
    res.json({
      data: rows.map(toReading),
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/readings/:id
router.get('/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const { rows } = id
      ? await query('SELECT * FROM readings WHERE id = $1 AND user_id = $2', [id, req.user.id])
      : { rows: [] };
    if (!rows[0]) return res.status(404).json({ error: 'Reading not found.' });
    res.json({ reading: toReading(rows[0]) });
  } catch (err) {
    next(err);
  }
});

// POST /api/readings   { date, slot, value }
router.post('/', async (req, res, next) => {
  try {
    const today = todayInTimeZone(config.timeZone);
    const { errors, clean } = validateReadingInput(req.body, today);
    if (Object.keys(errors).length) return fail(res, 400, errors);

    const conflict = await checkSlotRules(req.user.id, clean);
    if (conflict) return fail(res, 409, conflict);

    const { rows } = await query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [req.user.id, clean.date, clean.slot, clean.value]
    );
    res.status(201).json({ reading: toReading(rows[0]) });
  } catch (err) {
    // Two requests racing past the checks are stopped by the unique constraint.
    if (err.code === '23505') {
      const { slot } = req.body;
      return fail(res, 409, { slot: `You already have an ${SLOT_LABELS[slot]} reading for this date.` });
    }
    next(err);
  }
});

// PUT /api/readings/:id   { date, slot, value }
router.put('/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ error: 'Reading not found.' });

    const today = todayInTimeZone(config.timeZone);
    const { errors, clean } = validateReadingInput(req.body, today);
    if (Object.keys(errors).length) return fail(res, 400, errors);

    const existing = await query('SELECT id FROM readings WHERE id = $1 AND user_id = $2', [
      id,
      req.user.id,
    ]);
    if (!existing.rows[0]) return res.status(404).json({ error: 'Reading not found.' });

    const conflict = await checkSlotRules(req.user.id, clean, id);
    if (conflict) return fail(res, 409, conflict);

    const { rows } = await query(
      `UPDATE readings SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
       WHERE id = $4 AND user_id = $5 RETURNING *`,
      [clean.date, clean.slot, clean.value, id, req.user.id]
    );
    res.json({ reading: toReading(rows[0]) });
  } catch (err) {
    if (err.code === '23505') {
      const { slot } = req.body;
      return fail(res, 409, { slot: `You already have an ${SLOT_LABELS[slot]} reading for this date.` });
    }
    next(err);
  }
});

// DELETE /api/readings/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const result = id
      ? await query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [id, req.user.id])
      : { rowCount: 0 };
    if (!result.rowCount) return res.status(404).json({ error: 'Reading not found.' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
