// Home screen widget previews (interactive: ticking a widget logs today).
import { state, activeHabits, today, weekStart, valueOf } from '../core/store.js';
import { streakInfo, isDone, getVal, progressOf } from '../core/stats.js';
import { addDays, weekStartOf, weekdayOrder, DOW_1, MONTH, fromKey } from '../core/dates.js';
import { icon, esc, habitVars } from '../core/dom.js';
import { APP } from '../config.js';

const done = (h) => (h.type === 'quit' ? valueOf(h.id, today()) > 0 : isDone(h, valueOf(h.id, today())));
const chk = (h) => `<button class="wg-chk ${done(h) ? 'on' : ''}" data-act="tap" data-id="${h.id}" data-date="${today()}" aria-label="Tick ${esc(h.name)}">${icon(h.type === 'quit' ? 'close' : 'check')}</button>`;
const streakN = (h) => {
  const i = streakInfo(h, state.logs, today(), weekStart());
  return `<div class="wg-n">${i.current}${icon('local_fire_department')}<small>${i.unit === 'week' ? (i.current === 1 ? 'WEEK' : 'WEEKS') : (i.current === 1 ? 'DAY' : 'DAYS')}</small></div>`;
};

function small(h) {
  return `<div class="wg s" style="${habitVars(h.color)}"><div class="wg-name" data-act="open-habit" data-id="${h.id}">${esc(h.name)}</div><div class="wg-row">${streakN(h)}${chk(h)}</div></div>`;
}

function month(h) {
  const t = today();
  const ws = weekStart();
  const first = `${t.slice(0, 8)}01`;
  const lead = (fromKey(first).getDay() - ws + 7) % 7;
  const dim = new Date(Number(t.slice(0, 4)), Number(t.slice(5, 7)), 0).getDate();
  let cells = weekdayOrder(ws).map((d) => `<span>${DOW_1[d]}</span>`).join('');
  for (let i = 0; i < lead; i++) cells += '<i class="x"></i>';
  for (let i = 0; i < dim; i++) {
    const k = addDays(first, i);
    cells += k > t ? '<i class="f"></i>' : `<i class="${isDone(h, getVal(state.logs, h.id, k)) ? 'on' : ''}"></i>`;
  }
  const i = streakInfo(h, state.logs, t, ws);
  return `<div class="wg m" style="${habitVars(h.color)}">
    <div class="wg-head">${chk(h)}<span class="grow"></span><div class="wg-n" style="font-size:16px;flex-direction:column;align-items:flex-end"><span>${i.current}${icon('local_fire_department')}</span><small>${i.unit === 'week' ? (i.current === 1 ? 'WEEK' : 'WEEKS') : (i.current === 1 ? 'DAY' : 'DAYS')}</small></div></div>
    <div data-act="open-habit" data-id="${h.id}" style="margin-top:6px;cursor:pointer"><div class="wg-sub">${MONTH[Number(t.slice(5, 7)) - 1]}</div><div class="wg-name">${esc(h.name)}</div></div>
    <div class="wg-mgrid">${cells}</div></div>`;
}

function heat4(h) {
  const t = today();
  const ws = weekStart();
  const cols = 17;
  const start = addDays(weekStartOf(t, ws), -7 * (cols - 1));
  let cells = '';
  for (let c = 0; c < cols; c++) for (let r = 0; r < 7; r++) {
    const k = addDays(start, c * 7 + r);
    cells += k > t ? '<i class="x"></i>' : `<i class="${progressOf(h, getVal(state.logs, h.id, k)) >= 1 ? 'on' : ''}"></i>`;
  }
  const i = streakInfo(h, state.logs, t, ws);
  return `<div class="wg l" style="${habitVars(h.color)}">
    <div class="wg-head">${chk(h)}<div class="grow" data-act="open-habit" data-id="${h.id}"><div class="wg-name">${esc(h.name)}</div><div class="wg-sub">Last 4 months</div></div>
    <div class="wg-n" style="font-size:16px;flex-direction:column;align-items:flex-end"><span>${i.current}${icon('local_fire_department')}</span><small>${i.unit === 'week' ? 'WEEKS' : 'DAYS'}</small></div></div>
    <div class="wg-heat" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${cells}</div></div>`;
}

function list(habits) {
  return `<div class="wg l"><div class="wg-name" style="margin-bottom:6px">Today</div>${habits.map((h) => `
    <div class="wg-list-row" style="${habitVars(h.color)}">${icon(h.icon, 'hab')}<span class="grow" data-act="open-habit" data-id="${h.id}">${esc(h.name)}</span>${chk(h)}</div>`).join('')}</div>`;
}

export default {
  id: 'widgets',
  render() {
    const hs = activeHabits();
    const body = hs.length < 1
      ? `<div class="empty"><p>Add a habit to preview widgets.</p></div>`
      : `<div class="wallpaper">
          ${small(hs[1 % hs.length])}${month(hs[0])}${small(hs[2 % hs.length])}
          ${heat4(hs[3 % hs.length])}
          ${small(hs[4 % hs.length])}${small(hs[5 % hs.length])}
          ${list(hs.slice(0, 4))}
        </div>`;
    return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Back">${icon('arrow_back')}</button><h1>Widgets</h1></div>
      <div class="scroll" data-keep="widgets">
        <p class="pad muted" style="margin:0 4px 12px;line-height:1.5">Streak, month, 4-month and habit list widgets. On your phone, long-press the home screen and add a ${esc(APP.name)} widget. Tap a check here to try it.</p>
        ${body}<div class="bottom-space"></div>
      </div>`;
  },
};
