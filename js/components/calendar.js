// Month calendar used for backdating habit logs and for picking dates.
import { addDays, addMonths, fromKey, monthLabel, weekdayOrder, todayKey, DOW_1, toKey } from '../core/dates.js';
import { icon, esc, habitVars } from '../core/dom.js';
import { openSheet } from './overlays.js';

export function calendarHTML({ month, ws = 1, today = todayKey(), isOn = () => false, isSel = () => false, isOff = () => false }) {
  const first = month.slice(0, 7) + '-01';
  const d0 = fromKey(first);
  const lead = (d0.getDay() - ws + 7) % 7;
  const days = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
  let cells = weekdayOrder(ws).map((d) => `<div class="cal-dow">${DOW_1[d]}</div>`).join('');
  for (let i = 0; i < lead; i++) cells += '<div></div>';
  for (let i = 0; i < days; i++) {
    const k = addDays(first, i);
    const cls = [isOff(k) ? 'off' : '', isSel(k) ? 'sel' : isOn(k) ? 'on' : '', k === today ? 'today' : ''].join(' ');
    cells += `<button class="cal-day ${cls}" data-day="${k}" ${isOff(k) ? 'disabled' : ''}>${i + 1}</button>`;
  }
  return `<div class="cal-head">
      <button data-cal="-1" aria-label="Previous month">${icon('chevron_left')}</button>
      <div class="title">${esc(monthLabel(first))}</div>
      <button data-cal="1" aria-label="Next month">${icon('chevron_right')}</button>
    </div>
    <div class="cal-grid">${cells}</div>`;
}

/**
 * Sheet with a live calendar. `opts.onDay(k)` handles taps; call `refresh()` after state changes.
 */
export function openCalendarSheet({ title = '', color, ws, isOn, isOff, onDay, legend = '', startMonth = todayKey() }) {
  let month = startMonth.slice(0, 7) + '-01';
  let api;
  const draw = () => {
    api.body.querySelector('.cal-wrap').innerHTML = calendarHTML({ month, ws, isOn, isOff });
  };
  api = openSheet({
    style: color ? habitVars(color) : '',
    html: `${title ? `<div class="sheet-title">${esc(title)}</div>` : ''}<div class="cal-wrap"></div>
      ${legend ? `<div class="cal-legend"><span><i></i>${esc(legend)}</span></div>` : ''}`,
    onMount: (a) => {
      a.body.addEventListener('click', (e) => {
        const nav = e.target.closest('[data-cal]');
        if (nav) { month = addMonths(month, Number(nav.dataset.cal)); draw(); return; }
        const day = e.target.closest('[data-day]');
        if (day && !day.disabled) onDay(day.dataset.day, () => draw());
      });
    },
  });
  draw();
  return { ...api, refresh: draw };
}

/** Single date picker. Resolves with 'YYYY-MM-DD' or null. */
export function pickDate({ value = todayKey(), min = null, max = null, ws = 1, title = 'Pick a date' }) {
  return new Promise((resolve) => {
    let result = null;
    let month = value.slice(0, 7) + '-01';
    const isOff = (k) => (min && k < min) || (max && k > max);
    const s = openSheet({
      html: `<div class="sheet-title">${esc(title)}</div><div class="cal-wrap"></div>
        <div class="row" style="margin-top:18px"><button class="btn block" data-quick="today">Today</button><button class="btn block" data-quick="yday">Yesterday</button></div>`,
      onMount: (api) => {
        api.body.addEventListener('click', (e) => {
          const nav = e.target.closest('[data-cal]');
          if (nav) { month = addMonths(month, Number(nav.dataset.cal)); draw(); return; }
          const q = e.target.closest('[data-quick]');
          if (q) {
            const k = q.dataset.quick === 'today' ? todayKey() : addDays(todayKey(), -1);
            if (!isOff(k)) { result = k; api.close(); }
            return;
          }
          const d = e.target.closest('[data-day]');
          if (d && !d.disabled) { result = d.dataset.day; api.close(); }
        });
      },
      onClose: () => resolve(result),
    });
    function draw() { s.body.querySelector('.cal-wrap').innerHTML = calendarHTML({ month, ws, isSel: (k) => k === value, isOff }); }
    draw();
  });
}

export { toKey };
