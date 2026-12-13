// Share Progress: a card summarizing a habit (or everything) for a period, with copy/share.
import { state, activeHabits, habitById, today, weekStart } from '../core/store.js';
import { streakInfo, isDone, getVal, isScheduled, overallScore, dayProgress, plural } from '../core/stats.js';
import { addDays, weekStartOf, fmtShort, fmtMedium, eachDay } from '../core/dates.js';
import { icon, esc, habitVars, onColor } from '../core/dom.js';
import { APP } from '../config.js';
import { toast } from '../components/overlays.js';

let subject = 'all';
let period = 'month';
let style = 'dark';

const PERIODS = [['week', 'Week', 7], ['month', 'Month', 30], ['year', 'Year', 365]];

function stats() {
  const t = today();
  const ws = weekStart();
  const days = PERIODS.find((p) => p[0] === period)[2];
  const from = addDays(t, -days + 1);
  const h = subject !== 'all' && habitById(subject);
  if (h) {
    let done = 0;
    let due = 0;
    for (const k of eachDay(from > h.startDate ? from : h.startDate, t)) {
      const ok = isDone(h, getVal(state.logs, h.id, k));
      if (isScheduled(h, k) && !(k === t && !ok)) due++;
      if (ok) done++;
    }
    const info = streakInfo(h, state.logs, t, ws);
    return { title: h.name, color: h.color, from, nums: [[`${info.current}`, `${info.unit === 'week' ? 'Week' : 'Day'} streak`], [`${done}`, h.type === 'quit' ? 'Clean days' : 'Check-ins'], [`${due ? Math.round((Math.min(done, due) / due) * 100) : 0}%`, 'Success rate']], habits: [h] };
  }
  const habits = activeHabits();
  let checks = 0;
  for (const k of eachDay(from, t)) {
    for (const x of habits) if (x.type !== 'quit' && isDone(x, getVal(state.logs, x.id, k))) checks++;
  }
  const best = habits.reduce((m, x) => { const i = streakInfo(x, state.logs, t, ws); return Math.max(m, i.unit === 'week' ? i.current * 7 : i.current); }, 0);
  return { title: 'All habits', color: state.settings.accent, from, nums: [[`${checks}`, 'Check-ins'], [`${best}`, 'Top streak (days)'], [`${overallScore(habits, state.logs, t).toFixed(0)}`, 'Habit score']], habits };
}

function heat(s, cols = 20) {
  const t = today();
  const ws = weekStart();
  const start = addDays(weekStartOf(t, ws), -7 * (cols - 1));
  let out = '';
  for (let c = 0; c < cols; c++) for (let r = 0; r < 7; r++) {
    const k = addDays(start, c * 7 + r);
    if (k > t) { out += '<i class="x"></i>'; continue; }
    const p = s.habits.length === 1 ? (isDone(s.habits[0], getVal(state.logs, s.habits[0].id, k)) ? 1 : 0) : dayProgress(s.habits, state.logs, k, ws).value;
    out += p >= 1 ? '<i class="on"></i>' : p > 0 ? `<i style="opacity:${(0.18 + p * 0.7).toFixed(2)}"></i>` : '<i></i>';
  }
  return out;
}

function shareText(s) {
  const label = PERIODS.find((p) => p[0] === period)[1].toLowerCase();
  return `My ${s.title === 'All habits' ? 'habit' : s.title} progress this ${label} on ${APP.name}: ${s.nums.map(([n, l]) => `${n} ${l.toLowerCase()}`).join(', ')}.`;
}

export default {
  id: 'share',
  layout: 'wide',
  render(ctx) {
    if (ctx.isNew) subject = ctx.params[0] && habitById(ctx.params[0]) ? ctx.params[0] : 'all';
    const s = stats();
    const card = {
      dark: { bg: '#000000', fg: '#FFFFFF' },
      light: { bg: '#FFFFFF', fg: '#121212' },
      color: { bg: s.color, fg: onColor(s.color) },
    }[style];
    const acc = style === 'color' ? card.fg : s.color;
    const habits = activeHabits();
    return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Back">${icon('arrow_back')}</button><h1>Share progress</h1></div>
      <div class="scroll" data-keep="share"><div class="share-layout"><div class="share-left">
        <div class="share-card" style="--sc-bg:${card.bg};--sc-fg:${card.fg};--sc-acc:${acc};--sc-on:${onColor(acc)};${habitVars(acc)};${style === 'light' ? 'box-shadow:inset 0 0 0 1px var(--line)' : style === 'dark' ? 'box-shadow:inset 0 0 0 1px #1e1e1f' : ''}">
          <div class="sc-top"><span class="sc-logo">${icon('check')}</span>${esc(APP.name)}<span class="grow">${esc(fmtShort(s.from))} – ${esc(fmtShort(today()))}</span></div>
          <div class="sc-name">${esc(s.title)}</div>
          <div class="sc-period">${period === 'week' ? 'Last 7 days' : period === 'month' ? 'Last 30 days' : 'Last 12 months'}</div>
          <div class="sc-nums">${s.nums.map(([n, l]) => `<div><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join('')}</div>
          <div class="sc-heat" style="--sz:clamp(8px, 2.6vw, 14px)">${heat(s)}</div>
          <div class="sc-foot">Built one day at a time · ${esc(fmtMedium(today()))}</div>
        </div></div><div class="share-right">
        <div class="share-opts">
          <div><div class="field-label">Habit</div><div class="chips scroll-x">
            <button class="chip ${subject === 'all' ? 'on' : ''}" data-act="subject" data-v="all">${icon('apps')}All habits</button>
            ${habits.map((h) => `<button class="chip ${subject === h.id ? 'on' : ''}" data-act="subject" data-v="${h.id}" style="--c:${h.color}"><span class="dot"></span>${esc(h.name)}</button>`).join('')}
          </div></div>
          <div><div class="field-label">Period</div><div class="seg wide">${PERIODS.map(([v, l]) => `<button class="${period === v ? 'on' : ''}" data-act="period" data-v="${v}">${l}</button>`).join('')}</div></div>
          <div><div class="field-label">Style</div><div class="seg wide">${[['dark', 'Dark'], ['light', 'Light'], ['color', 'Color']].map(([v, l]) => `<button class="${style === v ? 'on' : ''}" data-act="style" data-v="${v}">${l}</button>`).join('')}</div></div>
        </div>
        <div class="share-actions">
          <button class="btn" data-act="copy">${icon('content_copy')}Copy text</button>
          <button class="btn primary" data-act="share">${icon('share')}Share</button>
        </div></div></div>
      </div>`;
  },
  actions: {
    subject(el, e, ctx) { subject = el.dataset.v; ctx.rerender(); },
    period(el, e, ctx) { period = el.dataset.v; ctx.rerender(); },
    style(el, e, ctx) { style = el.dataset.v; ctx.rerender(); },
    async copy() {
      try { await navigator.clipboard.writeText(shareText(stats())); toast('Copied to clipboard', { icon: 'content_copy' }); } catch { toast("Couldn't copy here", { icon: 'error' }); }
    },
    async share() {
      const text = shareText(stats());
      try {
        if (navigator.share) { await navigator.share({ title: APP.name, text }); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(text); toast('Sharing isn\'t available here, so the text was copied', { icon: 'content_copy' }); } catch { toast("Couldn't share here", { icon: 'error' }); }
    },
  },
};
