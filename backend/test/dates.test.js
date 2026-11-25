const test = require('node:test');
const assert = require('node:assert/strict');
const {
  isValidDateString,
  isFutureDate,
  monthToDateRange,
  previousMonthRange,
  todayInTimeZone,
} = require('../src/utils/dates');

test('isValidDateString accepts real dates only', () => {
  assert.equal(isValidDateString('2026-10-15'), true);
  assert.equal(isValidDateString('2028-02-29'), true);
  assert.equal(isValidDateString('2026-02-29'), false);
  assert.equal(isValidDateString('2026-13-01'), false);
  assert.equal(isValidDateString('15-10-2026'), false);
  assert.equal(isValidDateString(undefined), false);
});

test('isFutureDate compares to today', () => {
  assert.equal(isFutureDate('2026-10-16', '2026-10-15'), true);
  assert.equal(isFutureDate('2026-10-15', '2026-10-15'), false);
  assert.equal(isFutureDate('2026-10-14', '2026-10-15'), false);
});

test('month-to-date runs from the 1st to the selected date', () => {
  assert.deepEqual(monthToDateRange('2026-10-15'), { from: '2026-10-01', to: '2026-10-15' });
  assert.deepEqual(monthToDateRange('2026-10-01'), { from: '2026-10-01', to: '2026-10-01' });
});

test('previous month range covers the whole previous month', () => {
  assert.deepEqual(previousMonthRange('2026-10-15'), { from: '2026-09-01', to: '2026-09-30' });
  assert.deepEqual(previousMonthRange('2026-03-10'), { from: '2026-02-01', to: '2026-02-28' });
  assert.deepEqual(previousMonthRange('2028-03-10'), { from: '2028-02-01', to: '2028-02-29' });
});

test('previous month range wraps around the year', () => {
  assert.deepEqual(previousMonthRange('2026-01-05'), { from: '2025-12-01', to: '2025-12-31' });
});

test('todayInTimeZone respects the time zone', () => {
  const instant = new Date('2026-10-15T20:00:00Z'); // 01:30 on the 16th in India
  assert.equal(todayInTimeZone('UTC', instant), '2026-10-15');
  assert.equal(todayInTimeZone('Asia/Kolkata', instant), '2026-10-16');
});
