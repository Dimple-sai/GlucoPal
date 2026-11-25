// Dates are handled as "YYYY-MM-DD" strings everywhere to avoid time zone bugs.

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const pad = (n) => String(n).padStart(2, '0');

function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// Today's date (YYYY-MM-DD) in the given IANA time zone.
function todayInTimeZone(timeZone = 'UTC', now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

// YYYY-MM-DD strings sort correctly as plain strings.
function isFutureDate(date, today) {
  return date > today;
}

// 1st of the month -> selected date.
function monthToDateRange(date) {
  const [y, m] = date.split('-');
  return { from: `${y}-${m}-01`, to: date };
}

// The whole calendar month before the selected date's month.
function previousMonthRange(date) {
  const [y, m] = date.split('-').map(Number);
  const py = m === 1 ? y - 1 : y;
  const pm = m === 1 ? 12 : m - 1;
  const lastDay = new Date(Date.UTC(py, pm, 0)).getUTCDate();
  return { from: `${py}-${pad(pm)}-01`, to: `${py}-${pad(pm)}-${pad(lastDay)}` };
}

module.exports = {
  isValidDateString,
  todayInTimeZone,
  isFutureDate,
  monthToDateRange,
  previousMonthRange,
};
