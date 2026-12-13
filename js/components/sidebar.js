// Desktop sidebar: brand, primary navigation, quick habit list (tick from anywhere) and footer.
import { state, activeHabits, valueOf, today, weekStart } from '../core/store.js';
import { isDone, isDueOn, overallScore } from '../core/stats.js';
import { ACHIEVEMENTS } from '../core/achievements.js';
import { icon, esc, habitVars } from '../core/dom.js';
import { APP } from '../config.js';
import { sidebarSyncHTML, headSyncHTML } from './sync.js';

const NAV = [
  { to: 'home', act: 'tab', icon: 'dashboard', label: 'Today' },
  { to: 'journal', act: 'tab', icon: 'article', label: 'Journal' },
  { to: 'score', act: 'go', icon: 'speed', label: 'Habit Score' },
  { to: 'achievements', act: 'go', icon: 'trophy', label: 'Achievements' },
  { to: 'wrapped', act: 'go', icon: 'auto_awesome_motion', label: `Wrapped ${new Date().getFullYear()}` },
  { to: 'share', act: 'go', icon: 'share', label: 'Share progress' },
  { to: 'widgets', act: 'go', icon: 'widgets', label: 'Widgets' },
];
const FOOT = [
  { to: 'categories', icon: 'category', label: 'Categories' },
  { to: 'archive', icon: 'archive', label: 'Archive' },
  { to: 'app-settings', icon: 'settings', label: 'Settings' },
];

function badge(to) {
  const t = today();
  const habits = activeHabits();
  if (to === 'home') { const n = habits.filter((h) => isDueOn(h, state.logs, t, weekStart())).length; return n ? String(n) : ''; }
  if (to === 'journal') return state.entries.length ? String(state.entries.length) : '';
  if (to === 'score') return habits.length ? overallScore(habits, state.logs, t).toFixed(0) : '';
  if (to === 'achievements') return `${ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length}/${ACHIEVEMENTS.length}`;
  return '';
}

export function sidebarHTML(route) {
  const t = today();
  const habitRoute = /^(habit|stats|edit)-(.+)$/.exec(route);
  const activeId = habitRoute && habitRoute[2];
  const top = route.startsWith('share') ? 'share' : route;
  const nav = NAV.map((n) => `<button class="sb-item${top === n.to ? ' on' : ''}" data-act="${n.act}" data-to="${n.to}">${icon(n.icon)}<span>${esc(n.label)}</span><span class="sb-badge">${badge(n.to)}</span></button>`).join('');
  const habits = activeHabits().map((h) => {
    const v = valueOf(h.id, t);
    const done = h.type === 'quit' ? v > 0 : isDone(h, v);
    return `<div class="sb-habit${activeId === h.id ? ' on' : ''}" style="${habitVars(h.color)}">
      <button class="sb-hmain" data-act="open-habit" data-id="${h.id}" data-long="habit">${icon(h.icon)}<span class="grow">${esc(h.name)}</span></button>
      <button class="sb-tick${done ? ' done' : ''}${h.type === 'quit' ? ' quit' : ''}" data-act="tap" data-id="${h.id}" data-date="${t}" aria-label="${h.type === 'quit' ? 'Log a slip for' : 'Tick'} ${esc(h.name)}">${icon(h.type === 'quit' ? 'close' : 'check')}</button>
    </div>`;
  }).join('');
  return `<div class="sb-brand"><span class="sb-logo-wrap"><span class="sb-logo">${icon('check')}</span>${headSyncHTML()}</span><div><b>${esc(APP.name)}</b><small>${esc(APP.tagline)}</small></div></div>
    <button class="btn primary sb-new" data-act="go" data-to="new-habit" title="New habit (N)">${icon('add')}New habit<kbd class="sb-kbd">N</kbd></button>
    <nav class="sb-nav" aria-label="Main">${nav}</nav>
    <div class="sb-label"><span>Habits</span><button class="icon-btn sm" data-act="go" data-to="manage-habits" aria-label="Manage habits">${icon('tune')}</button></div>
    <div class="sb-habits">${habits || '<p class="sb-empty">No habits yet</p>'}</div>
    <div class="sb-foot">
      ${sidebarSyncHTML()}
      ${state.settings.premium ? '' : `<button class="sb-ult" data-act="go" data-to="ultimate">${icon('workspace_premium')}<span><b>Get Ultimate</b><small>Unlock every feature</small></span></button>`}
      ${FOOT.map((n) => `<button class="sb-item${route === n.to ? ' on' : ''}" data-act="go" data-to="${n.to}">${icon(n.icon)}<span>${esc(n.label)}</span></button>`).join('')}
      <button class="sb-item" data-act="theme-toggle">${icon(document.documentElement.dataset.theme === 'light' ? 'dark_mode' : 'light_mode')}<span>${document.documentElement.dataset.theme === 'light' ? 'Dark mode' : 'Light mode'}</span></button>
    </div>`;
}
