const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Today's date in the browser's local time zone, as YYYY-MM-DD.
export function todayString(now = new Date()) {
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${m}-${d}`;
}

// "2026-10-15" -> "15 Oct 2026"
export function formatDate(date) {
  const [y, m, d] = date.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

// ({from:'2026-10-01', to:'2026-10-15'}) -> "1 Oct - 15 Oct 2026"
export function formatRange({ from, to }) {
  if (from === to) return formatDate(from);
  const [fy] = from.split('-');
  const [ty] = to.split('-');
  const start = fy === ty ? formatDate(from).replace(` ${fy}`, '') : formatDate(from);
  return `${start} \u2013 ${formatDate(to)}`;
}

export function monthStart(date) {
  return `${date.slice(0, 7)}-01`;
}
