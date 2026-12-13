// Create / edit habit form.
import { state, actions, habitById, weekStart, today, activeHabits } from '../core/store.js';
import { fmtMedium, fmtTime, DOW_1, weekdayOrder } from '../core/dates.js';
import { icon, esc, uid, habitVars, fmtNum } from '../core/dom.js';
import { PALETTE, HABIT_TYPES } from '../config.js';
import { pickIcon } from '../components/icon-picker.js';
import { pickDate } from '../components/calendar.js';
import { promptSheet, toast, confirmDialog } from '../components/overlays.js';
import { deleteHabit } from '../components/habit-ui.js';
import { back, go } from '../core/router.js';
import { editCategory } from './categories.js';

const TEMPLATES = [
  { name: 'Drink water', icon: 'water_drop', color: '#4AB3D4', type: 'count', target: 8, unit: 'Glasses' },
  { name: 'Read 10 pages', icon: 'menu_book', color: '#F2A03D', type: 'measure', target: 10, unit: 'Pages' },
  { name: 'Workout', icon: 'fitness_center', color: '#FFDB0D', type: 'yesno', frequency: { kind: 'perWeek', times: 3 } },
  { name: 'Meditate', icon: 'self_improvement', color: '#B45CF0', type: 'yesno' },
  { name: 'Walk 10k steps', icon: 'directions_walk', color: '#3FB59B', type: 'measure', target: 10000, unit: 'Steps' },
  { name: 'No sugar', icon: 'no_food', color: '#FA4D56', type: 'quit' },
  { name: 'Journal', icon: 'edit_note', color: '#E0646F', type: 'yesno' },
  { name: 'Sleep by 11', icon: 'bedtime', color: '#8D7CF0', type: 'yesno' },
];

let draft = null;
let original = null;

function freshDraft() {
  const used = new Set(activeHabits().map((h) => h.color));
  return {
    id: uid('h-'), name: '', description: '', icon: 'check_circle',
    color: PALETTE.find((c) => !used.has(c)) || PALETTE[0],
    type: 'yesno', target: 1, unit: '', frequency: { kind: 'daily' },
    startDate: today(), reminders: [], categoryId: state.ui.categoryFilter || null,
    checklist: [], archived: false, order: 0, createdAt: new Date().toISOString(),
  };
}

function previewHTML(d) {
  const sub = d.type === 'count' || d.type === 'measure' ? `0/${fmtNum(d.target || 0)} ${d.unit}` : d.type === 'quit' ? 'Streak: 0 days' : 'Streak: 0 days';
  const btn = d.type === 'quit' ? `<span class="chk quit">${icon('close')}</span>` : d.type === 'measure' ? `<span class="chk plus">${icon('add')}</span>` : `<span class="chk">${icon(d.type === 'count' ? 'add' : 'check')}</span>`;
  return `<div class="hcard-top"><div class="hicon">${icon(d.icon)}</div>
    <div class="htext"><div class="hname">${esc(d.name || 'Habit name')}</div><div class="hsub">${esc(sub)}</div></div>
    <span class="tint-btn">${icon('note_add')}</span>${btn}</div>`;
}

function freqSection(d) {
  if (d.type === 'quit') return '<p class="hint">Quit habits are tracked every day. Each clean day adds to your streak.</p>';
  const f = d.frequency;
  const kinds = [['daily', 'Daily'], ['weekdays', 'Days'], ['perWeek', 'Weekly'], ['interval', 'Interval']];
  let extra = '';
  if (f.kind === 'weekdays') extra = `<div class="days-pick">${weekdayOrder(weekStart()).map((dd) => `<button type="button" class="${f.days.includes(dd) ? 'on' : ''}" data-act="day" data-d="${dd}" aria-pressed="${f.days.includes(dd)}">${DOW_1[dd]}</button>`).join('')}</div>`;
  if (f.kind === 'perWeek') extra = `<div class="freq-extra"><div class="stepper"><button type="button" data-act="times" data-d="-1" aria-label="Fewer">${icon('remove')}</button><output>${f.times}</output><button type="button" data-act="times" data-d="1" aria-label="More">${icon('add')}</button></div><span>times a week, any days</span></div>`;
  if (f.kind === 'interval') extra = `<div class="freq-extra"><span>Every</span><div class="stepper"><button type="button" data-act="every" data-d="-1" aria-label="Less often">${icon('remove')}</button><output>${f.every}</output><button type="button" data-act="every" data-d="1" aria-label="More often">${icon('add')}</button></div><span>days</span></div>`;
  return `<div class="seg wide">${kinds.map(([k, l]) => `<button type="button" class="${f.kind === k ? 'on' : ''}" data-act="freq" data-v="${k}">${l}</button>`).join('')}</div>${extra}`;
}

function formHTML(d, editing) {
  const cats = state.categories;
  return `<div class="topbar">
      <button class="icon-btn" data-act="close" aria-label="Close">${icon('close')}</button>
      <h1>${editing ? 'Edit habit' : 'New habit'}</h1>
      <button class="pill-btn" data-act="save">Save</button>
    </div>
    <div class="scroll" data-keep="form"><form class="form" onsubmit="return false" style="${habitVars(d.color)}">
      <article class="hcard" data-preview>${previewHTML(d)}</article>

      ${editing ? '' : `<div class="field"><span class="field-label">Quick start</span><div class="chips scroll-x">${TEMPLATES.map((t, i) => `<button type="button" class="chip" data-act="template" data-i="${i}">${icon(t.icon)}${esc(t.name)}</button>`).join('')}</div></div>`}

      <label class="field"><span class="field-label">Name</span>
        <input class="input big" data-input="name" value="${esc(d.name)}" placeholder="e.g. Read 10 pages" maxlength="60" autocomplete="off"></label>

      <label class="field"><span class="field-label">Description <span class="dim">Optional</span></span>
        <textarea class="input" data-input="description" rows="2" placeholder="Why does this habit matter to you?" maxlength="400">${esc(d.description)}</textarea></label>

      <div class="field"><span class="field-label">Icon & color</span>
        <div class="icon-row"><button type="button" class="icon-tile" data-act="pick-icon" aria-label="Change icon">${icon(d.icon)}<span class="edit-badge">${icon('edit')}</span></button>
        <div class="swatches">${PALETTE.map((c) => `<button type="button" class="swatch ${c === d.color ? 'on' : ''}" style="${habitVars(c)}" data-act="color" data-c="${c}" aria-label="Color ${c}">${c === d.color ? icon('check') : ''}</button>`).join('')}</div></div></div>

      <div class="field"><span class="field-label">Habit type</span>
        <div class="type-grid">${HABIT_TYPES.map((t) => `<button type="button" class="type-opt ${d.type === t.id ? 'on' : ''}" data-act="type" data-v="${t.id}" aria-pressed="${d.type === t.id}">${icon(t.icon)}<div><b>${t.label}</b><span>${t.sub}</span></div></button>`).join('')}</div>
        ${d.type === 'count' || d.type === 'measure' ? `<div class="goal-row"><input class="input" type="number" inputmode="decimal" min="1" step="any" data-input="target" value="${d.target}" aria-label="Daily goal"><input class="input" data-input="unit" value="${esc(d.unit)}" placeholder="${d.type === 'count' ? 'Glasses, pages, reps…' : 'Steps, minutes, km…'}" maxlength="20" aria-label="Unit"></div>
          <p class="hint">Daily goal${d.type === 'count' ? '. Each tap adds one.' : '. Log the amount you did each day.'}</p>` : ''}
      </div>

      <div class="field"><span class="field-label">Frequency</span>${freqSection(d)}</div>

      <div class="field"><span class="field-label">Start date</span>
        <button type="button" class="row-btn" data-act="start">${icon('event')}<span>Starts</span><span class="val">${d.startDate === today() ? 'Today' : esc(fmtMedium(d.startDate))}</span></button>
        <p class="hint">Pick an earlier date to backfill your history.</p></div>

      <div class="field"><span class="field-label">Reminders</span>
        <div class="chips">${d.reminders.map((r, i) => `<span class="chip time-chip">${icon('notifications')}${fmtTime(r)}<button type="button" data-act="rm-reminder" data-i="${i}" aria-label="Remove reminder">${icon('close')}</button></span>`).join('')}
        <button type="button" class="chip outline" data-act="add-reminder">${icon('add_alert')}Add reminder</button></div></div>

      <div class="field"><span class="field-label">Category</span>
        <div class="chips"><button type="button" class="chip ${!d.categoryId ? 'on' : ''}" data-act="cat" data-v="">None</button>
        ${cats.map((c) => `<button type="button" class="chip ${d.categoryId === c.id ? 'on' : ''}" data-act="cat" data-v="${c.id}" style="--c:${c.color}"><span class="dot"></span>${esc(c.name)}</button>`).join('')}
        <button type="button" class="chip outline" data-act="new-cat">${icon('add')}New</button></div></div>

      ${d.type === 'yesno' ? `<div class="field"><span class="field-label">Checklist <span class="dim">Optional</span></span>
        ${d.checklist.map((c, i) => `<div class="cl-edit">${icon('check_box_outline_blank', 'dim')}<input data-input="cl" data-i="${i}" value="${esc(c.text)}" maxlength="80" aria-label="Step ${i + 1}"><button type="button" class="icon-btn sm" data-act="cl-rm" data-i="${i}" aria-label="Remove step">${icon('close')}</button></div>`).join('')}
        <div class="cl-edit">${icon('add', 'dim')}<input data-input="cl-new" data-keys placeholder="Add a step" maxlength="80" enterkeyhint="done"><button type="button" class="icon-btn sm" data-act="cl-add" aria-label="Add step">${icon('keyboard_return')}</button></div>
        <p class="hint">The habit is completed once every step is ticked.</p></div>` : ''}

      ${editing ? `<div class="danger-zone">
        <button type="button" class="btn block" data-act="archive">${icon(d.archived ? 'unarchive' : 'archive')}${d.archived ? 'Restore from archive' : 'Archive habit'}</button>
        <button type="button" class="btn danger block" data-act="delete">${icon('delete')}Delete habit</button></div>` : ''}
    </form></div>`;
}

export default {
  id: 'habit-form',
  live: false, // don't re-render on store changes while typing
  render(ctx) {
    const id = ctx.params[0];
    if (ctx.isNew || !draft) {
      const h = id && habitById(id);
      original = h ? JSON.parse(JSON.stringify(h)) : null;
      draft = h ? JSON.parse(JSON.stringify(h)) : freshDraft();
    }
    return formHTML(draft, !!original);
  },
  inputs: {
    name(el, e, ctx) { draft.name = el.value; ctx.root.querySelector('[data-preview]').innerHTML = previewHTML(draft); },
    description(el) { draft.description = el.value; },
    target(el, e, ctx) { draft.target = Number(el.value) || 0; ctx.root.querySelector('[data-preview]').innerHTML = previewHTML(draft); },
    unit(el, e, ctx) { draft.unit = el.value; ctx.root.querySelector('[data-preview]').innerHTML = previewHTML(draft); },
    cl(el) { draft.checklist[Number(el.dataset.i)].text = el.value; },
    'cl-new'(el, e, ctx) { if (e.type === 'keydown' && e.key === 'Enter') { e.preventDefault(); addStep(ctx); } },
  },
  actions: {
    async close(el, e) {
      const dirty = JSON.stringify(draft) !== JSON.stringify(original || {}) && (original || draft.name);
      if (dirty && !(await confirmDialog('Discard changes?', 'Your edits to this habit will be lost.', 'Discard'))) return;
      draft = null;
      back();
    },
    template(el, e, ctx) {
      const t = TEMPLATES[Number(el.dataset.i)];
      Object.assign(draft, { target: 1, unit: '', frequency: { kind: 'daily' }, ...JSON.parse(JSON.stringify(t)) });
      ctx.rerender();
    },
    async 'pick-icon'(el, e, ctx) { const n = await pickIcon(draft.icon, draft.color); if (n) { draft.icon = n; ctx.rerender(); } },
    color(el, e, ctx) { draft.color = el.dataset.c; ctx.rerender(); },
    type(el, e, ctx) {
      draft.type = el.dataset.v;
      if ((draft.type === 'count' || draft.type === 'measure') && draft.target <= 1) draft.target = draft.type === 'count' ? 8 : 30;
      if (draft.type === 'quit') draft.frequency = { kind: 'daily' };
      ctx.rerender();
    },
    freq(el, e, ctx) {
      const k = el.dataset.v;
      if (k === 'daily') draft.frequency = { kind: 'daily' };
      if (k === 'weekdays') draft.frequency = { kind: 'weekdays', days: [1, 2, 3, 4, 5] };
      if (k === 'perWeek') draft.frequency = { kind: 'perWeek', times: 3 };
      if (k === 'interval') draft.frequency = { kind: 'interval', every: 2 };
      ctx.rerender();
    },
    day(el, e, ctx) {
      const d = Number(el.dataset.d);
      const days = draft.frequency.days;
      draft.frequency.days = days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort();
      ctx.rerender();
    },
    times(el, e, ctx) { draft.frequency.times = Math.min(7, Math.max(1, draft.frequency.times + Number(el.dataset.d))); ctx.rerender(); },
    every(el, e, ctx) { draft.frequency.every = Math.min(30, Math.max(2, draft.frequency.every + Number(el.dataset.d))); ctx.rerender(); },
    async start(el, e, ctx) {
      const k = await pickDate({ value: draft.startDate, max: today(), ws: weekStart(), title: 'Start date' });
      if (k) { draft.startDate = k; ctx.rerender(); }
    },
    async 'add-reminder'(el, e, ctx) {
      const v = await promptSheet({ title: 'Remind me at', type: 'time', value: '08:00', confirm: 'Add reminder' });
      if (!v) return;
      if (!draft.reminders.includes(v)) draft.reminders = [...draft.reminders, v].sort();
      ctx.rerender();
      if (!state.settings.reminders) toast('Reminders are off in Settings', { icon: 'notifications_off' });
      else if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
    },
    'rm-reminder'(el, e, ctx) { draft.reminders.splice(Number(el.dataset.i), 1); ctx.rerender(); },
    cat(el, e, ctx) { draft.categoryId = el.dataset.v || null; ctx.rerender(); },
    async 'new-cat'(el, e, ctx) { const c = await editCategory(); if (c) { draft.categoryId = c.id; ctx.rerender(); } },
    'cl-add'(el, e, ctx) { addStep(ctx); },
    'cl-rm'(el, e, ctx) { draft.checklist.splice(Number(el.dataset.i), 1); ctx.rerender(); },
    async archive() {
      await actions.archiveHabit(draft.id, !draft.archived);
      toast(draft.archived ? 'Habit restored' : 'Habit archived', { icon: draft.archived ? 'unarchive' : 'archive' });
      draft = null;
      go('home', { replace: true });
    },
    async delete() {
      const h = habitById(draft.id);
      if (await deleteHabit(h)) { draft = null; go('home', { replace: true }); }
    },
    async save(el, e, ctx) {
      draft.name = draft.name.trim();
      draft.checklist = draft.checklist.filter((c) => c.text.trim());
      const nameInput = ctx.root.querySelector('[data-input="name"]');
      if (!draft.name) { toast('Give your habit a name', { icon: 'edit' }); nameInput && nameInput.focus(); return; }
      if ((draft.type === 'count' || draft.type === 'measure') && !(draft.target > 0)) return toast('Set a daily goal above 0', { icon: 'flag' });
      if (draft.frequency.kind === 'weekdays' && !draft.frequency.days.length) return toast('Pick at least one day', { icon: 'event' });
      if (draft.type !== 'count' && draft.type !== 'measure') { draft.target = 1; }
      if (draft.type !== 'yesno') draft.checklist = [];
      const editing = !!original;
      const saved = draft;
      draft = null;
      await actions.saveHabit(saved);
      toast(editing ? 'Habit updated' : `${saved.name} added`, { icon: 'check_circle' });
      if (editing) back(); else go('home', { replace: true });
    },
  },
};

function addStep(ctx) {
  const inp = ctx.root.querySelector('[data-input="cl-new"]');
  const text = inp.value.trim();
  if (!text) return;
  draft.checklist.push({ id: uid('c-'), text });
  ctx.rerender();
  const again = ctx.root.querySelector('[data-input="cl-new"]');
  again && again.focus();
}
