// Shared habit widgets and interactions: the check/log button, tap logic for every habit
// type, checklist and value sheets, backdating calendar and the long-press quick menu.
import { state, actions, valueOf, checksOf, weekStart, activeHabits, habitById } from '../core/store.js';
import { progressOf, isDone, dayProgress, getVal } from '../core/stats.js';
import { todayKey, fmtMedium, fmtLong } from '../core/dates.js';
import { icon, esc, fmtNum, habitVars } from '../core/dom.js';
import { ring } from './charts.js';
import { openSheet, toast, confirmDialog, optionSheet } from './overlays.js';
import { openCalendarSheet } from './calendar.js';
import { confetti, confettiRain, vibrate } from './feedback.js';
import { go } from '../core/router.js';

let popKey = null;

export function checkButton(h, k, act = 'tap') {
  const v = valueOf(h.id, k);
  const p = progressOf(h, v);
  const locked = k > todayKey() || k < h.startDate ? ' locked' : '';
  const pop = popKey === `${h.id}|${k}` ? ' pop' : '';
  const attrs = `data-act="${act}" data-id="${h.id}" data-date="${k}"`;
  let cls = '';
  let inner = icon('check');
  let label = `Mark ${h.name} done`;
  if (h.type === 'quit') {
    cls = v > 0 ? 'quit done' : 'quit';
    inner = icon('close');
    label = v > 0 ? 'Remove slip' : 'Log a slip';
  } else if (p >= 1) {
    cls = 'done';
    label = `Undo ${h.name}`;
  } else if (h.type === 'count' || (h.type === 'measure' && p > 0)) {
    cls = 'ringed';
    inner = ring(p, { size: 42, stroke: 3.2 }) + icon('add');
    label = h.type === 'count' ? `Add one ${h.unit || ''}` : 'Log amount';
  } else if (h.type === 'measure') {
    cls = 'plus';
    inner = icon('add');
    label = 'Log amount';
  } else if (h.checklist && h.checklist.length) {
    const n = checksOf(h.id, k).length;
    if (n) { cls = 'ringed'; inner = ring(n / h.checklist.length, { size: 42, stroke: 3.2 }) + icon('check'); }
    label = 'Open checklist';
  }
  return `<button class="chk ${cls}${locked}${pop}" ${attrs} aria-label="${esc(label)}">${inner}</button>`;
}

function markDone(h, k, el) {
  popKey = `${h.id}|${k}`;
  setTimeout(() => { popKey = null; }, 600);
  vibrate(15);
  return el && el.isConnected ? el.getBoundingClientRect() : null;
}

function celebrate(h, k, rect, wasPerfect) {
  if (state.settings.confetti && rect) {
    confetti(rect.left + rect.width / 2, rect.top + rect.height / 2, [h.color, '#FFFFFF', h.color, '#FFDB0D'], 46);
  }
  const now = dayProgress(activeHabits(), state.logs, k, weekStart());
  if (!wasPerfect && now.perfect && k === todayKey()) {
    if (state.settings.confetti) confettiRain();
    toast('Perfect day! Every habit ticked off', { icon: 'star' });
  }
}

/** Main tap handler for a habit's check button. */
export async function tapHabit(id, k, el) {
  const h = habitById(id);
  if (!h) return;
  if (k > todayKey()) return toast("You can't log a future day", { icon: 'schedule' });
  if (k < h.startDate) return toast(`${h.name} starts on ${fmtMedium(h.startDate)}`, { icon: 'event' });
  const v = valueOf(h.id, k);
  const wasDone = isDone(h, v);
  const wasPerfect = dayProgress(activeHabits(), state.logs, k, weekStart()).perfect;

  if (h.type === 'quit') {
    if (v > 0) { await actions.setLog(h.id, k, 0); toast('Slip removed', { icon: 'undo' }); return; }
    const ok = await confirmDialog('Log a slip?', `This resets your <b>${esc(h.name)}</b> streak. Tomorrow is a fresh start.`, 'Log slip');
    if (ok) {
      await actions.setLog(h.id, k, 1);
      toast('Slip logged', { icon: 'close', action: 'Undo', onAction: () => actions.setLog(h.id, k, 0) });
    }
    return;
  }
  if (h.type === 'measure') return valueSheet(h, k, el);
  if (h.type === 'yesno' && h.checklist && h.checklist.length) return checklistSheet(h, k, el);

  let next;
  if (h.type === 'count') next = wasDone ? 0 : v + 1;
  else next = wasDone ? 0 : 1;
  const finishing = !wasDone && isDone(h, next);
  const rect = finishing ? markDone(h, k, el) : null;
  await actions.setLog(h.id, k, next);
  if (finishing) celebrate(h, k, rect, wasPerfect);
  if (h.type === 'count' && wasDone) toast(`${h.name} reset to 0`, { icon: 'restart_alt', action: 'Undo', onAction: () => actions.setLog(h.id, k, v) });
}

/** Amount entry for Measure (and manual edits for Count). */
export function valueSheet(h, k, el) {
  const v = getVal(state.logs, h.id, k);
  const wasPerfect = dayProgress(activeHabits(), state.logs, k, weekStart()).perfect;
  const quick = h.type === 'count' ? [1, 2, 5] : [Math.round(h.target * 0.1), Math.round(h.target * 0.25), Math.round(h.target * 0.5)].filter((x) => x > 0);
  openSheet({
    style: habitVars(h.color),
    html: `<div class="sheet-title">${icon(h.icon)}<span class="grow">${esc(h.name)}</span></div>
      <p class="muted" style="margin:-8px 0 16px">${esc(fmtLong(k))} · Goal ${fmtNum(h.target)} ${esc(h.unit)}</p>
      <form>
        <div class="row"><input class="input big grow" name="v" type="number" inputmode="decimal" step="any" min="0" value="${v || ''}" placeholder="0">
        <span class="muted" style="font-size:16px">${esc(h.unit)}</span></div>
        <div class="chips" style="margin-top:12px">
          ${quick.map((q) => `<button type="button" class="chip" data-add="${q}">+${fmtNum(q)}</button>`).join('')}
          <button type="button" class="chip" data-set="${h.target}">${icon('flag')}Goal</button>
          <button type="button" class="chip" data-set="0">Clear</button>
        </div>
        <button class="btn primary block" style="margin-top:20px">Save</button>
      </form>`,
    onMount: (api) => {
      const f = api.body.querySelector('form');
      const inp = f.querySelector('input');
      setTimeout(() => inp.focus(), 280);
      f.addEventListener('click', (e) => {
        const a = e.target.closest('[data-add]');
        const s = e.target.closest('[data-set]');
        if (a) inp.value = (Number(inp.value) || 0) + Number(a.dataset.add);
        if (s) inp.value = s.dataset.set === '0' ? '' : s.dataset.set;
      });
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const n = Math.max(0, Number(inp.value) || 0);
        api.close();
        const finishing = !isDone(h, v) && isDone(h, n);
        const rect = finishing ? markDone(h, k, el) : null;
        await actions.setLog(h.id, k, n);
        if (finishing) celebrate(h, k, rect, wasPerfect);
      });
    },
  });
}

/** Checklist habit: completes when every item is ticked. */
export function checklistSheet(h, k, el) {
  const wasPerfect = dayProgress(activeHabits(), state.logs, k, weekStart()).perfect;
  const body = () => {
    const done = checksOf(h.id, k);
    return `<div class="sheet-title">${icon(h.icon)}<span class="grow">${esc(h.name)}</span><span class="muted small">${done.length}/${h.checklist.length}</span></div>
      <p class="muted" style="margin:-8px 0 12px">${esc(fmtLong(k))}</p>
      <div class="checklist-card" style="margin:0">${h.checklist.map((it) => `
        <button class="cl-row ${done.includes(it.id) ? 'on' : ''}" data-item="${it.id}"><span class="cl-box">${done.includes(it.id) ? icon('check') : ''}</span><span class="grow">${esc(it.text)}</span></button>`).join('')}</div>
      <div class="row" style="margin-top:16px"><button class="btn block" data-all="1">${icon('done_all')}Tick all</button><button class="btn block" data-all="0">Clear</button></div>`;
  };
  const s = openSheet({
    style: habitVars(h.color),
    html: body(),
    onMount: (api) => {
      api.body.onclick = async (e) => {
        const it = e.target.closest('[data-item]');
        const all = e.target.closest('[data-all]');
        if (!it && !all) return;
        const before = checksOf(h.id, k);
        let ids;
        if (all) ids = all.dataset.all === '1' ? h.checklist.map((c) => c.id) : [];
        else ids = before.includes(it.dataset.item) ? before.filter((x) => x !== it.dataset.item) : [...before, it.dataset.item];
        const finishing = ids.length === h.checklist.length && before.length !== h.checklist.length;
        const rect = finishing ? markDone(h, k, el) : null;
        await actions.setChecklist(h.id, k, ids);
        api.body.innerHTML = body();
        if (finishing) { celebrate(h, k, rect, wasPerfect); setTimeout(() => s.close(), 350); }
      };
    },
  });
}

/** Backdating calendar: tap any past day to log it. */
export function backdateSheet(h) {
  const isOn = (k) => (h.type === 'quit' ? k >= h.startDate && k <= todayKey() && !getVal(state.logs, h.id, k) : isDone(h, getVal(state.logs, h.id, k)));
  const cal = openCalendarSheet({
    title: h.name,
    color: h.color,
    ws: weekStart(),
    isOn,
    isOff: (k) => k > todayKey(),
    legend: h.type === 'quit' ? 'Clean day (tap to log a slip)' : 'Completed',
    onDay: async (k, refresh) => {
      if (k < h.startDate) {
        const ok = await confirmDialog('Start earlier?', `${esc(h.name)} starts on ${fmtMedium(h.startDate)}. Move the start date to ${fmtMedium(k)}?`, 'Move start date', 'primary');
        if (!ok) return;
        await actions.saveHabit({ ...h, startDate: k });
      }
      const v = getVal(state.logs, h.id, k);
      if (h.type === 'quit') await actions.setLog(h.id, k, v > 0 ? 0 : 1);
      else if (h.type === 'count' || h.type === 'measure') { cal.close(); valueSheet(h, k); return; }
      else if (h.checklist && h.checklist.length) await actions.setChecklist(h.id, k, isDone(h, v) ? [] : h.checklist.map((c) => c.id));
      else await actions.setLog(h.id, k, isDone(h, v) ? 0 : 1);
      refresh();
    },
  });
  return cal;
}

/** Long-press / overflow menu for a habit. */
export async function habitMenu(h) {
  const choice = await optionSheet({
    title: h.name,
    options: [
      { value: 'open', label: 'Open habit', icon: 'open_in_new' },
      { value: 'note', label: 'Add a note', icon: 'note_add' },
      { value: 'calendar', label: 'Log another day', icon: 'calendar_month' },
      { value: 'stats', label: 'Statistics', icon: 'insert_chart' },
      { value: 'edit', label: 'Edit habit', icon: 'edit' },
      { value: 'archive', label: 'Archive', icon: 'archive' },
      { value: 'delete', label: 'Delete', icon: 'delete', danger: true },
    ],
  });
  if (!choice) return;
  if (choice === 'open') go(`habit-${h.id}`);
  if (choice === 'note') { const { openEntryEditor } = await import('./entry-editor.js'); openEntryEditor({ habitId: h.id }); }
  if (choice === 'calendar') backdateSheet(h);
  if (choice === 'stats') go(`stats-${h.id}`);
  if (choice === 'edit') go(`edit-${h.id}`);
  if (choice === 'archive') archiveHabit(h);
  if (choice === 'delete') deleteHabit(h);
}

export async function archiveHabit(h) {
  await actions.archiveHabit(h.id, true);
  toast(`${h.name} archived`, { icon: 'archive', action: 'Undo', onAction: () => actions.archiveHabit(h.id, false) });
}

export async function deleteHabit(h, after) {
  const ok = await confirmDialog(`Delete ${h.name}?`, 'All check-ins, streaks and journal notes for this habit will be removed. This can\'t be undone. Archive it instead to keep the history.');
  if (!ok) return false;
  await actions.deleteHabit(h.id);
  toast('Habit deleted', { icon: 'delete' });
  after && after();
  return true;
}
