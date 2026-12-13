// Per-habit statistics: summary numbers, year grid, monthly bars, weekday split, streak history.
import { state, habitById, weekStart, today } from '../core/store.js';
import { streakInfo, efficiency, habitScore, totals, getVal, isDone, isScheduled, plural } from '../core/stats.js';
import { addDays, weekStartOf, weekdayOrder, DOW, MON, fmtShort, fmtMedium, yearOf, eachDay, dow } from '../core/dates.js';
import { icon, esc, fmtNum, habitVars } from '../core/dom.js';

let shownYear = null;

function yearGrid(h, year) {
  const ws = weekStart();
  const t = today();
  const first = `${year}-01-01`;
  const last = `${year}-12-31`;
  let cells = '';
  let months = '';
  let c = 0;
  for (let col = weekStartOf(first, ws); col <= last; col = addDays(col, 7), c++) {
    for (let r = 0; r < 7; r++) {
      const k = addDays(col, r);
      if (k < first || k > last) cells += '<i class="x"></i>';
      else if (k > t || k < h.startDate) cells += '<i class="out"></i>';
      else cells += isDone(h, getVal(state.logs, h.id, k)) ? '<i class="on"></i>' : '<i></i>';
      if (k.slice(8) === '01' && k >= first && k <= last) months += `<span style="grid-column:${c + 1}">${MON[Number(k.slice(5, 7)) - 1]}</span>`;
    }
  }
  return `<div class="yr-wrap" data-keep="yr"><div class="yr-months">${months}</div><div class="yr-grid">${cells}</div></div>`;
}

function monthBars(h) {
  const t = today();
  const rows = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Number(t.slice(0, 4)), Number(t.slice(5, 7)) - 1 - i, 1);
    const y = d.getFullYear();
    const m = d.getMonth();
    const prefix = `${y}-${String(m + 1).padStart(2, '0')}`;
    const logs = state.logs[h.id] || {};
    let n = 0;
    if (h.type === 'quit') {
      const dim = new Date(y, m + 1, 0).getDate();
      for (let dd = 1; dd <= dim; dd++) { const k = `${prefix}-${String(dd).padStart(2, '0')}`; if (k >= h.startDate && k <= t && !getVal(state.logs, h.id, k)) n++; }
    } else {
      for (const k in logs) if (k.startsWith(prefix) && isDone(h, logs[k])) n++;
    }
    rows.push({ label: MON[m].slice(0, 1), full: `${MON[m]} ${y}`, n });
  }
  const max = Math.max(1, ...rows.map((r) => r.n));
  return `<div class="bars">${rows.map((r) => `<div class="bar-col" title="${r.full}: ${r.n}"><span class="v">${r.n || ''}</span><div class="b ${r.n ? '' : 'zero'}" style="height:${Math.max(3, (r.n / max) * 100)}%"></div><span class="lab">${r.label}</span></div>`).join('')}</div>`;
}

function weekdayBars(h) {
  const ws = weekStart();
  const t = today();
  const done = [0, 0, 0, 0, 0, 0, 0];
  const due = [0, 0, 0, 0, 0, 0, 0];
  for (const k of eachDay(h.startDate, t)) {
    if (!isScheduled(h, k)) continue;
    const d = dow(k);
    const ok = isDone(h, getVal(state.logs, h.id, k));
    if (k === t && !ok) continue;
    due[d]++;
    if (ok) done[d]++;
  }
  return `<div class="bars" style="height:120px">${weekdayOrder(ws).map((d) => {
    const p = due[d] ? done[d] / due[d] : 0;
    return `<div class="bar-col"><span class="v">${due[d] ? Math.round(p * 100) + '%' : ''}</span><div class="b ${p ? '' : 'zero'}" style="height:${Math.max(3, p * 100)}%"></div><span class="lab">${DOW[d].slice(0, 2)}</span></div>`;
  }).join('')}</div>`;
}

function streakHistory(info) {
  const top = [...info.runs].sort((a, b) => b.len - a.len).slice(0, 5);
  if (!top.length) return '<p class="muted small">No streaks yet. Complete the habit two days in a row to start one.</p>';
  const max = top[0].len;
  return top.map((r) => `<div class="srow"><span class="when">${esc(fmtShort(r.start))} – ${esc(fmtShort(r.end))}</span>
    <div class="track"><div class="fillbar" style="width:${(r.len / max) * 100}%"></div></div><span class="n">${esc(plural(r.len, info.unit))}</span></div>`).join('');
}

export default {
  id: 'stats',
  layout: 'wide',
  render({ params: [id] }) {
    const h = habitById(id);
    if (!h) return `<div class="topbar"><button class="icon-btn" data-act="back">${icon('arrow_back')}</button></div><div class="empty"><h2>Habit not found</h2></div>`;
    const t = today();
    const ws = weekStart();
    const info = streakInfo(h, state.logs, t, ws);
    const eff = efficiency(h, state.logs, t, ws);
    const sc = habitScore(h, state.logs, t) * 100;
    const tot = totals(h, state.logs, t);
    const y0 = yearOf(h.startDate);
    const y1 = yearOf(t);
    if (!shownYear || shownYear < y0 || shownYear > y1) shownYear = y1;
    const u = info.unit === 'week' ? ' wk' : '';
    const valueStats = h.type === 'count' || h.type === 'measure'
      ? `<div class="stat"><b>${fmtNum(tot.days ? Math.round(tot.sum / tot.days) : 0)}</b><span>Daily avg ${esc(h.unit || '')}</span></div>`
      : `<div class="stat"><b>${tot.days}</b><span>Days tracked</span></div>`;
    return `<div class="topbar" style="${habitVars(h.color)}">
        <button class="icon-btn" data-act="back" aria-label="Back">${icon('arrow_back')}</button>
        <h1>Statistics</h1>
        <button class="icon-btn" data-act="go" data-to="share-${id}" aria-label="Share progress">${icon('share')}</button>
      </div>
      <div class="scroll" data-keep="stats-${id}" style="${habitVars(h.color)}">
        <div class="pad row" style="margin:0 0 14px"><div class="hicon" style="background:var(--c);color:var(--on-c);width:40px;height:40px">${icon(h.icon)}</div><div class="grow"><div class="hname">${esc(h.name)}</div><div class="hsub">Since ${esc(fmtMedium(h.startDate))}</div></div></div>
        <div class="stat-grid">
          <div class="stat"><b>${info.current}${u}</b><span>Current streak</span></div>
          <div class="stat"><b>${info.best}${u}</b><span>Best streak</span></div>
          <div class="stat"><b>${Math.round(eff * 100)}%</b><span>Efficiency</span></div>
          <div class="stat"><b>${sc.toFixed(1)}%</b><span>Habit score</span></div>
          <div class="stat"><b>${tot.done}</b><span>${h.type === 'quit' ? 'Clean days' : 'Times done'}</span></div>
          ${valueStats}
        </div>
        <div class="panels"><div class="panel span2">
          <div class="panel-head"><h3>Year progress</h3>
            <div class="yr-nav"><button data-act="year" data-d="-1" ${shownYear <= y0 ? 'disabled' : ''} aria-label="Previous year">${icon('chevron_left')}</button>${shownYear}<button data-act="year" data-d="1" ${shownYear >= y1 ? 'disabled' : ''} aria-label="Next year">${icon('chevron_right')}</button></div></div>
          ${yearGrid(h, shownYear)}
        </div>
        <div class="panel"><div class="panel-head"><h3>${h.type === 'quit' ? 'Clean days per month' : 'Completions per month'}</h3><span class="muted small">Last 12 months</span></div>${monthBars(h)}</div>
        <div class="panel"><div class="panel-head"><h3>By weekday</h3><span class="muted small">Success rate</span></div>${weekdayBars(h)}</div>
        <div class="panel span2"><div class="panel-head"><h3>Best streaks</h3></div>${streakHistory(info)}</div></div>
        <div class="bottom-space"></div>
      </div>`;
  },
  mount(root, ctx, isNew) {
    const yr = root.querySelector('.yr-wrap');
    if (yr && isNew) yr.scrollLeft = yr.scrollWidth;
  },
  actions: {
    year(el, e, ctx) { shownYear += Number(el.dataset.d); ctx.rerender(); },
  },
};
