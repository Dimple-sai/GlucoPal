const express = require('express');
const { query } = require('../db/pool');
const { config } = require('../config');
const { requireAuth } = require('../middleware/auth');
const { SLOT_LABELS } = require('../constants');
const { computeStats } = require('../utils/stats');
const {
  todayInTimeZone,
  isValidDateString,
  isFutureDate,
  monthToDateRange,
  previousMonthRange,
} = require('../utils/dates');

const router = express.Router();
router.use(requireAuth);

async function fetchRange(userId, { from, to }) {
  const { rows } = await query(
    `SELECT id, reading_date, slot, value FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
     ORDER BY reading_date,
       CASE slot WHEN 'morning' THEN 1 WHEN 'after_breakfast' THEN 2 WHEN 'after_lunch' THEN 3 ELSE 4 END`,
    [userId, from, to]
  );
  return rows;
}

async function buildReport(userId, type, range, { withReadings = false } = {}) {
  const rows = await fetchRange(userId, range);
  const stats = computeStats(rows.map((r) => r.value));
  const report = { type, range, ...stats, isEmpty: stats.count === 0 };
  if (withReadings) {
    report.readings = rows.map((r) => ({
      id: r.id,
      date: r.reading_date,
      slot: r.slot,
      slotLabel: SLOT_LABELS[r.slot],
      value: r.value,
    }));
  }
  return report;
}

// Reads ?date=YYYY-MM-DD (defaults to today). Sends a 400 and returns null if invalid.
function readDate(req, res) {
  const today = todayInTimeZone(config.timeZone);
  const date = req.query.date || today;
  if (!isValidDateString(date)) {
    res.status(400).json({ error: '"date" must be a valid date (YYYY-MM-DD).' });
    return null;
  }
  if (isFutureDate(date, today)) {
    res.status(400).json({ error: 'Date cannot be in the future.' });
    return null;
  }
  return date;
}

const reports = {
  daily: (userId, date) =>
    buildReport(userId, 'daily', { from: date, to: date }, { withReadings: true }),
  monthToDate: (userId, date) => buildReport(userId, 'month-to-date', monthToDateRange(date)),
  monthly: (userId, date) => buildReport(userId, 'monthly', previousMonthRange(date)),
};

// GET /api/reports?date=   -> all three reports in one response
router.get('/', async (req, res, next) => {
  try {
    const date = readDate(req, res);
    if (!date) return;
    const [daily, monthToDate, monthly] = await Promise.all([
      reports.daily(req.user.id, date),
      reports.monthToDate(req.user.id, date),
      reports.monthly(req.user.id, date),
    ]);
    res.json({ date, daily, monthToDate, monthly });
  } catch (err) {
    next(err);
  }
});

// GET /api/reports/daily | /month-to-date | /monthly   ?date=
for (const [path, key] of [
  ['daily', 'daily'],
  ['month-to-date', 'monthToDate'],
  ['monthly', 'monthly'],
]) {
  router.get(`/${path}`, async (req, res, next) => {
    try {
      const date = readDate(req, res);
      if (!date) return;
      res.json(await reports[key](req.user.id, date));
    } catch (err) {
      next(err);
    }
  });
}

module.exports = router;
