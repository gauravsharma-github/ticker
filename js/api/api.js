/**
 * Data-access layer. Screens and the store only ever talk to these functions.
 *
 * Two interchangeable backends sit behind it:
 *   - local:  this browser's localStorage (default, demo data on first start)   local-backend.js
 *   - sheets: your own Google Sheet via an Apps Script web app                  sheets-backend.js
 * Every change is expressed as a write operation (ops.js), so a future server (e.g. the AWS
 * API) is just another backend that accepts the same operations. Suggested REST endpoints are
 * noted on each function.
 *
 * The Sheets connection (web app URL + secret key) is stored only in this browser, never in
 * the code, so the app can be hosted publicly (e.g. GitHub Pages).
 */
import { storage, StorageFullError } from './storage.js';
import { buildSeed, emptyDb } from './seed.js';
import { normalize, clone, withDefaults } from './ops.js';
import * as local from './local-backend.js';
import * as sheets from './sheets-backend.js';

export { StorageFullError };

const DEVICE_KEY = 'tickoff.device';
/** Settings that belong to this device only (the PIN lock protects this device). */
export const DEVICE_SETTINGS = ['lock'];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const mode = () => (sheets.conn() ? 'sheets' : 'local');
const backend = () => (mode() === 'sheets' ? sheets : local);
const write = (op) => Promise.resolve(backend().write(op));

function device() { return storage.get(DEVICE_KEY) || {}; }
function stripDevice(settings = {}) {
  const out = { ...settings };
  DEVICE_SETTINGS.forEach((k) => delete out[k]);
  return out;
}

/** Shape handed to the store: defaults filled in, device settings merged, Sheets unlocks Ultimate. */
function present(d) {
  const dev = device();
  if (!('lock' in dev) && d.settings && d.settings.lock) { dev.lock = d.settings.lock; storage.set(DEVICE_KEY, dev); } // move older saves
  const settings = withDefaults({ ...stripDevice(d.settings), ...dev });
  if (mode() === 'sheets') settings.premium = true; // your own sheet, every feature unlocked
  return { ...d, settings };
}

// ---------- Bootstrap ----------
/** GET /me/bootstrap — everything the app needs on launch. */
export async function fetchAll() { return present(await backend().loadAll()); }

// ---------- Habits ----------
/** POST /habits */
export async function createHabit(habit) { await write({ op: 'put', coll: 'habits', item: habit }); return clone(habit); }
/** PATCH /habits/:id */
export async function updateHabit(id, patch) { await write({ op: 'patch', coll: 'habits', id, patch }); }
/** DELETE /habits/:id — also removes its logs, checklist ticks and journal notes. */
export async function deleteHabit(id) { await write({ op: 'remove', coll: 'habits', ids: [id] }); }
/** PUT /habits/order  { ids: [...] } */
export async function reorderHabits(ids) { await write({ op: 'patchMany', coll: 'habits', patches: ids.map((id, order) => ({ id, order })) }); }

// ---------- Logs ----------
/** PUT /habits/:id/logs/:date  { value }  (value 0 deletes the log) */
export async function setLog(habitId, date, value) { await write({ op: 'log', habitId, date, value: Number(value) || 0 }); }
/** PUT /habits/:id/checklist/:date  { itemIds: [...] } */
export async function setChecklist(habitId, date, itemIds) { await write({ op: 'check', habitId, date, items: [...itemIds] }); }

// ---------- Journal ----------
/** POST /journal */
export async function createEntry(entry) { await write({ op: 'put', coll: 'entries', item: entry }); return clone(entry); }
/** PATCH /journal/:id */
export async function updateEntry(id, patch) { await write({ op: 'patch', coll: 'entries', id, patch }); }
/** DELETE /journal/:id */
export async function deleteEntry(id) { await write({ op: 'remove', coll: 'entries', ids: [id] }); }

// ---------- Categories ----------
/** PUT /categories/:id */
export async function saveCategory(cat) { await write({ op: 'put', coll: 'categories', item: cat }); return clone(cat); }
/** DELETE /categories/:id — habits in it become uncategorized. */
export async function deleteCategory(id) { await write({ op: 'remove', coll: 'categories', ids: [id] }); }

// ---------- Settings & achievements ----------
/** PATCH /me/settings */
export async function updateSettings(patch) {
  const dev = {};
  const rest = {};
  Object.keys(patch).forEach((k) => { (DEVICE_SETTINGS.includes(k) ? dev : rest)[k] = patch[k]; });
  if (Object.keys(dev).length) storage.set(DEVICE_KEY, { ...device(), ...clone(dev) });
  if (Object.keys(rest).length) await write({ op: 'settings', patch: rest });
}
/** POST /me/achievements  { [id]: dateKey } */
export async function unlockAchievements(map) { await write({ op: 'achievements', map }); }

// ---------- Purchases (mock; the real flow goes through the app store / payment provider) ----------
/** POST /purchases  { planId } */
export async function purchase(planId) {
  await wait(1100);
  await write({ op: 'settings', patch: { premium: true, plan: planId } });
  return { premium: true, plan: planId };
}
/** POST /purchases/restore */
export async function restorePurchases() {
  await wait(800);
  const s = present(backend().snapshot()).settings;
  return { premium: !!s.premium, plan: s.plan };
}

// ---------- Import / export / reset ----------
/** GET /me/export */
export async function exportData() {
  const d = backend().snapshot();
  return { app: 'TickOff', exportedAt: new Date().toISOString(), ...d, settings: stripDevice(d.settings) };
}

/** POST /me/import — replaces everything (in the connected sheet too). */
export async function importData(data) {
  if (!data || !Array.isArray(data.habits) || typeof data.logs !== 'object') throw new Error('This file is not a TickOff export');
  const d = normalize(data);
  d.settings = stripDevice(d.settings);
  return present(await backend().replaceAll(d));
}

/** DELETE /me/data — mode 'empty' wipes everything, 'sample' loads demo data. */
export async function resetData(kind = 'empty') {
  const cur = backend().snapshot().settings || {};
  const keep = { theme: cur.theme, accent: cur.accent, premium: cur.premium, plan: cur.plan };
  Object.keys(keep).forEach((k) => keep[k] === undefined && delete keep[k]);
  const d = kind === 'sample' ? buildSeed() : emptyDb();
  d.settings = stripDevice({ ...d.settings, ...keep });
  return present(await backend().replaceAll(d));
}

// ---------- Google Sheet connection ----------
const CODE_PREFIX = 'TICKOFF1:';
const syncFns = new Set();
const notify = () => { const s = syncStatus(); syncFns.forEach((fn) => { try { fn(s); } catch (e) { console.error(e); } }); };
sheets.onStatus(() => notify());

/** Accepts https://script.google.com/macros/s/…/exec (and …/a/macros/<domain>/s/…/exec), plus local dev URLs. */
export function validUrl(url) {
  try {
    const u = new URL(String(url).trim());
    if (!/\/exec$/.test(u.pathname)) return false;
    if (u.protocol === 'https:' && u.hostname === 'script.google.com' && /^\/(a\/macros\/[^/]+|macros)\/s\/[\w-]+\/exec$/.test(u.pathname)) return true;
    return (u.hostname === 'localhost' || u.hostname === '127.0.0.1') && /^https?:$/.test(u.protocol);
  } catch { return false; }
}

/** A connection code bundles the URL and key so another device can connect in one paste. */
export function encodeCode(url, token) { return CODE_PREFIX + btoa(unescape(encodeURIComponent(JSON.stringify({ u: url, t: token })))); }
export function decodeCode(code) {
  const c = String(code || '').trim();
  if (!c.startsWith(CODE_PREFIX)) return null;
  try {
    const o = JSON.parse(decodeURIComponent(escape(atob(c.slice(CODE_PREFIX.length)))));
    return o && o.u && o.t ? { url: o.u, token: o.t } : null;
  } catch { return null; }
}

export function connection() {
  const c = sheets.conn();
  return c ? { url: c.url, name: c.name || '', connectedAt: c.connectedAt, sheetUrl: sheets.sheetUrl() } : null;
}
export function connectionCode() { const c = sheets.conn(); return c ? encodeCode(c.url, c.token) : ''; }

/** Step 1: check the URL + key and see what the sheet already holds. */
export async function testConnection(url, token) {
  url = String(url || '').trim();
  token = String(token || '').trim();
  if (!validUrl(url)) throw new Error('That does not look like an Apps Script web app URL. It should start with https://script.google.com/macros/s/ and end in /exec.');
  if (!token) throw new Error('Enter the secret key shown in your sheet (TickOff › Connection details).');
  return sheets.ping({ url, token });
}

/**
 * Step 2: connect. initial = 'remote' (use what the sheet holds) | 'upload' (send this browser's
 * data, replacing the sheet) | 'empty' (start the sheet empty).
 */
export async function connect({ url, token, initial = 'remote', name = '', sheetUrl = '' }) {
  const c = { url: String(url).trim(), token: String(token).trim(), connectedAt: Date.now(), name, sheetUrl };
  if (initial === 'upload' || initial === 'empty') {
    const d = initial === 'upload' ? local.snapshot() : emptyDb();
    const cur = local.snapshot().settings || {};
    const settings = stripDevice({ ...d.settings, theme: cur.theme, accent: cur.accent });
    delete settings.premium; // purchases stay with the browser; a connected sheet unlocks everything anyway
    delete settings.plan;
    await sheets.sendReplaceAll(c, { ...d, settings });
  }
  sheets.reset();
  sheets.setConn(c);
  const data = await fetchAll();
  notify();
  return data;
}

/** Back to browser-only mode. By default the latest synced copy stays in this browser. */
export async function disconnect({ keepCopy = true } = {}) {
  try { await sheets.flush(); } catch { /* keep going: unsent changes are still in the local copy */ }
  if (keepCopy) {
    const d = sheets.snapshot();
    const prev = local.snapshot().settings || {};
    await local.replaceAll({ ...d, settings: { ...d.settings, premium: prev.premium || false, plan: prev.plan || null } });
  }
  sheets.setConn(null);
  sheets.reset();
  notify();
  return fetchAll();
}

export const syncNow = () => (mode() === 'sheets' ? sheets.refresh() : Promise.resolve(null));
export function syncStatus() { return mode() === 'sheets' ? { mode: 'sheets', ...sheets.getStatus() } : { mode: 'local', state: 'local', pending: 0 }; }
export function onSyncStatus(fn) { syncFns.add(fn); return () => syncFns.delete(fn); }
/** Called with fresh data when a pull brings changes made on another device. */
export function onRemote(fn) { sheets.onRemote((d) => fn(present(d))); }
