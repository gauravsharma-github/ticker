/**
 * TickOff – Google Sheets backend (Apps Script web app)
 *
 * Paste this whole file into Extensions › Apps Script of an empty Google Sheet, run setup()
 * once, then deploy it as a web app (Execute as: Me, Who has access: Anyone).
 * Full steps: backend/SETUP.md
 *
 * Tabs (one row per item; you can read, sort and chart them like any sheet):
 *   habits        one row per habit
 *   logs          one row per habit per day that has a value (habitId, date, value)
 *   checks        checklist items ticked per habit per day
 *   journal       journal notes (text only)
 *   categories    habit categories
 *   achievements  unlocked achievements and the day they were unlocked
 *   settings      app settings as key / value
 *
 * The web app accepts POST requests with a JSON body (sent as text/plain):
 *   { token, op: 'ping' }                      → row counts per tab
 *   { token, op: 'bootstrap' }                 → all data
 *   { token, op: 'apply', ops: [ ... ] }       → changes (same operations as js/api/ops.js)
 *   { token, op: 'replaceAll', data: { ... } } → overwrite every tab
 * Every request must carry the secret key created by setup(). It is kept in Script
 * Properties, never in the web app you host, and you can replace it any time from the
 * TickOff menu in the sheet.
 *
 * @OnlyCurrentDoc  (the script can only touch this one spreadsheet)
 */

var BACKEND_VERSION = 1;

// Column types: s = text, n = number, b = true/false, j = JSON text
var TABS = {
  habits: { key: ['id'], cols: [['id', 's'], ['name', 's'], ['description', 's'], ['icon', 's'], ['color', 's'], ['type', 's'], ['target', 'n'], ['unit', 's'], ['frequency', 'j'], ['startDate', 's'], ['reminders', 'j'], ['categoryId', 's'], ['checklist', 'j'], ['archived', 'b'], ['order', 'n'], ['createdAt', 's'], ['extra', 'j']] },
  logs: { key: ['habitId', 'date'], cols: [['habitId', 's'], ['date', 's'], ['value', 'n']] },
  checks: { key: ['habitId', 'date'], cols: [['habitId', 's'], ['date', 's'], ['items', 'j']] },
  journal: { key: ['id'], cols: [['id', 's'], ['habitId', 's'], ['date', 's'], ['title', 's'], ['text', 's'], ['createdAt', 's'], ['extra', 'j']] },
  categories: { key: ['id'], cols: [['id', 's'], ['name', 's'], ['color', 's'], ['extra', 'j']] },
  achievements: { key: ['id'], cols: [['id', 's'], ['unlockedOn', 's']] },
  settings: { key: ['key'], cols: [['key', 's'], ['value', 'j']] },
};
var COLL_TAB = { habits: 'habits', entries: 'journal', categories: 'categories' };
var NULLABLE = { categoryId: 1, habitId: 1 };
var DAY_TEXT = { date: 1, startDate: 1, unlockedOn: 1 };
var DROP = { photos: 1, audio: 1 }; // journal photos and voice notes are not stored in the sheet
var DEVICE_ONLY = { lock: 1 };       // settings that stay on each device
var MAX_CELL = 49000;                // a cell holds at most 50,000 characters
var FAST_LIMIT = 20;                 // edited/removed rows per tab before the tab is rewritten in one go
var MAX_OPS = 500;
var DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

// ---------------------------------------------------------------- Entry points

function doGet() {
  return ContentService.createTextOutput('TickOff backend v' + BACKEND_VERSION + ' is running. Connect from TickOff › Settings › Google Sheet sync.');
}

function doPost(e) {
  var req;
  try { req = JSON.parse(e && e.postData && e.postData.contents); } catch (err) { return out_({ ok: false, code: 'bad', error: 'Bad request body' }); }
  var token = PropertiesService.getScriptProperties().getProperty('TOKEN');
  if (!token) return out_({ ok: false, code: 'setup', error: 'The sheet is not set up yet. In Apps Script, run setup once.' });
  if (!req || req.token !== token) return out_({ ok: false, code: 'auth', error: 'Wrong secret key. Copy it again from TickOff › Connection details in your sheet.' });

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return out_({ ok: false, code: 'busy', error: 'The sheet is busy. Please try again.' });
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    switch (req.op) {
      case 'ping': return out_(ping_(ss));
      case 'bootstrap': return out_({ ok: true, version: BACKEND_VERSION, sheetUrl: ss.getUrl(), data: readAll_(new Ctx_(ss)) });
      case 'apply': return out_(applyOps_(ss, req.ops));
      case 'replaceAll': return out_(replaceAll_(ss, req.data));
      default: return out_({ ok: false, code: 'bad', error: 'Unknown request: ' + req.op });
    }
  } catch (err) {
    console.error(err);
    return out_({ ok: false, code: 'server', error: 'Sheet error: ' + ((err && err.message) || err) });
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ---------------------------------------------------------------- Setup & menu

/** Creates the tabs and the secret key. Safe to run again: it only adds what is missing. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABS).forEach(function (name) { ensureSheet_(ss, name); });
  // Remove the empty starter tab ("Sheet1" or its translation).
  ss.getSheets().forEach(function (sh) {
    if (!TABS[sh.getName()] && sh.getLastRow() === 0 && sh.getLastColumn() === 0 && ss.getSheets().length > 1) ss.deleteSheet(sh);
  });
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('TOKEN');
  if (!token) { token = newToken_(); props.setProperty('TOKEN', token); }
  console.log('TickOff is set up. Secret key: ' + token);
  try { showConnectionDetails(); } catch (e) { /* run from the editor without the sheet open: the key is in the log above */ }
  return token;
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('TickOff')
    .addItem('Connection details', 'showConnectionDetails')
    .addItem('Set up / repair tabs', 'setup')
    .addSeparator()
    .addItem('Create a new secret key', 'rotateKey')
    .addToUi();
}

function showConnectionDetails() {
  var token = PropertiesService.getScriptProperties().getProperty('TOKEN');
  if (!token) { SpreadsheetApp.getUi().alert('Run setup first (Extensions › Apps Script › setup › Run).'); return; }
  var url = webAppUrl_();
  var isExec = !!url && /\/exec$/.test(url);
  var code = isExec ? 'TICKOFF1:' + Utilities.base64Encode(JSON.stringify({ u: url, t: token }), Utilities.Charset.UTF_8) : '';
  var box = function (label, value) {
    return '<label>' + label + '</label><textarea readonly onclick="this.select()">' + esc_(value) + '</textarea>';
  };
  var html = '<style>body{font:13px/1.45 Arial,sans-serif;color:#222;margin:4px}label{display:block;font-weight:bold;margin:12px 0 4px}' +
    'textarea{width:100%;box-sizing:border-box;font:12px monospace;padding:6px;height:46px;resize:none}p{margin:6px 0;color:#555}</style>' +
    (code ? box('Connection code (easiest: paste this in TickOff)', code) : '') +
    box('Web app URL', url || 'Not deployed yet: Deploy › New deployment › Web app') +
    box('Secret key', token) +
    (isExec ? '' : '<p>Use the URL that ends in <b>/exec</b> from Deploy › Manage deployments.</p>') +
    '<p>Anyone with the URL and key can read and change this data. Keep them private.</p>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(560).setHeight(code ? 400 : 330), 'TickOff connection details');
}

/** Replaces the secret key. Every connected device has to connect again. */
function rotateKey() {
  var ui = SpreadsheetApp.getUi();
  var ok = ui.alert('Create a new secret key?', 'Devices using the old key will stop syncing until you connect them again with the new one.', ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;
  PropertiesService.getScriptProperties().setProperty('TOKEN', newToken_());
  showConnectionDetails();
}

function webAppUrl_() {
  try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; }
}
function newToken_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40); }
function esc_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

// ---------------------------------------------------------------- Requests

function ping_(ss) {
  var ctx = new Ctx_(ss);
  var counts = {};
  Object.keys(TABS).forEach(function (name) { counts[name] = live_(tab_(ctx, name)).length; });
  return { ok: true, version: BACKEND_VERSION, name: ss.getName(), sheetUrl: ss.getUrl(), counts: counts };
}

function readAll_(ctx) {
  var data = { habits: [], logs: {}, checks: {}, entries: [], categories: [], achievements: {}, settings: {} };
  data.habits = live_(tab_(ctx, 'habits')).map(function (r) { return r.o; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
  live_(tab_(ctx, 'logs')).forEach(function (r) {
    var o = r.o;
    if (!o.value) return;
    (data.logs[o.habitId] = data.logs[o.habitId] || {})[o.date] = o.value;
  });
  live_(tab_(ctx, 'checks')).forEach(function (r) {
    var o = r.o;
    if (!o.items || !o.items.length) return;
    (data.checks[o.habitId] = data.checks[o.habitId] || {})[o.date] = o.items;
  });
  data.entries = live_(tab_(ctx, 'journal')).map(function (r) { return r.o; });
  data.categories = live_(tab_(ctx, 'categories')).map(function (r) { return r.o; });
  live_(tab_(ctx, 'achievements')).forEach(function (r) { data.achievements[r.o.id] = r.o.unlockedOn; });
  live_(tab_(ctx, 'settings')).forEach(function (r) { if (!DEVICE_ONLY[r.o.key]) data.settings[r.o.key] = r.o.value; });
  return data;
}

function applyOps_(ss, ops) {
  if (!Array.isArray(ops)) return { ok: false, code: 'bad', error: 'ops must be a list' };
  if (ops.length > MAX_OPS) return { ok: false, code: 'bad', error: 'Too many changes in one request (max ' + MAX_OPS + ')' };
  var ctx = new Ctx_(ss);
  var skipped = [];
  ops.forEach(function (op, i) {
    var why = applyOne_(ctx, op);
    if (why) skipped.push({ i: i, op: op && op.op, reason: why });
  });
  commitAll_(ctx);
  return { ok: true, applied: ops.length - skipped.length, skipped: skipped, warnings: ctx.warnings };
}

/** Applies one operation. Returns a reason when the operation is skipped. */
function applyOne_(ctx, op) {
  if (!op || typeof op !== 'object') return 'not an object';
  var tname = COLL_TAB[op.coll];
  switch (op.op) {
    case 'put': {
      if (!tname) return 'unknown collection';
      if (!isObj_(op.item) || !okId_(op.item.id)) return 'item needs an id';
      upsert_(tab_(ctx, tname), op.item);
      return '';
    }
    case 'patch': {
      if (!tname) return 'unknown collection';
      if (!okId_(op.id) || !isObj_(op.patch)) return 'patch needs an id and fields';
      patch_(tab_(ctx, tname), op.id, op.patch);
      return '';
    }
    case 'patchMany': {
      if (!tname) return 'unknown collection';
      if (!Array.isArray(op.patches)) return 'patches must be a list';
      var t = tab_(ctx, tname);
      op.patches.forEach(function (p) { if (isObj_(p) && okId_(p.id)) patch_(t, p.id, p); });
      return '';
    }
    case 'remove': {
      if (!tname) return 'unknown collection';
      if (!Array.isArray(op.ids)) return 'ids must be a list';
      var ids = {};
      op.ids.forEach(function (id) { if (okId_(id)) ids[id] = 1; });
      var tt = tab_(ctx, tname);
      Object.keys(ids).forEach(function (id) { remove_(tt, id); });
      if (op.coll === 'habits') {
        ['logs', 'checks', 'journal'].forEach(function (n) {
          live_(tab_(ctx, n)).forEach(function (r) { if (ids[r.o.habitId]) remove_(r.t, keyOf_(r.t.def, r.o)); });
        });
      }
      if (op.coll === 'categories') {
        live_(tab_(ctx, 'habits')).forEach(function (r) { if (ids[r.o.categoryId]) { r.o.categoryId = null; r.dirty = true; } });
      }
      return '';
    }
    case 'log': {
      if (!okId_(op.habitId) || !DAY_RE.test(op.date)) return 'log needs habitId and date';
      var v = Number(op.value) || 0;
      var lt = tab_(ctx, 'logs');
      if (v) upsert_(lt, { habitId: op.habitId, date: op.date, value: v }); else remove_(lt, op.habitId + '|' + op.date);
      return '';
    }
    case 'check': {
      if (!okId_(op.habitId) || !DAY_RE.test(op.date)) return 'check needs habitId and date';
      var items = Array.isArray(op.items) ? op.items.map(String) : [];
      var ct = tab_(ctx, 'checks');
      if (items.length) upsert_(ct, { habitId: op.habitId, date: op.date, items: items }); else remove_(ct, op.habitId + '|' + op.date);
      return '';
    }
    case 'settings': {
      if (!isObj_(op.patch)) return 'settings needs fields';
      var st = tab_(ctx, 'settings');
      Object.keys(op.patch).forEach(function (k) {
        if (DEVICE_ONLY[k] || !okId_(k)) return;
        if (op.patch[k] === undefined) remove_(st, k); else upsert_(st, { key: k, value: op.patch[k] });
      });
      return '';
    }
    case 'achievements': {
      if (!isObj_(op.map)) return 'achievements needs a map';
      var at = tab_(ctx, 'achievements');
      Object.keys(op.map).forEach(function (id) { if (okId_(id)) upsert_(at, { id: id, unlockedOn: String(op.map[id] || '') }); });
      return '';
    }
    default:
      return 'unknown operation';
  }
}

function replaceAll_(ss, data) {
  if (!isObj_(data) || !Array.isArray(data.habits) || !isObj_(data.logs)) return { ok: false, code: 'bad', error: 'Not TickOff data' };
  var ctx = new Ctx_(ss);
  var lists = {
    habits: data.habits,
    journal: Array.isArray(data.entries) ? data.entries : [],
    categories: Array.isArray(data.categories) ? data.categories : [],
    logs: [], checks: [], achievements: [], settings: [],
  };
  Object.keys(data.logs).forEach(function (h) {
    var days = data.logs[h] || {};
    Object.keys(days).forEach(function (d) { if (Number(days[d]) && DAY_RE.test(d)) lists.logs.push({ habitId: h, date: d, value: Number(days[d]) }); });
  });
  var checks = isObj_(data.checks) ? data.checks : {};
  Object.keys(checks).forEach(function (h) {
    var days = checks[h] || {};
    Object.keys(days).forEach(function (d) { if (Array.isArray(days[d]) && days[d].length && DAY_RE.test(d)) lists.checks.push({ habitId: h, date: d, items: days[d].map(String) }); });
  });
  var ach = isObj_(data.achievements) ? data.achievements : {};
  Object.keys(ach).forEach(function (id) { lists.achievements.push({ id: id, unlockedOn: String(ach[id] || '') }); });
  var settings = isObj_(data.settings) ? data.settings : {};
  Object.keys(settings).forEach(function (k) { if (!DEVICE_ONLY[k] && settings[k] !== undefined) lists.settings.push({ key: k, value: settings[k] }); });

  var counts = {};
  Object.keys(TABS).forEach(function (name) {
    var t = tab_(ctx, name);
    t.rows = [];
    t.index = {};
    t.full = true;
    lists[name].forEach(function (o) { if (isObj_(o) && okKey_(t.def, o)) upsert_(t, o); });
    counts[name] = live_(t).length;
  });
  commitAll_(ctx);
  return { ok: true, counts: counts, warnings: ctx.warnings };
}

// ---------------------------------------------------------------- Tables in memory

function Ctx_(ss) { this.ss = ss; this.tabs = {}; this.warnings = []; }

function ensureSheet_(ss, name) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  var cols = TABS[name].cols.map(function (c) { return c[0]; });
  var lastCol = sh.getLastColumn();
  var headers = lastCol ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String) : [];
  var missing = cols.filter(function (c) { return headers.indexOf(c) < 0; });
  if (missing.length) {
    var need = headers.length + missing.length;
    if (sh.getMaxColumns() < need) sh.insertColumnsAfter(sh.getMaxColumns(), need - sh.getMaxColumns());
    sh.getRange(1, headers.length + 1, 1, missing.length).setValues([missing]).setFontWeight('bold');
  }
  sh.setFrozenRows(1);
  return sh;
}

function tab_(ctx, name) {
  if (ctx.tabs[name]) return ctx.tabs[name];
  var def = TABS[name];
  var sh = ensureSheet_(ctx.ss, name);
  var lastCol = sh.getLastColumn();
  var headers = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  var types = {};
  def.cols.forEach(function (c) { types[c[0]] = c[1]; });
  var t = { name: name, def: def, sh: sh, headers: headers, types: types, rows: [], index: {}, full: false };
  var lastRow = sh.getLastRow();
  if (lastRow >= 2) {
    sh.getRange(2, 1, lastRow - 1, lastCol).getValues().forEach(function (raw, i) {
      var o = fromRow_(t, raw);
      if (!okKey_(def, o)) return; // blank or broken row
      var r = { t: t, o: o, raw: raw, row: i + 2, dirty: false, removed: false };
      var k = keyOf_(def, o);
      if (t.index[k]) t.index[k].removed = true; // duplicate row: keep the last one
      t.index[k] = r;
      t.rows.push(r);
    });
  }
  ctx.tabs[name] = t;
  return t;
}

function live_(t) { return t.rows.filter(function (r) { return !r.removed; }); }
function keyOf_(def, o) { return def.key.map(function (k) { return o[k]; }).join('|'); }
function okKey_(def, o) { return def.key.every(function (k) { return okId_(o[k]) || (k === 'date' && DAY_RE.test(o[k])); }); }
function okId_(v) { return typeof v === 'string' && v.length > 0 && v.length <= 200; }
function isObj_(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }

function upsert_(t, o) {
  var k = keyOf_(t.def, o);
  var r = t.index[k];
  if (r && !r.removed) { r.o = JSON.parse(JSON.stringify(o)); r.dirty = true; return; }
  r = { t: t, o: JSON.parse(JSON.stringify(o)), raw: null, row: 0, dirty: true, removed: false };
  t.index[k] = r;
  t.rows.push(r);
}

function patch_(t, id, patch) {
  var r = t.index[id];
  if (!r || r.removed) return;
  Object.keys(patch).forEach(function (k) { r.o[k] = JSON.parse(JSON.stringify(patch[k] === undefined ? null : patch[k])); });
  r.o.id = id;
  r.dirty = true;
}

function remove_(t, k) {
  var r = t.index[k];
  if (!r || r.removed) return;
  r.removed = true;
  delete t.index[k];
}

function commitAll_(ctx) {
  Object.keys(ctx.tabs).forEach(function (name) { commit_(ctx, ctx.tabs[name]); });
}

/** Writes changes back: single rows when only a few changed, otherwise the whole tab at once. */
function commit_(ctx, t) {
  var live = live_(t);
  var removed = t.rows.filter(function (r) { return r.removed && r.row; });
  var dirty = live.filter(function (r) { return r.dirty && r.row; });
  var added = live.filter(function (r) { return !r.row; });
  if (!t.full && !removed.length && !dirty.length && !added.length) return;
  var sh = t.sh;
  if (t.full || removed.length > FAST_LIMIT || dirty.length > FAST_LIMIT) {
    var last = sh.getLastRow();
    if (last >= 2) sh.getRange(2, 1, last - 1, Math.max(sh.getLastColumn(), t.headers.length)).clearContent();
    if (live.length) writeRows_(ctx, t, 2, live.map(function (r) { return toRow_(ctx, t, r.o, r.raw); }));
    return;
  }
  dirty.forEach(function (r) { writeRows_(ctx, t, r.row, [toRow_(ctx, t, r.o, r.raw)]); });
  if (removed.length) {
    if (sh.getMaxRows() <= sh.getLastRow()) sh.insertRowsAfter(sh.getMaxRows(), 1); // a sheet must keep one non-frozen row
    removed.sort(function (a, b) { return b.row - a.row; }).forEach(function (r) { sh.deleteRow(r.row); });
  }
  if (added.length) writeRows_(ctx, t, Math.max(sh.getLastRow() + 1, 2), added.map(function (r) { return toRow_(ctx, t, r.o, null); }));
}

function writeRows_(ctx, t, startRow, values) {
  var sh = t.sh;
  var n = values.length;
  var width = t.headers.length;
  var need = startRow + n - 1;
  if (sh.getMaxRows() < need) sh.insertRowsAfter(sh.getMaxRows(), need - sh.getMaxRows() + 50);
  // Text columns stay plain text so "2026-11-17" or "07:00" are never turned into dates.
  t.headers.forEach(function (h, i) {
    var ty = t.types[h];
    if (ty === 's' || ty === 'j') sh.getRange(startRow, i + 1, n, 1).setNumberFormat('@');
  });
  sh.getRange(startRow, 1, n, width).setValues(values);
}

// ---------------------------------------------------------------- Value conversion

function fromRow_(t, raw) {
  var o = {};
  t.headers.forEach(function (h, i) {
    var ty = t.types[h];
    if (!ty) return; // your own extra columns are kept as they are, but not sent to the app
    var v = raw[i];
    if (h === 'extra') {
      if (v) { try { var x = JSON.parse(v); for (var k in x) if (!(k in t.types)) o[k] = x[k]; } catch (e) { /* ignore */ } }
      return;
    }
    o[h] = decode_(h, v, ty);
  });
  return o;
}

function decode_(h, v, ty) {
  if (v === '' || v === null || v === undefined) {
    if (ty === 'b') return false;
    if (ty === 's') return NULLABLE[h] ? null : '';
    return null;
  }
  if (Object.prototype.toString.call(v) === '[object Date]') {
    if (ty === 'n') return v.getTime();
    var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
    return DAY_TEXT[h] ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : Utilities.formatDate(v, 'UTC', "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'");
  }
  switch (ty) {
    case 'n': { var n = typeof v === 'number' ? v : Number(v); return isNaN(n) ? null : n; }
    case 'b': return v === true || v === 'TRUE' || v === 'true' || v === 1;
    case 'j': try { return JSON.parse(v); } catch (e) { return null; }
    default: { var s = String(v); return /^'[=+\-@]/.test(s) ? s.slice(1) : s; }
  }
}

function encode_(ctx, h, v, ty) {
  if (v === null || v === undefined) return '';
  switch (ty) {
    case 'n': { var n = typeof v === 'number' ? v : Number(v); return isNaN(n) ? '' : n; }
    case 'b': return !!v;
    case 'j': {
      var j = JSON.stringify(v);
      if (j.length > MAX_CELL) { ctx.warnings.push(h + ' was too long for one cell and was not saved'); return ''; }
      return j;
    }
    default: {
      var s = String(v);
      if (s.length > MAX_CELL) { s = s.slice(0, MAX_CELL) + '…'; ctx.warnings.push(h + ' was shortened to fit one cell'); }
      return /^[=+\-@]/.test(s) ? "'" + s : s; // never let text become a formula
    }
  }
}

function toRow_(ctx, t, o, raw) {
  var extra = {};
  var hasExtra = false;
  for (var k in o) if (!(k in t.types) && !DROP[k]) { extra[k] = o[k]; hasExtra = true; }
  return t.headers.map(function (h, i) {
    var ty = t.types[h];
    if (!ty) return raw && i < raw.length ? raw[i] : ''; // keep values in your own columns
    if (h === 'extra') return hasExtra ? encode_(ctx, h, extra, 'j') : '';
    return encode_(ctx, h, o[h], ty);
  });
}
