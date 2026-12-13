// Habit detail: colored header with stats and quick actions, checklist, and the habit's own timeline.
import { FEATURES } from '../config.js';
import { state, actions, habitById, valueOf, checksOf, weekStart, today, categoryById } from '../core/store.js';
import { streakInfo, efficiency, statusText, isDone, frequencyText } from '../core/stats.js';
import { fmtMedium, fmtTime } from '../core/dates.js';
import { icon, esc, fmtNum, habitVars } from '../core/dom.js';
import { timelineItems, timelineHTML, timelineActions } from '../components/timeline.js';
import { backdateSheet, habitMenu } from '../components/habit-ui.js';
import { openEntryEditor } from '../components/entry-editor.js';
import { openSheet } from '../components/overlays.js';
import { heatmap } from '../components/charts.js';
import { isDesktop } from '../core/layout.js';

function mainButton(h, k) {
  const v = valueOf(h.id, k);
  const done = isDone(h, v);
  const a = `data-act="tap" data-id="${h.id}" data-date="${k}"`;
  if (h.type === 'quit') return `<button class="dh-btn slip${v > 0 ? ' fill' : ''}" ${a}>${icon('close')}${v > 0 ? 'Slipped' : 'Log slip'}</button>`;
  if (done) {
    const label = h.type === 'measure' ? `${fmtNum(v)} ${esc(h.unit)}` : 'Done';
    return `<button class="dh-btn fill" ${a}>${icon('check_circle')}${label}</button>`;
  }
  if (h.type === 'count') return `<button class="dh-btn" ${a}>${icon('add')}${fmtNum(v)}/${fmtNum(h.target)}</button>`;
  if (h.type === 'measure') return `<button class="dh-btn" ${a}>${icon('edit')}Log</button>`;
  if (h.checklist && h.checklist.length) return `<button class="dh-btn" ${a}>${icon('checklist')}${checksOf(h.id, k).length}/${h.checklist.length}</button>`;
  return `<button class="dh-btn" ${a}>${icon('radio_button_unchecked')}Done</button>`;
}

function stat(n, unit, label) {
  return `<div><b>${n}${unit === 'week' ? '<small style="font-size:14px"> wk</small>' : ''}</b><span>${label}</span></div>`;
}

export default {
  id: 'habit',
  layout: 'detail',
  render({ params: [id] }) {
    const h = habitById(id);
    if (!h) return `<div class="topbar"><button class="icon-btn" data-act="back">${icon('arrow_back')}</button></div><div class="empty"><h2>Habit not found</h2><p>It may have been deleted.</p></div>`;
    const k = today();
    const ws = weekStart();
    const info = streakInfo(h, state.logs, k, ws);
    const eff = efficiency(h, state.logs, k, ws);
    const items = timelineItems({ habitId: id });
    const checks = checksOf(h.id, k);
    const checklist = h.type === 'yesno' && h.checklist && h.checklist.length ? `<div class="checklist-card">${h.checklist.map((it) => `
      <button class="cl-row ${checks.includes(it.id) ? 'on' : ''}" data-act="cl-toggle" data-item="${it.id}"><span class="cl-box">${checks.includes(it.id) ? icon('check') : ''}</span><span class="grow">${esc(it.text)}</span></button>`).join('')}</div>` : '';
    const desc = h.description ? `<div class="tl" style="padding-bottom:0"><div class="tl-item" style="margin:14px 0 0"><div class="tl-dot" style="background:var(--surface-3);color:var(--text)">${icon('info')}</div><div class="tl-desc">${esc(h.description)}</div></div></div>` : '';
    const tl = items.length ? timelineHTML(items) : `<div class="tl"><div class="tl-month">${h.archived ? 'Archived habit' : 'Your journey starts here'}</div>
      <div class="tl-item"><div class="tl-dot">${icon(h.icon)}</div><div class="tl-desc">Add notes to record how it's going. Streak milestones appear here automatically.</div></div></div>`;
    const deskHeat = isDesktop() ? `<div class="panel"><div class="panel-head"><h3>Last 6 months</h3><button class="link-btn" data-act="go" data-to="stats-${id}">All stats${icon('chevron_right')}</button></div>
      <div class="detail-heat"><div class="heat">${heatmap(h, state.logs, k, ws, 26)}</div></div></div>` : '';
    return `<div class="scroll" data-keep="habit-${id}" style="${habitVars(h.color)}"><div class="detail-wrap"><div class="detail-left">
      <div class="detail-head">
        <div class="dh-bar">
          <button class="icon-btn" data-act="back" aria-label="Back">${icon('arrow_back')}</button><span class="grow"></span>
          <button class="icon-btn" data-act="go" data-to="edit-${id}" aria-label="Edit habit">${icon('edit')}</button>
          <button class="icon-btn" data-act="go" data-to="stats-${id}" aria-label="Statistics">${icon('insert_chart')}</button>
          <button class="icon-btn" data-act="calendar" aria-label="Calendar">${icon('calendar_month')}</button>
          <button class="icon-btn sm" data-act="menu" aria-label="More">${icon('more_vert')}</button>
        </div>
        <div class="dh-hero">
          <div class="dh-tile">${icon(h.icon)}</div>
          <button class="dh-name" data-act="desc">${esc(h.name)}</button>
          <div><span class="dh-status">${h.archived ? `${icon('archive')}Archived` : esc(statusText(h, state.logs, k, ws))}</span></div>
        </div>
        <div class="dh-stats">${stat(info.current, info.unit, 'Current Streak')}${stat(info.best, info.unit, 'Best Streak')}<div><b>${Math.round(eff * 100)}%</b><span>Efficiency</span></div></div>
        <div class="dh-actions">
          ${mainButton(h, k)}
          <button class="dh-btn" data-act="add-note">${icon('note_add')}Add Note</button>
          ${FEATURES.media ? `<button class="dh-btn" data-act="add-photo" aria-label="Add photo">${icon('add_a_photo')}</button>` : ''}
        </div>
      </div>
      ${checklist}${deskHeat}</div>
      <div class="detail-right">${desc}${tl}</div></div>
      <div class="bottom-space"></div></div>`;
  },
  actions: {
    ...timelineActions,
    'add-note'(el, e, { params: [id] }) { openEntryEditor({ habitId: id, date: today() }); },
    'add-photo'(el, e, { params: [id] }) { openEntryEditor({ habitId: id, date: today(), autoPhoto: true }); },
    calendar(el, e, { params: [id] }) { backdateSheet(habitById(id)); },
    menu(el, e, { params: [id] }) { habitMenu(habitById(id)); },
    'cl-toggle'(el, e, { params: [id] }) {
      const k = today();
      const cur = checksOf(id, k);
      const ids = cur.includes(el.dataset.item) ? cur.filter((x) => x !== el.dataset.item) : [...cur, el.dataset.item];
      actions.setChecklist(id, k, ids);
    },
    desc(el, e, { params: [id] }) {
      const h = habitById(id);
      const cat = h.categoryId && categoryById(h.categoryId);
      const typeLabel = { yesno: 'Yes / No', count: `Count · goal ${fmtNum(h.target)} ${h.unit}`, measure: `Measure · goal ${fmtNum(h.target)} ${h.unit}`, quit: 'Quit habit' }[h.type];
      const row = (ic, label, val) => `<div class="item">${`<span class="lead">${icon(ic)}</span>`}<div class="txt"><div class="sub">${label}</div><div class="ttl">${esc(val)}</div></div></div>`;
      openSheet({
        style: habitVars(h.color),
        html: `<div class="sheet-title">${icon(h.icon)}<span class="grow">${esc(h.name)}</span></div>
          ${h.description ? `<p style="line-height:1.6;margin-bottom:16px">${esc(h.description)}</p>` : '<p class="muted" style="margin-bottom:16px">No description yet. Add one from Edit.</p>'}
          <div class="group" style="margin:0">
            ${row('repeat', 'Frequency', frequencyText(h))}
            ${row('category', 'Type', typeLabel)}
            ${row('event', 'Started', fmtMedium(h.startDate))}
            ${row('notifications', 'Reminders', h.reminders.length ? h.reminders.map(fmtTime).join(', ') : 'None')}
            ${row('label', 'Category', cat ? cat.name : 'None')}
          </div>
          <button class="btn block" style="margin-top:16px" data-edit>${icon('edit')}Edit habit</button>`,
        onMount: (api) => api.body.querySelector('[data-edit]').addEventListener('click', () => { api.close(); location.hash = `edit-${id}`; }),
      });
    },
  },
};
