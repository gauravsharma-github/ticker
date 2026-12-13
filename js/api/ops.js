/**
 * Write operations shared by every backend.
 *
 * The app never edits stored data directly: each change is described as one of these small,
 * JSON-serialisable operations. The browser backend applies them to localStorage; the
 * Google Sheets backend applies them to its offline copy at once and sends the very same
 * objects to the Apps Script, which applies them to the sheet with identical rules
 * (backend/Code.gs). A future AWS backend can accept the same list.
 *
 *   { op: 'put',          coll, item }                  create or replace by id
 *   { op: 'patch',        coll, id, patch }             merge fields into one item
 *   { op: 'patchMany',    coll, patches: [{ id, ... }] } e.g. reordering habits
 *   { op: 'remove',       coll, ids: [] }               habits also lose their logs, checklist
 *                                                       ticks and notes; categories leave their
 *                                                       habits uncategorized
 *   { op: 'log',          habitId, date, value }        value 0 / null removes the log
 *   { op: 'check',        habitId, date, items: [] }    empty list removes the row
 *   { op: 'settings',     patch }
 *   { op: 'achievements', map: { [id]: 'YYYY-MM-DD' } }
 *
 * Every operation is idempotent (sending it twice gives the same result), so the offline
 * queue can safely retry a request whose answer was lost.
 */
import { DEFAULT_SETTINGS } from './seed.js';
import { FEATURES } from '../config.js';
import { todayKey } from '../core/dates.js';

export const COLLECTIONS = ['habits', 'entries', 'categories'];
export const clone = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

export function apply(db, op) {
  if (!op || typeof op !== 'object') return db;
  switch (op.op) {
    case 'put': {
      const list = db[op.coll];
      if (!list || !op.item || !op.item.id) break;
      const i = list.findIndex((x) => x.id === op.item.id);
      if (i >= 0) list[i] = clone(op.item); else list.push(clone(op.item));
      break;
    }
    case 'patch': {
      const x = db[op.coll] && db[op.coll].find((y) => y.id === op.id);
      if (x && isObj(op.patch)) Object.assign(x, clone(op.patch), { id: op.id });
      break;
    }
    case 'patchMany': {
      const list = db[op.coll];
      if (!list || !Array.isArray(op.patches)) break;
      op.patches.forEach((p) => { const x = p && list.find((y) => y.id === p.id); if (x) Object.assign(x, clone(p)); });
      break;
    }
    case 'remove': {
      if (!db[op.coll] || !Array.isArray(op.ids)) break;
      const ids = new Set(op.ids);
      db[op.coll] = db[op.coll].filter((x) => !ids.has(x.id));
      if (op.coll === 'habits') {
        ids.forEach((id) => { delete db.logs[id]; delete db.checks[id]; });
        db.entries = db.entries.filter((e) => !ids.has(e.habitId));
      }
      if (op.coll === 'categories') db.habits.forEach((h) => { if (ids.has(h.categoryId)) h.categoryId = null; });
      break;
    }
    case 'log': {
      if (!op.habitId || !op.date) break;
      const v = Number(op.value) || 0;
      const logs = (db.logs[op.habitId] ||= {});
      if (v) logs[op.date] = v; else delete logs[op.date];
      if (!Object.keys(logs).length) delete db.logs[op.habitId];
      break;
    }
    case 'check': {
      if (!op.habitId || !op.date) break;
      const items = Array.isArray(op.items) ? op.items.map(String) : [];
      const c = (db.checks[op.habitId] ||= {});
      if (items.length) c[op.date] = items; else delete c[op.date];
      if (!Object.keys(c).length) delete db.checks[op.habitId];
      break;
    }
    case 'settings':
      if (isObj(op.patch)) db.settings = { ...db.settings, ...clone(op.patch) };
      break;
    case 'achievements':
      if (isObj(op.map)) db.achievements = { ...db.achievements, ...op.map };
      break;
    default:
      break;
  }
  return db;
}

// ---------- shape helpers ----------

export function emptyData(settings = {}) {
  return { schema: 1, habits: [], logs: {}, checks: {}, entries: [], categories: [], settings: { ...settings }, achievements: {} };
}

function normHabit(h, i) {
  return {
    description: '', icon: 'check_circle', color: '#FFDB0D', type: 'yesno', target: 1, unit: '',
    frequency: { kind: 'daily' }, startDate: todayKey(), reminders: [], categoryId: null, checklist: [],
    archived: false, order: i, createdAt: new Date().toISOString(),
    ...h,
    name: String(h.name || 'Habit'),
  };
}

function normEntry(e) {
  const out = { habitId: null, date: todayKey(), title: '', text: '', photos: [], audio: null, createdAt: new Date().toISOString(), ...e };
  if (!FEATURES.media) { out.photos = []; out.audio = null; }
  if (!Array.isArray(out.photos)) out.photos = [];
  return out;
}

function nested(o, fix) {
  const out = {};
  if (!isObj(o)) return out;
  Object.keys(o).forEach((id) => {
    if (!isObj(o[id])) return;
    const days = {};
    Object.keys(o[id]).forEach((k) => { const v = fix(o[id][k]); if (v !== null) days[k] = v; });
    if (Object.keys(days).length) out[id] = days;
  });
  return out;
}

/** Brings data from any source (old saves, imports, the sheet) into the shape the app expects. */
export function normalize(d) {
  const src = isObj(d) ? d : {};
  const settings = isObj(src.settings) ? { ...src.settings } : {};
  return {
    schema: 1,
    habits: (Array.isArray(src.habits) ? src.habits : []).filter((h) => h && h.id).map(normHabit),
    logs: nested(src.logs, (v) => (Number(v) ? Number(v) : null)),
    checks: nested(src.checks, (v) => (Array.isArray(v) && v.length ? v.map(String) : null)),
    entries: (Array.isArray(src.entries) ? src.entries : []).filter((e) => e && e.id).map(normEntry),
    categories: (Array.isArray(src.categories) ? src.categories : []).filter((c) => c && c.id).map((c) => ({ name: '', color: '#FFDB0D', ...c })),
    settings,
    achievements: isObj(src.achievements) ? { ...src.achievements } : {},
  };
}

export const withDefaults = (settings) => ({ ...DEFAULT_SETTINGS, ...settings });
