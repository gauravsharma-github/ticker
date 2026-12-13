// App shell: boots the store, routes between screens, renders, and delegates events.
import { openSyncPanel, startSyncIndicator } from './components/sync.js';
import { init, state, subscribe, actions, onError, onAchievements, habitById, today } from './core/store.js';
import { onRoute, startRouter, current, go, back } from './core/router.js';
import { applyTheme, watchSystemTheme } from './core/theme.js';
import { startReminders } from './core/reminders.js';
import { icon, bindLongPress } from './core/dom.js';
import { toast } from './components/overlays.js';
import { tapHabit, habitMenu } from './components/habit-ui.js';
import { openEntryEditor } from './components/entry-editor.js';
import { timelineActions } from './components/timeline.js';
import { StorageFullError } from './api/api.js';
import { sidebarHTML } from './components/sidebar.js';
import { onBreakpoint } from './core/layout.js';

import home from './screens/home.js';
import journal from './screens/journal.js';
import habitDetail from './screens/habit-detail.js';
import habitForm from './screens/habit-form.js';
import habitStats from './screens/habit-stats.js';
import score from './screens/score.js';
import settings from './screens/settings.js';
import categories from './screens/categories.js';
import archive from './screens/archive.js';
import achievements, { celebrateAchievements } from './screens/achievements.js';
import ultimate from './screens/ultimate.js';
import wrapped from './screens/wrapped.js';
import share from './screens/share.js';
import widgets from './screens/widgets.js';
import manage from './screens/manage.js';
import { showLock } from './screens/lock.js';

const ROUTES = [
  [/^home$/, home],
  [/^journal$/, journal],
  [/^new-habit$/, habitForm],
  [/^edit-(.+)$/, habitForm],
  [/^habit-(.+)$/, habitDetail],
  [/^stats-(.+)$/, habitStats],
  [/^score$/, score],
  [/^app-settings$/, settings],
  [/^categories$/, categories],
  [/^archive$/, archive],
  [/^achievements$/, achievements],
  [/^ultimate$/, ultimate],
  [/^wrapped$/, wrapped],
  [/^share(?:-(.+))?$/, share],
  [/^widgets$/, widgets],
  [/^manage-habits$/, manage],
];

const view = document.getElementById('view');
const sidebar = document.getElementById('sidebar');
let screen = null;
let params = [];
let screenEl = null;

function resolve(name) {
  for (const [re, s] of ROUTES) {
    const m = name.match(re);
    if (m) return [s, m.slice(1)];
  }
  return [home, []];
}

const ctx = (isNew = false) => ({ params, state, isNew, root: screenEl, name: current(), rerender: () => render() });

function tabbar(tab) {
  return `<nav class="tabbar" aria-label="Main">
    <button class="tab${tab === 'home' ? ' on' : ''}" data-act="tab" data-to="home" aria-label="Habits">${icon('dashboard')}</button>
    <button class="add" data-act="go" data-to="new-habit" aria-label="New habit">${icon('add')}</button>
    <button class="tab${tab === 'journal' ? ' on' : ''}" data-act="tab" data-to="journal" aria-label="Journal">${icon('article')}</button>
  </nav>`;
}

function saveScroll(root) {
  const out = {};
  root.querySelectorAll('[data-keep]').forEach((el) => { out[el.dataset.keep] = [el.scrollTop, el.scrollLeft]; });
  return out;
}
function restoreScroll(root, saved) {
  root.querySelectorAll('[data-keep]').forEach((el) => {
    const s = saved[el.dataset.keep];
    if (s) { el.scrollTop = s[0]; el.scrollLeft = s[1]; el.dataset.scrolled = '1'; }
  });
}

function safeRender(c) {
  try {
    return screen.render(c);
  } catch (e) {
    console.error(e);
    return `<div class="topbar"><button class="icon-btn" data-act="back">${icon('arrow_back')}</button></div>
      <div class="empty"><div class="art">${icon('error')}</div><h2>Something went wrong</h2><p>${String(e.message || e)}</p>
      <div class="row"><button class="btn primary" data-act="tab" data-to="home">Go home</button></div></div>`;
  }
}

/** direction given => a new screen is entering; otherwise re-render the current one in place. */
function render(direction) {
  if (!screen) return;
  const isNew = direction !== undefined;
  if (isNew) {
    const el = document.createElement('section');
    el.className = `screen layout-${screen.layout || 'narrow'} ${direction === 'back' ? 'enter-back' : direction === 'forward' ? 'enter' : 'fade'}`;
    screenEl = el;
    el.innerHTML = safeRender(ctx(true)) + (screen.tabbar ? tabbar(screen.tab) : '');
    view.replaceChildren(el);
  } else {
    const saved = saveScroll(screenEl);
    screenEl.innerHTML = safeRender(ctx(false)) + (screen.tabbar ? tabbar(screen.tab) : '');
    restoreScroll(screenEl, saved);
  }
  if (screen.mount) {
    try { screen.mount(screenEl, ctx(isNew), isNew); } catch (e) { console.error(e); }
  }
  renderSidebar();
}

function renderSidebar() {
  if (!sidebar || !state.ready) return;
  const top = sidebar.scrollTop;
  sidebar.innerHTML = sidebarHTML(current());
  sidebar.scrollTop = top;
}

onRoute((name, dir) => {
  const [s, p] = resolve(name);
  const sameTab = screen && screen.tabbar && s.tabbar;
  screen = s;
  params = p;
  render(sameTab ? 'none' : dir === 'none' ? 'none' : dir);
});

// ---------- event delegation ----------
const GLOBAL = {
  go(el) { go(el.dataset.to); },
  tab(el) { go(el.dataset.to, { replace: true }); },
  back() { back(); },
  tap(el) { tapHabit(el.dataset.id, el.dataset.date, el); },
  'open-habit'(el) { go(`habit-${el.dataset.id}`); },
  'add-note'(el) { openEntryEditor({ habitId: el.dataset.id }); },
  'sync-open'() { openSyncPanel(); },
  'theme-toggle'() { actions.updateSettings({ theme: document.documentElement.dataset.theme === 'light' ? 'dark' : 'light' }); },
  ...timelineActions,
};

function delegate(root, useScreen) {
  root.addEventListener('click', (e) => {
    const lf = e.target.closest('[data-long-fired]');
    if (lf) { delete lf.dataset.longFired; return; }
    const el = e.target.closest('[data-act]');
    if (!el || !root.contains(el) || el.disabled) return;
    const act = el.dataset.act;
    const fn = (useScreen && screen.actions && screen.actions[act]) || GLOBAL[act];
    if (fn) {
      e.preventDefault();
      Promise.resolve(fn(el, e, ctx())).catch((err) => console.error(err));
    }
  });
  bindLongPress(root, '[data-long]', (el) => {
    const h = habitById(el.dataset.id);
    if (h) habitMenu(h);
  });
}
delegate(view, true);
if (sidebar) delegate(sidebar, false);

const dispatchInput = (e) => {
  const el = e.target.closest('[data-input]');
  if (!el || !screen.inputs) return;
  if (e.type === 'input' && el.type === 'file') return;
  if (e.type === 'change' && el.type !== 'file') return;
  if (e.type === 'keydown' && !('keys' in el.dataset)) return;
  const fn = screen.inputs[el.dataset.input];
  if (fn) fn(el, e, ctx());
};
['input', 'change', 'keydown'].forEach((t) => view.addEventListener(t, dispatchInput));


// ---------- store hooks ----------
subscribe(() => {
  applyTheme(state.settings);
  if (screen && screen.live !== false) render(); else renderSidebar();
});
onBreakpoint(() => { if (screen) render(); });

// Keyboard: N = new habit (desktop convenience).
addEventListener('keydown', (e) => {
  if (e.key !== 'n' && e.key !== 'N') return;
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, [contenteditable]')) return;
  if (document.querySelector('#overlays > *, .lock')) return;
  if (current() !== 'new-habit') go('new-habit');
});
onError((e) => {
  if (e instanceof StorageFullError) toast('This browser\'s storage is full. Export your data or connect a Google Sheet.', { icon: 'sd_card_alert', timeout: 4500 });
  else toast(e.message || 'Something went wrong', { icon: 'error' });
});
onAchievements((ids) => setTimeout(() => celebrateAchievements(ids), 500));

let resizeTimer = 0;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (screen && screen.resizeSensitive) render(); }, 150);
});

// Day rollover while the app stays open.
let lastDay = today();
setInterval(() => {
  const t = today();
  if (t !== lastDay) {
    const followToday = state.ui.selectedDate === lastDay;
    lastDay = t;
    actions.setUI(followToday ? { selectedDate: t } : {});
  }
}, 30000);

// ---------- boot ----------
(async function boot() {
  await init();
  applyTheme(state.settings);
  watchSystemTheme(() => state.settings);
  if (state.settings.lock && state.settings.lock.enabled && state.settings.lock.pin) await showLock(state.settings.lock.pin);
  if (!location.hash) history.replaceState(null, '', '#home');
  startRouter();
  startReminders((h) => toast(`Reminder: ${h.name}`, { icon: 'notifications_active', action: 'Open', onAction: () => go(`habit-${h.id}`), timeout: 6000 }));
  startSyncIndicator();
})();
