/**
 * Google Sheets backend: your own spreadsheet, reached through a small Apps Script web app
 * (backend/Code.gs). Setup: backend/SETUP.md.
 *
 * How syncing works
 *  - The app keeps a full copy of your data in this browser and opens from it instantly,
 *    then pulls the latest from the sheet (at start, when you come back to the tab, every few
 *    minutes while the tab is visible, when the connection returns, and on "Sync now").
 *  - Every change is applied to the local copy at once and added to a queue. The queue is
 *    sent in batches a moment later, retried with backoff while offline, and replayed on top
 *    of fresh data after each pull, so nothing you did offline is lost.
 *  - All operations are idempotent (see ops.js), so a retried request never duplicates rows.
 *
 * Requests are plain POSTs with a text/plain body. That keeps them "simple" CORS requests
 * (no preflight), which Apps Script web apps require.
 */
import { storage } from './storage.js';
import { apply, normalize, clone } from './ops.js';

const K = { conn: 'tickoff.sheets.conn', cache: 'tickoff.sheets.cache', queue: 'tickoff.sheets.queue', meta: 'tickoff.sheets.meta' };
const BATCH = 200;          // operations per request
const FLUSH_DELAY = 700;    // ms to wait for more changes before sending
const POLL_EVERY = 5 * 60e3; // pull while the tab is visible
const RETRY = [2000, 5000, 15000, 30000, 60000];

let db = null;
let queue = storage.get(K.queue) || [];
let meta = storage.get(K.meta) || {};
let status = { state: 'idle', error: null, lastSync: meta.lastSync || null, pending: queue.length };
const statusFns = new Set();
let remoteFn = null;
let flushTimer = 0;
let retryTimer = 0;
let retryN = 0;
let flushing = null;
let refreshing = null;
let pullLog = null; // operations sent while a pull is in flight, replayed on top of its answer

export const id = 'sheets';

export class SyncError extends Error {
  constructor(message, kind) { super(message); this.name = 'SyncError'; this.kind = kind; } // network | auth | server | format
}

// ---------- connection ----------
export const conn = () => storage.get(K.conn);
export function setConn(c) { if (c) storage.set(K.conn, c); else storage.remove(K.conn); }

// ---------- persistence ----------
const saveQueue = () => storage.set(K.queue, queue);
const saveMeta = () => storage.set(K.meta, meta);
const saveCache = () => storage.set(K.cache, db);

function setStatus(patch) {
  status = { ...status, ...patch, pending: queue.length };
  statusFns.forEach((fn) => { try { fn({ ...status }); } catch (e) { console.error(e); } });
}

// ---------- transport ----------
async function call(body, c = conn(), timeout = 30000) {
  if (!c || !c.url || !c.token) throw new SyncError('Not connected to a Google Sheet', 'auth');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  let res;
  try {
    res = await fetch(c.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...body, token: c.token }),
      redirect: 'follow',
      cache: 'no-store',
      signal: ctrl.signal,
    });
  } catch (e) {
    const msg = navigator.onLine === false ? "You're offline"
      : e.name === 'AbortError' ? 'Your Google Sheet took too long to answer'
      : "Couldn't reach your Google Sheet. Check the web app URL and that it is deployed with access set to “Anyone”.";
    throw new SyncError(msg, 'network');
  } finally {
    clearTimeout(timer);
  }
  let j;
  try { j = JSON.parse(await res.text()); } catch {
    throw new SyncError("That URL didn't answer like the TickOff backend. Use the /exec URL from Deploy › Manage deployments.", 'format');
  }
  if (!j || !j.ok) throw new SyncError((j && j.error) || 'Your Google Sheet returned an error', j && j.code === 'auth' ? 'auth' : 'server');
  return j;
}

// ---------- sending queued changes ----------
function scheduleFlush() {
  clearTimeout(flushTimer);
  flushTimer = setTimeout(() => flush().catch(() => {}), FLUSH_DELAY);
}

function scheduleRetry(kind) {
  clearTimeout(retryTimer);
  const wait = kind === 'auth' || kind === 'format' ? RETRY[RETRY.length - 1] : RETRY[Math.min(retryN, RETRY.length - 1)];
  retryN++;
  retryTimer = setTimeout(() => { if (conn()) flush().catch(() => {}); }, wait);
}

export function flush() {
  if (flushing) return flushing;
  clearTimeout(flushTimer);
  if (!queue.length || !conn()) return Promise.resolve();
  flushing = (async () => {
    try {
      while (queue.length) {
        setStatus({ state: 'syncing' });
        const batch = queue.slice(0, BATCH);
        const j = await call({ op: 'apply', ops: batch });
        queue.splice(0, batch.length);
        saveQueue();
        if (pullLog) pullLog.push(...batch);
        if (j.skipped && j.skipped.length) console.warn('[TickOff] The sheet skipped some changes:', j.skipped);
      }
      retryN = 0;
      clearTimeout(retryTimer);
      meta.lastSync = Date.now();
      saveMeta();
      setStatus({ state: 'synced', error: null, lastSync: meta.lastSync });
    } catch (e) {
      setStatus({ state: e.kind === 'network' ? 'offline' : 'error', error: e.message });
      scheduleRetry(e.kind);
      throw e;
    } finally {
      flushing = null;
    }
  })();
  return flushing;
}

// ---------- pulling the latest data ----------
export function refresh({ initial = false } = {}) {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    setStatus({ state: 'syncing', error: null });
    try {
      await flush();
      pullLog = [];
      const j = await call({ op: 'bootstrap' });
      const fresh = normalize(j.data);
      // Changes made while the request was in flight: sent ones may or may not be in the answer
      // (re-applying is harmless), queued ones certainly aren't.
      [...pullLog, ...queue].forEach((op) => apply(fresh, op));
      const changed = !db || JSON.stringify(fresh) !== JSON.stringify(db);
      db = fresh;
      saveCache();
      meta.lastSync = Date.now();
      meta.lastPull = meta.lastSync;
      if (j.sheetUrl) meta.sheetUrl = j.sheetUrl;
      saveMeta();
      setStatus({ state: queue.length ? 'pending' : 'synced', error: null, lastSync: meta.lastSync });
      if (queue.length) scheduleFlush();
      if (!initial && changed && remoteFn) remoteFn(clone(db));
      return clone(db);
    } catch (e) {
      setStatus({ state: e.kind === 'network' ? 'offline' : 'error', error: e.message });
      if (queue.length) scheduleRetry(e.kind);
      throw e;
    } finally {
      pullLog = null;
      refreshing = null;
    }
  })();
  return refreshing;
}

const stale = (ms) => Date.now() - (meta.lastPull || 0) > ms;
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { if (conn()) refresh().catch(() => {}); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && conn() && db && stale(30e3)) refresh().catch(() => {});
  });
  setInterval(() => {
    if (document.visibilityState === 'visible' && conn() && db && stale(POLL_EVERY - 1000)) refresh().catch(() => {});
  }, 30e3);
}

// ---------- backend interface ----------
export async function loadAll() {
  const cached = storage.get(K.cache);
  if (cached) {
    db = normalize(cached);
    setStatus({ state: queue.length ? 'pending' : 'synced', lastSync: meta.lastSync || null });
    setTimeout(() => refresh().catch(() => {}), 250);
    return clone(db);
  }
  try {
    return await refresh({ initial: true });
  } catch (e) {
    // Offline on a device that has never synced: start empty and fill in once the sheet answers.
    db = normalize({});
    setTimeout(() => refresh().catch(() => {}), 5000);
    return clone(db);
  }
}

export function write(op) {
  if (!db) db = normalize(storage.get(K.cache) || {});
  apply(db, op);
  saveCache();
  queue.push(op);
  saveQueue();
  setStatus({ state: status.state === 'syncing' ? 'syncing' : 'pending' });
  scheduleFlush();
}

export function snapshot() { return clone(db || normalize(storage.get(K.cache) || {})); }

export async function replaceAll(data) {
  const d = normalize(data);
  await call({ op: 'replaceAll', data: d }, conn(), 120000);
  db = d;
  queue = [];
  saveQueue();
  saveCache();
  meta.lastSync = Date.now();
  meta.lastPull = meta.lastSync;
  saveMeta();
  setStatus({ state: 'synced', error: null, lastSync: meta.lastSync });
  return clone(db);
}

// ---------- connection helpers ----------
export const ping = (c) => call({ op: 'ping' }, c, 30000);
export const sendReplaceAll = (c, data) => call({ op: 'replaceAll', data: normalize(data) }, c, 120000);
export const getStatus = () => ({ ...status, pending: queue.length });
export function onStatus(fn) { statusFns.add(fn); return () => statusFns.delete(fn); }
export function onRemote(fn) { remoteFn = fn; }
export const sheetUrl = () => meta.sheetUrl || (conn() && conn().sheetUrl) || null;
export const pending = () => queue.length;

/** Forget everything about the current sheet (used when connecting or disconnecting). */
export function reset() {
  clearTimeout(flushTimer);
  clearTimeout(retryTimer);
  retryN = 0;
  db = null;
  queue = [];
  saveQueue();
  storage.remove(K.cache);
  meta = {};
  saveMeta();
  setStatus({ state: 'idle', error: null, lastSync: null });
}
