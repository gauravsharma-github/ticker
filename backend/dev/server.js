#!/usr/bin/env node
// Runs backend/Code.gs on your computer against an in-memory fake spreadsheet, and serves the app.
// Lets you try and change the backend without deploying anything to Google.
//
//   node backend/dev/server.js            (or: npm run dev)
//
//   App:      http://localhost:8787/
//   Web app:  http://localhost:8787/macros/s/dev/exec   (paste this into Settings › Google Sheet sync)
//   Key:      printed below (or set one with TICKOFF_DEV_KEY=...)
//
// It behaves like a real Apps Script web app: POST /exec answers with a 302 redirect to the
// result, the result allows any origin, and preflight (OPTIONS) requests are rejected, so a
// request the browser would preflight fails here exactly as it would against Google.
// Data is kept in backend/dev/.dev-sheet.json between runs (delete it to start over).
// Options: PORT=8787, DELAY=0 (ms added to every answer), TICKOFF_DEV_KEY, --fresh (ignore saved data)
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { loadBackend, save, revive } = require('./fake-sheets');

const PORT = Number(process.env.PORT) || 8787;
const DELAY = Number(process.env.DELAY) || 0;
const ROOT = path.resolve(__dirname, '..', '..');
const STORE = path.join(__dirname, '.dev-sheet.json');
const EXEC = '/macros/s/dev/exec';
const BASE = `http://localhost:${PORT}`;

let state = {};
if (!process.argv.includes('--fresh') && fs.existsSync(STORE)) {
  try { state = revive(fs.readFileSync(STORE, 'utf8')); } catch (e) { console.warn('Could not read saved data, starting fresh:', e.message); }
}
const gs = loadBackend(state, { url: BASE + EXEC });
if (process.env.TICKOFF_DEV_KEY) state.props.TOKEN = process.env.TICKOFF_DEV_KEY;
const token = gs.setup();
const persist = () => { try { fs.writeFileSync(STORE, save(state)); } catch (e) { console.warn('Could not save:', e.message); } };
persist();

const results = new Map();
let n = 0;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, BASE);
  if (req.method === 'OPTIONS') { res.writeHead(405); return res.end(); } // Apps Script has no preflight support

  if (url.pathname === EXEC && req.method === 'POST') {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => setTimeout(() => {
      let out;
      try { out = gs.doPost({ postData: { contents: body, type: req.headers['content-type'] } }).getContent(); } catch (e) { out = JSON.stringify({ ok: false, code: 'server', error: e.message }); }
      persist();
      const id = String(++n);
      results.set(id, out);
      setTimeout(() => results.delete(id), 60000);
      res.writeHead(302, { Location: `/macros/echo?id=${id}`, 'Access-Control-Allow-Origin': '*' });
      res.end();
    }, DELAY));
    return;
  }
  if (url.pathname === EXEC && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    return res.end(gs.doGet().getContent());
  }
  if (url.pathname === '/macros/echo') {
    const out = results.get(url.searchParams.get('id'));
    if (!out) { res.writeHead(404, { 'Access-Control-Allow-Origin': '*' }); return res.end('Expired'); }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    return res.end(out);
  }

  // Static files: the app itself
  let file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
  const rel = path.relative(ROOT, file);
  if (rel.startsWith('..') || path.isAbsolute(rel) || rel.split(path.sep).some((p) => p.startsWith('.'))) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(buf);
  });
});

server.listen(PORT, () => {
  const code = 'TICKOFF1:' + Buffer.from(JSON.stringify({ u: BASE + EXEC, t: token })).toString('base64');
  console.log(`\nTickOff local backend is running\n\n  App:              ${BASE}/\n  Web app URL:      ${BASE + EXEC}\n  Secret key:       ${token}\n  Connection code:  ${code}\n\nIn the app: Settings › Google Sheet sync › paste the connection code.\nData is saved in ${path.relative(process.cwd(), STORE)}. Press Ctrl+C to stop.\n`);
});
