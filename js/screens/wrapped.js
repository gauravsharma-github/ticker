// TickOff Wrapped: story-style recap of the current year.
import { FEATURES } from '../config.js';
import { state, today, weekStart } from '../core/store.js';
import { streakInfo, efficiency, isDone, getVal, dayProgress, plural } from '../core/stats.js';
import { MONTH, eachDay, addDays, weekStartOf, diffDays } from '../core/dates.js';
import { icon, esc, onColor } from '../core/dom.js';
import { APP } from '../config.js';
import { back, go } from '../core/router.js';

let index = 0;
const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function compute() {
  const t = today();
  const year = Number(t.slice(0, 4));
  const first = `${year}-01-01`;
  const ws = weekStart();
  const habits = state.habits;
  const perDay = {};
  const byDow = [0, 0, 0, 0, 0, 0, 0];
  const byMonth = Array(12).fill(0);
  const perHabit = {};
  let total = 0;
  for (const h of habits) {
    if (h.type === 'quit') continue;
    const logs = state.logs[h.id] || {};
    for (const k in logs) {
      if (k < first || k > t || !isDone(h, logs[k])) continue;
      total++;
      perDay[k] = (perDay[k] || 0) + 1;
      byDow[new Date(`${k}T12:00:00`).getDay()]++;
      byMonth[Number(k.slice(5, 7)) - 1]++;
      perHabit[h.id] = (perHabit[h.id] || 0) + 1;
    }
  }
  let streak = { len: 0, habit: null, unit: 'day' };
  let consistent = { eff: -1, habit: null };
  for (const h of habits) {
    const info = streakInfo(h, state.logs, t, ws);
    for (const r of info.runs) {
      const days = info.unit === 'week' ? r.len * 7 : r.len;
      if (r.end >= first && days > (streak.unit === 'week' ? streak.len * 7 : streak.len)) streak = { len: r.len, habit: h, unit: info.unit };
    }
    if (diffDays(h.startDate, t) >= 14 && !h.archived) {
      const e = efficiency(h, state.logs, t, ws);
      if (e > consistent.eff) consistent = { eff: e, habit: h };
    }
  }
  const active = habits.filter((h) => !h.archived);
  let perfect = 0;
  for (const k of eachDay(first > earliest(habits, t) ? first : earliest(habits, t), t)) if (dayProgress(active, state.logs, k, ws).perfect) perfect++;
  const entries = state.entries.filter((e) => e.date >= first);
  const topId = Object.keys(perHabit).sort((a, b) => perHabit[b] - perHabit[a])[0];
  const days = Math.max(1, diffDays(first > earliest(habits, t) ? first : earliest(habits, t), t) + 1);
  return {
    year, total, perDay, perfect, days,
    avg: total / days,
    dow: byDow.indexOf(Math.max(...byDow)),
    month: byMonth.indexOf(Math.max(...byMonth)),
    monthCount: Math.max(...byMonth),
    streak, consistent,
    top: topId ? { habit: habits.find((h) => h.id === topId), n: perHabit[topId] } : null,
    notes: entries.length,
    photos: entries.reduce((n, e) => n + (e.photos ? e.photos.length : 0), 0),
    voice: entries.filter((e) => e.audio).length,
    habitCount: active.length,
  };
}
const earliest = (habits, t) => habits.reduce((m, h) => (h.startDate < m ? h.startDate : m), t);

function yearHeat(perDay, t, ws) {
  const cols = 26;
  const start = addDays(weekStartOf(t, ws), -7 * (cols - 1));
  let out = '';
  for (let c = 0; c < cols; c++) for (let r = 0; r < 7; r++) {
    const k = addDays(start, c * 7 + r);
    out += k > t ? '<i style="visibility:hidden"></i>' : `<i class="${perDay[k] ? 'on' : ''}" style="${perDay[k] ? `opacity:${Math.min(1, 0.35 + perDay[k] / 5)}` : ''}"></i>`;
  }
  return out;
}

function slides(d) {
  const accent = state.settings.accent || '#FFDB0D';
  const s = [
    { bg: accent, fg: onColor(accent), html: `<div class="wr-kicker">${esc(APP.name)} Wrapped</div><div class="wr-h" style="font-size:clamp(44px,13vw,72px)">Your ${d.year} in habits</div><p class="wr-p">Tap to see how your year went.</p>` },
    { bg: '#0E0E0F', fg: '#FFFFFF', html: `<div class="wr-kicker">This year you ticked off</div><div class="wr-big">${d.total.toLocaleString()}</div><div class="wr-h">check-ins</div>
      <p class="wr-p">Across ${plural(d.habitCount, 'habit')}. That's ${d.avg.toFixed(1)} a day on average.</p><div class="wr-heat" style="color:${accent}">${yearHeat(d.perDay, today(), weekStart())}</div>` },
  ];
  if (d.streak.habit) s.push({ bg: d.streak.habit.color, fg: onColor(d.streak.habit.color), html: `<div class="wr-kicker">Longest streak</div><div class="wr-big">${d.streak.len}</div><div class="wr-h">${d.streak.unit === 'week' ? 'weeks' : 'days'} in a row</div><p class="wr-p">on <b>${esc(d.streak.habit.name)}</b>. Nothing broke the chain.</p>` });
  if (d.consistent.habit) s.push({ bg: '#000000', fg: '#FFFFFF', html: `<div class="wr-kicker">Most consistent</div><div class="wr-h" style="color:${d.consistent.habit.color}">${esc(d.consistent.habit.name)}</div><p class="wr-p">Done on ${Math.round(d.consistent.eff * 100)}% of the days it was due.</p>${d.top ? `<p class="wr-p">Your most ticked-off habit was <b>${esc(d.top.habit.name)}</b>, ${d.top.n} times.</p>` : ''}` });
  if (d.total) s.push({ bg: '#1B1B1D', fg: '#FFFFFF', html: `<div class="wr-kicker">Your rhythm</div><div class="wr-h">${DAY_LONG[d.dow]}s are your day.</div><p class="wr-p">${MONTH[d.month]} was your busiest month, with ${d.monthCount} check-ins.</p>` });
  s.push({ bg: '#E0646F', fg: '#000000', html: `<div class="wr-kicker">Perfect days</div><div class="wr-big">${d.perfect}</div><div class="wr-h">days with every habit done</div>` });
  s.push({ bg: '#0E0E0F', fg: '#FFFFFF', html: `<div class="wr-kicker">Your journal</div><div class="wr-big">${d.notes}</div><div class="wr-h">notes written</div>${FEATURES.media ? `<p class="wr-p">With ${plural(d.photos, 'photo')} and ${plural(d.voice, 'voice note')} along the way.</p>` : `<p class="wr-p">${d.notes ? 'Small notes add up to a story worth reading back.' : 'Next year, try a note when a habit goes well.'}</p>`}` });
  s.push({ bg: accent, fg: onColor(accent), final: true, html: `<div class="wr-kicker">${d.year} wrapped</div><div class="wr-h">See you next year.</div>
    <div class="wr-list"><div><span>Check-ins</span><b>${d.total.toLocaleString()}</b></div><div><span>Longest streak</span><b>${d.streak.len} ${d.streak.unit === 'week' ? 'wk' : 'd'}</b></div><div><span>Perfect days</span><b>${d.perfect}</b></div><div><span>Journal notes</span><b>${d.notes}</b></div></div>` });
  return s;
}

export default {
  id: 'wrapped',
  layout: 'story',
  render(ctx) {
    if (ctx.isNew) index = 0;
    const list = slides(compute());
    index = Math.min(index, list.length - 1);
    const sl = list[index];
    return `<div class="wr" style="--wbg:${sl.bg};--wfg:${sl.fg}">
      <div class="wr-bars">${list.map((_, i) => `<i class="${i <= index ? 'on' : ''}"></i>`).join('')}</div>
      <div class="wr-top"><span class="grow">${esc(APP.name)} Wrapped</span><button class="icon-btn" data-act="back" aria-label="Close">${icon('close')}</button></div>
      <button class="wr-tap l" data-act="prev" aria-label="Previous"></button><button class="wr-tap r" data-act="next" aria-label="Next"></button>
      <div class="wr-slide" key="${index}">${sl.html}</div>
      <div class="wr-foot">${sl.final
        ? `<button class="btn block" style="background:rgba(0,0,0,.12);color:inherit" data-act="share">${icon('share')}Share</button><button class="btn block" style="background:${sl.fg};color:${sl.bg}" data-act="back">Done</button>`
        : `<span class="small" style="opacity:.6">${index + 1} / ${list.length}</span>`}</div>
    </div>`;
  },
  mount(root, ctx, isNew) {
    if (!isNew) return;
    const key = (e) => {
      if (!root.isConnected) { removeEventListener('keydown', key); return; }
      if (e.key === 'ArrowRight') { index++; ctx.rerender(); }
      if (e.key === 'ArrowLeft' && index > 0) { index--; ctx.rerender(); }
    };
    addEventListener('keydown', key);
  },
  actions: {
    next(el, e, ctx) { const n = slides(compute()).length; if (index < n - 1) { index++; ctx.rerender(); } },
    prev(el, e, ctx) { if (index > 0) { index--; ctx.rerender(); } },
    share() { go('share'); },
    back() { back(); },
  },
};
