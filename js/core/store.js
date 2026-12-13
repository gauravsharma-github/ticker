// Central app state. Screens read `state` and call `actions`; actions update state
// optimistically, notify subscribers, then persist through the API layer.
import * as api from '../api/api.js';
import { todayKey } from './dates.js';
import { syncCache, getVal } from './stats.js';
import { evaluate } from './achievements.js';

const listeners = new Set();

export const state = {
  ready: false,
  version: 0,
  habits: [],
  logs: {},
  checks: {},
  entries: [],
  categories: [],
  settings: {},
  achievements: {},
  ui: {
    selectedDate: todayKey(),
    agendaFilter: 'all',     // 'all' | 'due'
    categoryFilter: null,    // category id
    journalHabit: null,      // habit id filter for the journal
  },
};

export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function emit() {
  state.version++;
  syncCache(state.version);
  listeners.forEach((fn) => fn());
}

function hydrate(d) {
  state.habits = d.habits || [];
  state.logs = d.logs || {};
  state.checks = d.checks || {};
  state.entries = d.entries || [];
  state.categories = d.categories || [];
  state.settings = d.settings || {};
  state.achievements = d.achievements || {};
}

export async function init() {
  hydrate(await api.fetchAll());
  state.ready = true;
  syncCache(++state.version);
  syncAchievements(true);
  // A pull from the Google Sheet brought changes made on another device.
  api.onRemote((d) => { hydrate(d); syncAchievements(true); emit(); });
}

// ---------- selectors ----------
export const today = () => todayKey();
export const weekStart = () => state.settings.weekStart ?? 1;
export const activeHabits = () => state.habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order);
export const archivedHabits = () => state.habits.filter((h) => h.archived).sort((a, b) => a.order - b.order);
export const habitById = (id) => state.habits.find((h) => h.id === id);
export const categoryById = (id) => state.categories.find((c) => c.id === id);
export const valueOf = (id, k) => getVal(state.logs, id, k);
export const checksOf = (id, k) => (state.checks[id] && state.checks[id][k]) || [];
export const entriesFor = (id) => state.entries.filter((e) => e.habitId === id);

// ---------- hooks set by the app shell ----------
let errorHandler = (e) => console.error(e);
let achievementHandler = () => {};
export const onError = (fn) => { errorHandler = fn; };
export const onAchievements = (fn) => { achievementHandler = fn; };

async function call(promise) {
  try { return await promise; } catch (e) { errorHandler(e); throw e; }
}

function syncAchievements(silent) {
  const got = evaluate(state, todayKey(), weekStart());
  const fresh = got.filter((id) => !state.achievements[id]);
  if (!fresh.length) return;
  const map = Object.fromEntries(fresh.map((id) => [id, todayKey()]));
  Object.assign(state.achievements, map);
  api.unlockAchievements(map).catch(() => {});
  if (!silent) achievementHandler(fresh);
}

// ---------- actions ----------
export const actions = {
  setUI(patch) { Object.assign(state.ui, patch); emit(); },

  async setLog(habitId, date, value) {
    const logs = (state.logs[habitId] ||= {});
    if (!value) delete logs[date]; else logs[date] = value;
    emit();
    await call(api.setLog(habitId, date, value));
    syncAchievements(false);
  },

  async setChecklist(habitId, date, itemIds) {
    const h = habitById(habitId);
    const c = (state.checks[habitId] ||= {});
    if (itemIds.length) c[date] = [...itemIds]; else delete c[date];
    const all = h.checklist.length > 0 && h.checklist.every((i) => itemIds.includes(i.id));
    const logs = (state.logs[habitId] ||= {});
    if (all) logs[date] = 1; else delete logs[date];
    emit();
    await call(api.setChecklist(habitId, date, itemIds));
    await call(api.setLog(habitId, date, all ? 1 : 0));
    syncAchievements(false);
  },

  async saveHabit(habit) {
    const existing = habitById(habit.id);
    if (existing) {
      Object.assign(existing, habit);
      emit();
      await call(api.updateHabit(habit.id, habit));
    } else {
      habit.order = state.habits.reduce((m, h) => Math.max(m, h.order), -1) + 1;
      state.habits.push(habit);
      emit();
      await call(api.createHabit(habit));
      syncAchievements(false);
    }
  },

  async deleteHabit(id) {
    state.habits = state.habits.filter((h) => h.id !== id);
    delete state.logs[id];
    delete state.checks[id];
    state.entries = state.entries.filter((e) => e.habitId !== id);
    emit();
    await call(api.deleteHabit(id));
  },

  async archiveHabit(id, archived = true) {
    const h = habitById(id);
    h.archived = archived;
    emit();
    await call(api.updateHabit(id, { archived }));
  },

  async reorder(ids) {
    ids.forEach((id, i) => { const h = habitById(id); if (h) h.order = i; });
    emit();
    await call(api.reorderHabits(ids));
  },

  async saveEntry(entry) {
    const i = state.entries.findIndex((e) => e.id === entry.id);
    if (i >= 0) {
      state.entries[i] = entry;
      emit();
      await call(api.updateEntry(entry.id, entry));
    } else {
      state.entries.push(entry);
      emit();
      await call(api.createEntry(entry));
    }
    syncAchievements(false);
  },

  async deleteEntry(id) {
    state.entries = state.entries.filter((e) => e.id !== id);
    emit();
    await call(api.deleteEntry(id));
  },

  async saveCategory(cat) {
    const i = state.categories.findIndex((c) => c.id === cat.id);
    if (i >= 0) state.categories[i] = cat; else state.categories.push(cat);
    emit();
    await call(api.saveCategory(cat));
  },

  async deleteCategory(id) {
    state.categories = state.categories.filter((c) => c.id !== id);
    state.habits.forEach((h) => { if (h.categoryId === id) h.categoryId = null; });
    if (state.ui.categoryFilter === id) state.ui.categoryFilter = null;
    emit();
    await call(api.deleteCategory(id));
  },

  async updateSettings(patch) {
    state.settings = { ...state.settings, ...patch };
    emit();
    await call(api.updateSettings(patch));
  },

  // Google Sheet sync (see js/api/sheets-backend.js)
  async connectSheet(opts) { hydrate(await api.connect(opts)); state.ui.selectedDate = todayKey(); syncAchievements(true); emit(); },
  async disconnectSheet(opts) { hydrate(await api.disconnect(opts)); emit(); },
  syncNow() { return api.syncNow(); },
  async purchase(planId) { const r = await call(api.purchase(planId)); Object.assign(state.settings, r); emit(); },
  async restorePurchases() { const r = await call(api.restorePurchases()); Object.assign(state.settings, r); emit(); return r; },
  async exportData() { return api.exportData(); },
  async importData(data) { hydrate(await call(api.importData(data))); state.ui.selectedDate = todayKey(); emit(); },
  async resetData(mode) { hydrate(await call(api.resetData(mode))); state.ui.selectedDate = todayKey(); syncAchievements(true); emit(); },
};
