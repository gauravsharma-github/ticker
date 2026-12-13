// In-memory stand-in for the Apps Script services Code.gs uses (SpreadsheetApp, PropertiesService,
// LockService, ContentService, Utilities, ...). It copies the parts of Google Sheets behaviour that
// matter for TickOff: text that looks like a date, number or formula is converted unless the cell is
// formatted as plain text ("@") or starts with an apostrophe, a sheet keeps at least one
// non-frozen row, and rows shift when one is deleted.
// Used by backend/dev/server.js and the tests. Not needed on Google's servers.
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const vm = require('vm');
const path = require('path');

function parseValue(v, fmt) {
  if (typeof v !== 'string') return v;
  if (v.startsWith("'")) return v.slice(1); // apostrophe forces text and is not stored
  if (fmt === '@') return v; // plain-text cell
  if (v.startsWith('=')) return '#ERROR!';
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(v + 'T00:00:00');
  if (/^\d{1,2}:\d{2}$/.test(v)) { const [h, m] = v.split(':').map(Number); return new Date(1899, 11, 30, h, m); }
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  if (v === 'TRUE' || v === 'FALSE') return v === 'TRUE';
  return v;
}

function makeSheet(name, data) {
  const sh = data || { name, cells: [], formats: [], maxRows: 1000, maxCols: 26, frozen: 0 };
  const cell = (r, c) => (sh.cells[r - 1] && sh.cells[r - 1][c - 1] !== undefined && sh.cells[r - 1][c - 1] !== null ? sh.cells[r - 1][c - 1] : '');
  const put = (r, c, v) => { (sh.cells[r - 1] ||= [])[c - 1] = v; };
  const fmt = (r, c) => (sh.formats[r - 1] && sh.formats[r - 1][c - 1]) || '';
  const setFmt = (r, c, f) => { (sh.formats[r - 1] ||= [])[c - 1] = f; };
  const range = (r, c, nr = 1, nc = 1) => {
    if (r < 1 || c < 1 || nr < 1 || nc < 1 || r + nr - 1 > sh.maxRows || c + nc - 1 > sh.maxCols) {
      throw new Error(`Range out of bounds on ${sh.name}: row ${r}, col ${c}, ${nr}x${nc} (sheet is ${sh.maxRows}x${sh.maxCols})`);
    }
    const R = {
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => cell(r + i, c + j))),
      setValues: (vals) => {
        if (vals.length !== nr || vals.some((row) => row.length !== nc)) throw new Error(`setValues size mismatch on ${sh.name}: expected ${nr}x${nc}`);
        vals.forEach((row, i) => row.forEach((v, j) => put(r + i, c + j, parseValue(v === null || v === undefined ? '' : v, fmt(r + i, c + j)))));
        return R;
      },
      setNumberFormat: (f) => { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) setFmt(r + i, c + j, f); return R; },
      setFontWeight: () => R,
      clearContent: () => { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) put(r + i, c + j, ''); return R; },
    };
    return R;
  };
  const used = (row) => row && row.some((v) => v !== '' && v !== undefined && v !== null);
  return {
    _data: sh,
    getName: () => sh.name,
    getRange: range,
    getLastRow: () => { for (let i = sh.cells.length; i > 0; i--) if (used(sh.cells[i - 1])) return i; return 0; },
    getLastColumn: () => { let m = 0; sh.cells.forEach((row) => row && row.forEach((v, j) => { if (v !== '' && v !== undefined && v !== null) m = Math.max(m, j + 1); })); return m; },
    getMaxRows: () => sh.maxRows,
    getMaxColumns: () => sh.maxCols,
    insertRowsAfter: (after, n) => {
      const f = sh.formats[after - 1] ? [...sh.formats[after - 1]] : [];
      sh.cells.splice(after, 0, ...Array.from({ length: n }, () => []));
      sh.formats.splice(after, 0, ...Array.from({ length: n }, () => [...f]));
      sh.maxRows += n;
    },
    insertColumnsAfter: (after, n) => { sh.maxCols += n; },
    deleteRow: (r) => {
      if (r <= sh.frozen) throw new Error('Cannot delete a frozen row');
      if (sh.maxRows - sh.frozen <= 1) throw new Error("You can't delete all the rows on the sheet that are not frozen.");
      sh.cells.splice(r - 1, 1);
      sh.formats.splice(r - 1, 1);
      sh.maxRows -= 1;
    },
    setFrozenRows: (n) => { sh.frozen = n; },
  };
}

/** Builds the global scope Code.gs runs in. `state` is a plain object you can save as JSON. */
function makeEnv(state, { url = 'http://localhost:8787/macros/s/dev/exec' } = {}) {
  state.sheets ||= { Sheet1: { name: 'Sheet1', cells: [], formats: [], maxRows: 1000, maxCols: 26, frozen: 0 } };
  state.props ||= {};
  const sheets = {};
  Object.keys(state.sheets).forEach((n) => { sheets[n] = makeSheet(n, state.sheets[n]); });
  const ss = {
    getSheetByName: (n) => sheets[n] || null,
    insertSheet: (n) => { sheets[n] = makeSheet(n); state.sheets[n] = sheets[n]._data; return sheets[n]; },
    getSheets: () => Object.values(sheets),
    deleteSheet: (s) => { delete sheets[s.getName()]; delete state.sheets[s.getName()]; },
    getUrl: () => 'https://docs.google.com/spreadsheets/d/LOCAL-DEV/edit',
    getName: () => 'TickOff data (local dev)',
    getSpreadsheetTimeZone: () => 'Asia/Kolkata',
  };
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const ctx = {
    console, JSON, Date, Math, Object, Array, String, Number, isNaN, RegExp, Error,
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, flush: () => {}, getUi: () => { throw new Error('No UI in this context'); } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => state.props[k] || null, setProperty: (k, v) => { state.props[k] = String(v); } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock: () => true, releaseLock: () => {} }) },
    ContentService: {
      MimeType: { JSON: 'application/json', TEXT: 'text/plain' },
      createTextOutput: (s) => { const o = { content: s, mime: 'text/plain', setMimeType(m) { o.mime = m; return o; }, getContent: () => s }; return o; },
    },
    ScriptApp: { getService: () => ({ getUrl: () => url }) },
    HtmlService: { createHtmlOutput: () => { throw new Error('No UI in this context'); } },
    Logger: { log: (...a) => console.log(...a) },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      Charset: { UTF_8: 'utf8' },
      base64Encode: (s) => Buffer.from(String(s), 'utf8').toString('base64'),
      formatDate: (d, tz, f) => {
        if (f === 'yyyy-MM-dd') return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        if (f === 'HH:mm') return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
        return d.toISOString();
      },
    },
  };
  return { ctx, ss, sheets };
}

/** Loads Code.gs into a fresh scope bound to `state`. Returns that scope (doPost, setup, ...). */
function loadBackend(state, opts) {
  const { ctx } = makeEnv(state, opts);
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8'), ctx, { filename: 'Code.gs' });
  return ctx;
}

// JSON helpers so the fake sheet can be saved between runs (Dates survive the trip).
function save(state) {
  return JSON.stringify(state, function (k, v) { const raw = this[k]; return raw instanceof Date ? { $date: raw.toISOString() } : v; });
}
function revive(json) {
  return JSON.parse(json, (k, v) => (v && typeof v === 'object' && typeof v.$date === 'string' ? new Date(v.$date) : v));
}

module.exports = { makeEnv, makeSheet, loadBackend, parseValue, save, revive };
