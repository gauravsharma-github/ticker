// Home tab: header, week strip and the three home views (Streak, List, Agenda).
import { FEATURES } from '../config.js';
import { headSyncHTML } from '../components/sync.js';
import { state, actions, activeHabits, weekStart, today, categoryById } from '../core/store.js';
import { dayProgress, subtitle, isDueOn, overallScore, getVal, progressOf, isScheduled, isDone, countsOn, streakInfo, plural } from '../core/stats.js';
import { addDays, weekStartOf, headerParts, DOW, dow, dayNum, fmtLong, fmtShort, diffDays } from '../core/dates.js';
import { icon, esc, habitVars } from '../core/dom.js';
import { ring, heatmap, smallGauge, bandColor } from '../components/charts.js';
import { ACHIEVEMENTS } from '../core/achievements.js';
import { isDesktop, hasRail } from '../core/layout.js';
import { checkButton } from '../components/habit-ui.js';
import { popover, optionSheet, toast } from '../components/overlays.js';
import { openEntryEditor } from '../components/entry-editor.js';
import { HOME_VIEWS } from '../config.js';
import { go } from '../core/router.js';

const VIEW_ICON = { streak: 'view_list', list: 'view_agenda', agenda: 'view_agenda' };

export function homeHeader(sel, { circle = false, extra = '', menuAct = 'view-menu', menuIcon } = {}) {
  const { lead, rest } = headerParts(sel, today());
  const c = circle ? ' circle' : '';
  const isToday = sel === today();
  return `<header class="home-head">
    <h1 class="home-title">${isToday ? `${esc(lead)} <span class="muted">${esc(rest)}</span>`
      : `<button data-act="jump-today" aria-label="Back to today">${esc(lead)} <span class="muted">${esc(rest)}</span></button>`}</h1>
    <div class="head-actions">${headSyncHTML()}${extra}
      <button class="icon-btn${c}" data-act="${menuAct}" aria-label="Change view">${icon(menuIcon || VIEW_ICON[state.settings.homeView] || 'view_list')}</button>
      <button class="icon-btn${c}" data-act="go" data-to="app-settings" aria-label="Settings">${icon('settings')}</button>
    </div></header>`;
}

export function weekStrip(sel, habits) {
  const ws = weekStart();
  const t = today();
  const start = weekStartOf(sel, ws);
  let out = '';
  for (let i = 0; i < 7; i++) {
    const k = addDays(start, i);
    const p = k > t ? 0 : dayProgress(habits, state.logs, k, ws).value;
    out += `<div class="wday${k === t ? ' today' : ''}${k === sel ? ' sel' : ''}${k > t ? ' future' : ''}">
      <span class="lbl">${DOW[dow(k)]}</span>
      <button class="rbtn" data-act="select-date" data-date="${k}" aria-label="${esc(fmtLong(k))}, ${Math.round(p * 100)}% done">${ring(p)}<span>${dayNum(k)}</span></button></div>`;
  }
  return `<div class="week" data-swipe="week">${out}</div>`;
}

function emptyState() {
  return `<div class="empty"><div class="art">${icon('task_alt')}</div>
    <h2>Start your first habit</h2>
    <p>Small things, done daily. Tap + to add a habit, or explore the app with sample data.</p>
    <div class="row"><button class="btn primary" data-act="go" data-to="new-habit">${icon('add')}Add habit</button>
    <button class="btn" data-act="load-sample">Load sample habits</button></div></div>`;
}

// ---------- Streak view ----------
function heatCols() {
  const w = Math.min(document.getElementById('view').clientWidth || 390, 760);
  return Math.max(8, Math.floor((w - 60 + 4.5) / 15));
}

function streakView(habits, sel) {
  const ws = weekStart();
  const cols = isDesktop() ? 44 : heatCols();
  return `<div class="cards">${habits.map((h) => `<article class="hcard" style="${habitVars(h.color)}">
    <div class="hcard-top">
      <div class="hicon" data-act="open-habit" data-id="${h.id}" data-long="habit">${icon(h.icon)}</div>
      <div class="htext" data-act="open-habit" data-id="${h.id}" data-long="habit"><div class="hname">${esc(h.name)}</div><div class="hsub">${esc(subtitle(h, state.logs, sel, ws))}</div></div>
      <button class="tint-btn" data-act="add-note" data-id="${h.id}" aria-label="Add a note to ${esc(h.name)}">${icon('note_add')}</button>
      ${checkButton(h, sel)}
    </div>
    <div class="heat-wrap" data-act="open-habit" data-id="${h.id}" data-long="habit" aria-hidden="true"><div class="heat">${heatmap(h, state.logs, today(), ws, cols)}</div></div>
  </article>`).join('')}</div>`;
}

// ---------- List view ----------
function listView(habits, sel) {
  const t = today();
  const ws = weekStart();
  const earliest = habits.reduce((m, h) => (h.startDate < m ? h.startDate : m), t);
  const span = Math.min(120, Math.max(14, diffDays(earliest, t) + 1));
  const days = Array.from({ length: span }, (_, i) => addDays(t, i - span + 1));
  const names = habits.map((h) => `<button class="lv-pill" data-act="open-habit" data-id="${h.id}" data-long="habit"><span>${esc(h.name)}</span></button>`).join('');
  const cols = days.map((k) => {
    const p = dayProgress(habits, state.logs, k, ws).value;
    let col = `<div class="lv-dlabel${k === t ? ' today' : ''}">${DOW[dow(k)]}</div>
      <div class="lv-ring wday${k === sel ? ' sel' : ''}"><button class="rbtn" data-act="select-date" data-date="${k}" aria-label="${esc(fmtLong(k))}">${ring(p, { size: 38, stroke: 3.2 })}<span>${dayNum(k)}</span></button></div>`;
    for (const h of habits) {
      const v = getVal(state.logs, h.id, k);
      const pr = progressOf(h, v);
      let cls = 'lv-cell';
      let style = habitVars(h.color);
      if (k < h.startDate) cls += ' pre';
      else if (pr >= 1) cls += ' on';
      else if (pr > 0 && h.type !== 'quit') style += `;background:color-mix(in srgb, var(--c) ${Math.round(18 + pr * 60)}%, var(--surface))`;
      else if (!isScheduled(h, k)) cls += ' na';
      col += `<button class="${cls}" style="${style}" data-act="tap" data-id="${h.id}" data-date="${k}" aria-label="${esc(h.name)}, ${esc(fmtLong(k))}${pr >= 1 ? ', done' : ''}"></button>`;
    }
    return col;
  }).join('');
  return `<div class="lv">
    <div class="lv-names"><div class="lv-spacer"></div><div class="lv-pill head">Habits</div>${names}</div>
    <div class="lv-days hscroll" data-keep="lv" data-end>
      <div class="lv-grid" style="--rows:${habits.length}">${cols}</div>
    </div></div><div class="bottom-space"></div>`;
}

// ---------- Agenda view ----------
function agendaView(all, sel, desk = false) {
  const ws = weekStart();
  const { agendaFilter, categoryFilter } = state.ui;
  const cat = categoryFilter && categoryById(categoryFilter);
  const scoped = cat ? all.filter((h) => h.categoryId === cat.id) : all;
  const due = scoped.filter((h) => isDueOn(h, state.logs, sel, ws));
  const list = agendaFilter === 'due' ? due : scoped;
  const score = overallScore(all, state.logs, today());
  const rows = list.map((h) => `<div class="arow" style="${habitVars(h.color)}" data-act="open-habit" data-id="${h.id}" data-long="habit">
      <div class="hicon">${icon(h.icon)}</div>
      <div class="htext"><div class="hname">${esc(h.name)}</div><div class="hsub">${esc(subtitle(h, state.logs, sel, ws))}</div></div>
      ${checkButton(h, sel)}
    </div>`).join('');
  const empty = agendaFilter === 'due'
    ? `<div class="empty" style="padding-top:30px"><div class="art">${icon('celebration')}</div><h2>All done</h2><p>Nothing left for ${sel === today() ? 'today' : 'this day'}. Enjoy the rest of it.</p></div>`
    : `<div class="empty" style="padding-top:30px"><p>No habits in this category yet.</p></div>`;
  return `<div class="ag-filters">
      <div><div class="lbl">Filter</div><div class="ag-left">
        <div class="seg" role="tablist"><button class="${agendaFilter === 'all' ? 'on' : ''}" data-act="agenda-filter" data-v="all">All (${scoped.length})</button><button class="${agendaFilter === 'due' ? 'on' : ''}" data-act="agenda-filter" data-v="due">Due (${due.length})</button></div>
        ${state.categories.length ? `<button class="cat-select${cat ? ' on' : ''}" data-act="cat-filter" aria-label="Filter by category">${cat ? `<span>${esc(cat.name)}</span>` : icon('label')}${icon('arrow_drop_down')}</button>` : ''}
      </div></div>
      ${desk ? '' : `<div class="right"><div class="lbl">Habit Score</div><button class="score-pill" data-act="go" data-to="score">${icon('speed')}${score.toFixed(1)}%</button></div>`}
    </div>${list.length ? `<div class="agenda-grid">${rows}</div>` : empty}<div class="bottom-space"></div>`;
}

// ---------- Desktop dashboard ----------
function kpis(habits, sel) {
  const t = today();
  const ws = weekStart();
  const rel = habits.filter((h) => countsOn(h, state.logs, sel, ws));
  const done = rel.filter((h) => isDone(h, getVal(state.logs, h.id, sel))).length;
  const dp = dayProgress(habits, state.logs, sel, ws).value;
  const score = overallScore(habits, state.logs, t);
  let best = null;
  for (const h of habits) {
    const i = streakInfo(h, state.logs, t, ws);
    const days = i.unit === 'week' ? i.current * 7 : i.current;
    if (i.current > 0 && (!best || days > best.days)) best = { h, i, days };
  }
  const wk = weekStartOf(sel, ws);
  let checks = 0;
  const bars = Array.from({ length: 7 }, (_, n) => {
    const k = addDays(wk, n);
    if (k > t) return '<i class="dim" style="height:8%"></i>';
    for (const h of habits) if (h.type !== 'quit' && isDone(h, getVal(state.logs, h.id, k))) checks++;
    const v = dayProgress(habits, state.logs, k, ws).value;
    return `<i class="${k === sel ? 'sel' : ''}" style="height:${Math.max(8, v * 100)}%" title="${DOW[dow(k)]}: ${Math.round(v * 100)}%"></i>`;
  }).join('');
  return `<div class="kpis">
    <div class="kpi"><div class="kpi-ring">${ring(dp, { size: 64, stroke: 6 })}<span>${Math.round(dp * 100)}%</span></div>
      <div><span class="kpi-label">${sel === t ? "Today's progress" : `${DOW[dow(sel)]} ${fmtShort(sel)}`}</span><b>${done}/${rel.length}</b><small>habits done</small></div></div>
    <button class="kpi" data-act="go" data-to="score"><div class="kpi-gauge">${smallGauge(score / 100, bandColor(score))}</div>
      <div><span class="kpi-label">Habit Score</span><b>${score.toFixed(1)}</b><small>out of 100</small></div></button>
    ${best ? `<button class="kpi" data-act="open-habit" data-id="${best.h.id}" style="${habitVars(best.h.color)}"><div class="kpi-icon">${icon('local_fire_department')}</div>
      <div><span class="kpi-label">Best active streak</span><b>${esc(plural(best.i.current, best.i.unit))}</b><small>${esc(best.h.name)}</small></div></button>`
      : `<div class="kpi" style="--c:var(--accent)"><div class="kpi-icon">${icon('local_fire_department')}</div><div><span class="kpi-label">Best active streak</span><b>0 days</b><small>Tick a habit to start</small></div></div>`}
    <div class="kpi"><div class="kpi-bars">${bars}</div><div><span class="kpi-label">This week</span><b>${checks}</b><small>check-ins</small></div></div>
  </div>`;
}

function rail(habits, sel) {
  const ws = weekStart();
  const t = today();
  const due = habits.filter((h) => isDueOn(h, state.logs, sel, ws));
  const dueRows = due.slice(0, 6).map((h) => `<div class="rail-row" style="${habitVars(h.color)}">
      <div class="hicon">${icon(h.icon)}</div>
      <div class="htext" data-act="open-habit" data-id="${h.id}"><div class="hname">${esc(h.name)}</div><div class="hsub">${esc(subtitle(h, state.logs, sel, ws))}</div></div>
      ${checkButton(h, sel)}</div>`).join('');
  const notes = [...state.entries].sort((a, b) => (`${b.date}${b.createdAt}` > `${a.date}${a.createdAt}` ? 1 : -1)).slice(0, 3);
  const noteRows = notes.map((e) => {
    const h = habits.find((x) => x.id === e.habitId) || state.habits.find((x) => x.id === e.habitId);
    if (!h) return '';
    const media = FEATURES.media;
    const thumb = media && e.photos && e.photos.length ? `<img class="thumb" src="${e.photos[0]}" alt="">` : `<span class="thumb">${icon(media && e.audio ? 'mic' : h.icon)}</span>`;
    return `<button class="rail-note" style="${habitVars(h.color)}" data-act="open-habit" data-id="${h.id}">${thumb}
      <div style="min-width:0"><div class="t">${esc(e.title || h.name)}</div><div class="s">${esc(e.text || (!media ? '' : e.photos.length ? `${e.photos.length} photo${e.photos.length > 1 ? 's' : ''}` : 'Voice note'))}</div><div class="m">${esc(h.name)} · ${esc(fmtShort(e.date))}</div></div></button>`;
  }).join('');
  const got = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
  const next = ACHIEVEMENTS.find((a) => !state.achievements[a.id]);
  return `<aside class="rail">
    <section class="rail-card"><div class="rail-head"><h3>Due ${sel === t ? 'today' : fmtShort(sel)}</h3><span class="dim">${due.length}</span></div>
      ${dueRows || `<p class="muted small" style="padding:6px 0">${icon('celebration')} Everything is done. Nice work.</p>`}
      ${due.length > 6 ? `<button class="link-btn" style="margin-top:8px" data-act="set-view" data-v="agenda">See all ${due.length}${icon('chevron_right')}</button>` : ''}</section>
    <section class="rail-card"><div class="rail-head"><h3>Recent notes</h3><button class="link-btn" data-act="tab" data-to="journal">Journal${icon('chevron_right')}</button></div>
      ${noteRows || `<p class="muted small" style="padding:6px 0">${FEATURES.media ? 'Notes and photos' : 'Notes'} you add to habits show up here.</p>`}</section>
    <section class="rail-card"><div class="rail-head"><h3>Achievements</h3><button class="link-btn" data-act="go" data-to="achievements">${got}/${ACHIEVEMENTS.length}${icon('chevron_right')}</button></div>
      <div class="rail-progress"><i style="width:${(got / ACHIEVEMENTS.length) * 100}%"></i></div>
      <p class="small muted">${next ? `Next up: <b style="color:var(--text)">${esc(next.title)}</b> · ${esc(next.desc)}` : 'Every achievement unlocked.'}</p></section>
  </aside>`;
}

function desktopRender(habits, sel, view) {
  const t = today();
  const ws = weekStart();
  const { lead, rest } = headerParts(sel, t);
  const thisWeek = weekStartOf(sel, ws) === weekStartOf(t, ws);
  const header = `<header class="dash-head">
      <div><h1 class="home-title">${esc(lead)} <span class="muted">${esc(rest)}</span></h1>
        <p class="dash-sub">${esc(fmtLong(sel))}${habits.length ? ` · ${plural(habits.length, 'active habit')}` : ''}</p></div>
      <div class="dash-tools">
        <div class="date-nav"><button class="icon-btn" data-act="week-shift" data-d="-7" aria-label="Previous week">${icon('chevron_left')}</button>
          <button class="btn sm" data-act="jump-today" ${sel === t ? 'disabled' : ''}>Today</button>
          <button class="icon-btn" data-act="week-shift" data-d="7" ${thisWeek ? 'disabled' : ''} aria-label="Next week">${icon('chevron_right')}</button></div>
        <div class="view-seg" role="tablist">${HOME_VIEWS.map((v) => `<button class="${v.id === view ? 'on' : ''}" data-act="set-view" data-v="${v.id}" role="tab" aria-selected="${v.id === view}">${icon(v.icon)}${esc(v.label.replace(' view', ''))}</button>`).join('')}</div>
        <button class="btn sm" data-act="go" data-to="share">${icon('share')}Share</button>
      </div></header>`;
  if (!habits.length) return `${header}<div class="scroll"><div class="dash-body"><div class="dash-main">${emptyState()}</div></div></div>`;
  let body;
  if (view === 'list') body = listView(habits, sel);
  else if (view === 'agenda') body = agendaView(habits, sel, true);
  else body = `${streakView(habits, sel)}<div class="bottom-space"></div>`;
  const side = hasRail();
  return `${header}<div class="scroll" data-keep="home-${view}"><div class="dash-body${side ? ' has-rail' : ''}">
    <div class="dash-main">
      <div class="week-card">${weekStrip(sel, habits)}</div>
      ${kpis(habits, sel)}
      <div class="sec-head"><h2>Your habits</h2><span class="count">${habits.length}</span><span class="grow"></span>
        <button class="btn sm" data-act="go" data-to="manage-habits">${icon('swap_vert')}Reorder</button></div>
      ${body}
    </div>${side ? rail(habits, sel) : ''}</div></div>`;
}

export default {
  id: 'home',
  layout: 'dash',
  tabbar: true,
  tab: 'home',
  resizeSensitive: true,
  render() {
    const habits = activeHabits();
    const sel = state.ui.selectedDate;
    const view = state.settings.homeView || 'streak';
    if (isDesktop()) return desktopRender(habits, sel, view);
    const agenda = view === 'agenda';
    const extra = agenda ? `<button class="icon-btn circle" data-act="go" data-to="share" aria-label="Share progress">${icon('share')}</button>` : '';
    const header = homeHeader(sel, { circle: agenda, extra });
    if (!habits.length) return `${header}<div class="scroll">${emptyState()}</div>`;
    let body;
    if (view === 'list') body = listView(habits, sel);
    else if (agenda) body = agendaView(habits, sel);
    else body = `${streakView(habits, sel)}<div class="bottom-space"></div>`;
    return `${header}<div class="scroll" data-keep="home-${view}">${view === 'list' ? '' : weekStrip(sel, habits)}${body}</div>`;
  },
  mount(root, ctx, isNew) {
    const lv = root.querySelector('[data-end]');
    if (lv && (isNew || !lv.dataset.scrolled)) { lv.scrollLeft = lv.scrollWidth; lv.dataset.scrolled = '1'; }
    bindWeekSwipe(root);
  },
  actions: {
    'select-date'(el) { actions.setUI({ selectedDate: el.dataset.date }); },
    'jump-today'() { actions.setUI({ selectedDate: today() }); },
    'week-shift'(el) {
      let next = addDays(state.ui.selectedDate, Number(el.dataset.d));
      if (next > today()) next = today();
      actions.setUI({ selectedDate: next });
    },
    'set-view'(el) { if (el.dataset.v !== state.settings.homeView) actions.updateSettings({ homeView: el.dataset.v }); },
    async 'view-menu'(el) {
      const v = await popover(el, HOME_VIEWS.map((x) => ({ label: x.label, icon: x.icon, value: x.id, on: x.id === state.settings.homeView })));
      if (v && v !== state.settings.homeView) actions.updateSettings({ homeView: v });
    },
    'add-note'(el) { openEntryEditor({ habitId: el.dataset.id }); },
    'agenda-filter'(el) { actions.setUI({ agendaFilter: el.dataset.v }); },
    async 'cat-filter'() {
      const v = await optionSheet({ title: 'Show category', value: state.ui.categoryFilter || 'all', options: [
        { value: 'all', label: 'All categories', icon: 'apps' },
        ...state.categories.map((c) => ({ value: c.id, label: c.name, color: c.color })),
        { value: 'manage', label: 'Manage categories', icon: 'tune' },
      ] });
      if (v === 'manage') go('categories');
      else if (v) actions.setUI({ categoryFilter: v === 'all' ? null : v });
    },
    async 'load-sample'() { await actions.resetData('sample'); toast('Sample habits loaded', { icon: 'auto_awesome_motion' }); },
  },
};

export function bindWeekSwipe(root) {
  const strip = root.querySelector('[data-swipe="week"]');
  if (!strip) return;
  let x0 = null;
  strip.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  strip.addEventListener('pointerup', (e) => {
    if (x0 == null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) < 50) return;
    const sel = state.ui.selectedDate;
    let next = addDays(sel, dx < 0 ? 7 : -7);
    if (next > today()) { if (weekStartOf(sel, weekStart()) === weekStartOf(today(), weekStart())) return; next = today(); }
    actions.setUI({ selectedDate: next });
  });
}
