// Date helpers. All dates in the app are local calendar days stored as 'YYYY-MM-DD' strings,
// which sort correctly as strings and serialize cleanly to the backend.

export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DOW_1 = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const pad = (n) => String(n).padStart(2, '0');

export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const todayKey = () => toKey(new Date());
export const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d); };
export const addMonths = (k, n) => { const d = fromKey(k); d.setDate(1); d.setMonth(d.getMonth() + n); return toKey(d); };
/** Whole days from a to b (b - a). */
export const diffDays = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
export const dow = (k) => fromKey(k).getDay();
export const dayNum = (k) => Number(k.slice(8, 10));
export const monthKey = (k) => k.slice(0, 7);
export const yearOf = (k) => Number(k.slice(0, 4));

export function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/** First day of the week containing k. weekStart: 0=Sun, 1=Mon, 6=Sat. */
export function weekStartOf(k, weekStart = 1) {
  const diff = (dow(k) - weekStart + 7) % 7;
  return addDays(k, -diff);
}
export const weekdayOrder = (weekStart = 1) => Array.from({ length: 7 }, (_, i) => (weekStart + i) % 7);

export function* eachDay(from, to) {
  for (let k = from; k <= to; k = addDays(k, 1)) yield k;
}

/** "Today," + "15th Nov"  |  "Sat," + "14th Nov" */
export function headerParts(k, today = todayKey()) {
  const d = fromKey(k);
  const rest = `${ordinal(d.getDate())} ${MON[d.getMonth()]}`;
  if (k === today) return { lead: 'Today,', rest };
  if (k === addDays(today, -1)) return { lead: 'Yesterday,', rest };
  if (k === addDays(today, 1)) return { lead: 'Tomorrow,', rest };
  return { lead: `${DOW[d.getDay()]},`, rest };
}

export const fmtShort = (k) => { const d = fromKey(k); return `${d.getDate()} ${MON[d.getMonth()]}`; };
export const fmtMedium = (k) => { const d = fromKey(k); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
export const fmtLong = (k) => { const d = fromKey(k); return `${DOW[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
export const monthLabel = (k) => { const d = fromKey(k); return `${MONTH[d.getMonth()]} ${d.getFullYear()}`; };

export function relativeDay(k, today = todayKey()) {
  const n = diffDays(k, today);
  if (n === 0) return 'Today';
  if (n === 1) return 'Yesterday';
  if (n > 1 && n < 7) return `${n} days ago`;
  return fmtMedium(k);
}

export function timeAgo(iso) {
  if (!iso) return 'Never';
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return fmtMedium(toKey(new Date(iso)));
}

/** "07:30" -> "7:30 AM" */
export function fmtTime(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${pad(m)} ${ap}`;
}
