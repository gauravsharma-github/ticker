// Habit math: scheduling, completion, streaks, efficiency and Habit Score.
// Pure functions of (habit, logs, dates) so the same logic can be ported to the backend.
//
// Log values: logs[habitId][dateKey] = number
//   yesno   -> 1 when done
//   count   -> count so far (done when >= target)
//   measure -> amount logged (done when >= target)
//   quit    -> 1 when the user slipped that day (0/absent = clean day)

import { addDays, eachDay, dow, diffDays, weekStartOf } from './dates.js';
import { fmtNum } from './dom.js';

// ---------- memo cache (cleared whenever the store version changes) ----------
let cacheVersion = -1;
const cache = new Map();
export function syncCache(version) {
  if (version !== cacheVersion) { cache.clear(); cacheVersion = version; }
}
function memo(key, fn) {
  if (cache.has(key)) return cache.get(key);
  const v = fn();
  cache.set(key, v);
  return v;
}

// ---------- basics ----------
export const getVal = (logs, id, k) => (logs[id] && logs[id][k]) || 0;
const kindOf = (h) => (h.type === 'quit' ? 'daily' : (h.frequency && h.frequency.kind) || 'daily');

export function isScheduled(h, k) {
  if (k < h.startDate) return false;
  const f = h.frequency || { kind: 'daily' };
  switch (kindOf(h)) {
    case 'weekdays': return (f.days || []).includes(dow(k));
    case 'interval': return diffDays(h.startDate, k) % Math.max(1, f.every || 1) === 0;
    default: return true; // daily, perWeek (any day counts)
  }
}

export function progressOf(h, v) {
  if (h.type === 'quit') return v > 0 ? 0 : 1;
  if (h.type === 'count' || h.type === 'measure') return Math.min(1, (v || 0) / (h.target || 1));
  return v >= 1 ? 1 : 0;
}
export const isDone = (h, v) => progressOf(h, v) >= 1;

export function weekCount(h, logs, from, upto) {
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const k = addDays(from, i);
    if (k > upto) break;
    if (k >= h.startDate && isDone(h, getVal(logs, h.id, k))) n++;
  }
  return n;
}

/** Needs action on day k (drives the Agenda "Due" filter). */
export function isDueOn(h, logs, k, ws) {
  if (k < h.startDate || h.type === 'quit') return false;
  const v = getVal(logs, h.id, k);
  if (kindOf(h) === 'perWeek') {
    if (isDone(h, v)) return false;
    return weekCount(h, logs, weekStartOf(k, ws), addDays(k, -1)) < (h.frequency.times || 1);
  }
  return isScheduled(h, k) && !isDone(h, v);
}

/** Counts toward the day's completion ring. */
export function countsOn(h, logs, k, ws) {
  if (k < h.startDate || h.type === 'quit') return false;
  if (kindOf(h) === 'perWeek') return isDone(h, getVal(logs, h.id, k)) || isDueOn(h, logs, k, ws);
  return isScheduled(h, k);
}

export function dayProgress(habits, logs, k, ws) {
  let n = 0;
  let sum = 0;
  for (const h of habits) {
    if (!countsOn(h, logs, k, ws)) continue;
    n++;
    sum += progressOf(h, getVal(logs, h.id, k));
  }
  return { n, value: n ? sum / n : 0, perfect: n > 0 && sum >= n - 1e-9 };
}

// ---------- streaks ----------
function dayRuns(h, logs, today) {
  const runs = [];
  let cur = null;
  for (const k of eachDay(h.startDate, today)) {
    if (!isScheduled(h, k)) continue;
    if (isDone(h, getVal(logs, h.id, k))) {
      if (!cur) cur = { start: k, end: k, len: 0 };
      cur.end = k;
      cur.len++;
    } else if (k !== today && cur) {
      runs.push(cur);
      cur = null;
    }
  }
  if (cur) runs.push(cur);
  return { runs, current: cur ? cur.len : 0, unit: 'day' };
}

function quitRuns(h, logs, today) {
  const runs = [];
  let cur = null;
  for (const k of eachDay(h.startDate, today)) {
    if (getVal(logs, h.id, k) > 0) {
      if (cur) { runs.push(cur); cur = null; }
    } else {
      if (!cur) cur = { start: k, end: k, len: 0 };
      cur.end = k;
      cur.len++;
    }
  }
  if (cur) runs.push(cur);
  return { runs, current: cur ? cur.len : 0, unit: 'day' };
}

function weekRuns(h, logs, today, ws) {
  const runs = [];
  const times = h.frequency.times || 1;
  let cur = null;
  for (let k = weekStartOf(h.startDate, ws); k <= today; k = addDays(k, 7)) {
    const end = addDays(k, 6);
    const upto = end < today ? end : today;
    const met = weekCount(h, logs, k, upto) >= times;
    if (met) {
      if (!cur) cur = { start: k, end: upto, len: 0 };
      cur.end = upto;
      cur.len++;
    } else if (today > end && cur) {
      runs.push(cur);
      cur = null;
    }
  }
  if (cur) runs.push(cur);
  return { runs, current: cur ? cur.len : 0, unit: 'week' };
}

/** { current, best, unit, runs[] } */
export function streakInfo(h, logs, today, ws = 1) {
  return memo(`s:${h.id}:${today}:${ws}`, () => {
    let r;
    if (h.type === 'quit') r = quitRuns(h, logs, today);
    else if (kindOf(h) === 'perWeek') r = weekRuns(h, logs, today, ws);
    else r = dayRuns(h, logs, today);
    r.best = r.runs.reduce((m, x) => Math.max(m, x.len), 0);
    return r;
  });
}

export const plural = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'}`;
export const streakText = (info) => `Streak: ${plural(info.current, info.unit)}`;

// ---------- efficiency ----------
export function efficiency(h, logs, today, ws = 1) {
  return memo(`e:${h.id}:${today}:${ws}`, () => {
    let n = 0;
    let d = 0;
    if (kindOf(h) === 'perWeek') {
      const times = h.frequency.times || 1;
      for (let k = weekStartOf(h.startDate, ws); k <= today; k = addDays(k, 7)) {
        const end = addDays(k, 6);
        const met = weekCount(h, logs, k, end < today ? end : today) >= times;
        if (end >= today && !met) continue; // current week still open
        d++;
        if (met) n++;
      }
    } else {
      for (const k of eachDay(h.startDate, today)) {
        if (!isScheduled(h, k)) continue;
        const done = isDone(h, getVal(logs, h.id, k));
        if (k === today && !done) continue;
        d++;
        if (done) n++;
      }
    }
    return d ? n / d : 0;
  });
}

// ---------- Habit Score (0..1) ----------
// Exponential smoothing in the style of Loop Habit Tracker: every completed day pushes the
// score up, every miss pulls it down, and recent days count more than old ones.
export function habitScore(h, logs, today) {
  return memo(`sc:${h.id}:${today}`, () => {
    const kind = kindOf(h);
    let s = 0;
    if (kind === 'weekdays' || kind === 'interval') {
      const m = 0.5 ** (1 / 13);
      for (const k of eachDay(h.startDate, today)) {
        if (!isScheduled(h, k)) continue;
        const p = progressOf(h, getVal(logs, h.id, k));
        if (k === today && p < 1) continue;
        s = s * m + p * (1 - m);
      }
      return s;
    }
    const times = kind === 'perWeek' ? h.frequency.times || 1 : 1;
    const f = kind === 'perWeek' ? times / 7 : 1;
    const m = 0.5 ** (Math.sqrt(f) / 13);
    const window = [];
    let wsum = 0;
    for (const k of eachDay(h.startDate, today)) {
      const v = getVal(logs, h.id, k);
      let p;
      if (kind === 'perWeek') {
        const d = isDone(h, v) ? 1 : 0;
        window.push(d);
        wsum += d;
        if (window.length > 7) wsum -= window.shift();
        p = Math.min(1, wsum / times);
      } else {
        p = progressOf(h, v);
      }
      if (k === today && p < 1) continue;
      s = s * m + p * (1 - m);
    }
    return s;
  });
}

/** Weighted mean score (0..100). Older habits weigh more, as in the app's 1.1.8 change. */
export function overallScore(habits, logs, today) {
  let w = 0;
  let sum = 0;
  for (const h of habits) {
    if (h.startDate > today) continue;
    const weight = Math.min(365, Math.max(7, diffDays(h.startDate, today) + 1));
    w += weight;
    sum += habitScore(h, logs, today) * weight;
  }
  return w ? (sum / w) * 100 : 0;
}

// ---------- labels ----------
export function subtitle(h, logs, k, ws) {
  const v = getVal(logs, h.id, k);
  if (h.type === 'count') return `${fmtNum(v)}/${fmtNum(h.target)} ${h.unit || ''}`.trim();
  if (h.type === 'measure') return (v > 0 ? `${fmtNum(v)}/${fmtNum(h.target)} ${h.unit || ''}` : `${fmtNum(h.target)} ${h.unit || ''}`).trim();
  return streakText(streakInfo(h, logs, k, ws)); // streak as of the selected day
}

export function statusText(h, logs, k, ws) {
  const v = getVal(logs, h.id, k);
  if (k < h.startDate) return 'Not started yet';
  if (h.type === 'quit') return v > 0 ? 'Slipped today' : 'Clean today';
  if (isDone(h, v)) return 'Completed';
  if (h.type === 'count' || h.type === 'measure') return v > 0 ? `${fmtNum(v)}/${fmtNum(h.target)} ${h.unit || ''}`.trim() : 'Not completed';
  if (kindOf(h) === 'perWeek') return `${weekCount(h, logs, weekStartOf(k, ws), k)}/${h.frequency.times} this week`;
  if (!isScheduled(h, k)) return 'Not scheduled today';
  return 'Not completed';
}

export function frequencyText(h) {
  if (h.type === 'quit') return 'Every day';
  const f = h.frequency || { kind: 'daily' };
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  switch (f.kind) {
    case 'weekdays': return f.days.length === 7 ? 'Every day' : [...f.days].sort().map((d) => names[d]).join(', ');
    case 'perWeek': return `${f.times} times a week`;
    case 'interval': return f.every === 1 ? 'Every day' : `Every ${f.every} days`;
    default: return 'Every day';
  }
}

export function totals(h, logs, today) {
  let done = 0;
  let sum = 0;
  for (const k of eachDay(h.startDate, today)) {
    const v = getVal(logs, h.id, k);
    if (isDone(h, v)) done++;
    sum += h.type === 'quit' ? 0 : v;
  }
  return { done, sum, days: Math.max(0, diffDays(h.startDate, today) + 1) };
}
