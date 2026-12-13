// Google Sheet sync: status indicator (sidebar, phone header) and the connect / manage panel.
import * as api from '../api/api.js';
import { actions } from '../core/store.js';
import { icon, esc } from '../core/dom.js';
import { timeAgo } from '../core/dates.js';
import { plural } from '../core/stats.js';
import { openSheet, openDialog, toast } from './overlays.js';

const ago = (ms) => { const t = timeAgo(ms ? new Date(ms).toISOString() : null); return t === 'Never' ? 'not yet' : t.charAt(0).toLowerCase() + t.slice(1); };

/** Icon, label and tone for the current sync state. */
export function syncView(st = api.syncStatus()) {
  if (st.mode === 'local') return { icon: 'cloud_off', label: 'This browser only', sub: 'Connect a Google Sheet to sync', tone: 'off' };
  const waiting = st.pending ? `${st.pending} change${st.pending === 1 ? '' : 's'} waiting` : '';
  switch (st.state) {
    case 'syncing': return { icon: 'sync', label: 'Syncing…', sub: 'Google Sheet', tone: 'busy' };
    case 'pending': return { icon: 'cloud_upload', label: waiting || 'Saving…', sub: 'Google Sheet', tone: 'busy' };
    case 'offline': return { icon: 'cloud_off', label: 'Offline', sub: waiting || 'Changes sync when you are back online', tone: 'warn' };
    case 'error': return { icon: 'sync_problem', label: 'Sync problem', sub: st.error || 'Tap to see details', tone: 'err' };
    case 'synced': return { icon: 'cloud_done', label: 'Synced', sub: ago(st.lastSync), tone: 'ok' };
    default: return { icon: 'cloud', label: 'Google Sheet', sub: st.lastSync ? `Synced ${ago(st.lastSync)}` : 'Connecting…', tone: 'ok' };
  }
}

const ic = (v) => icon(v.icon, v.spin ? 'spin' : '');
const sbInner = (v) => `${ic(v)}<span class="sb-sync-txt"><b>${esc(v.label)}</b><small>${esc(v.sub)}</small></span>`;

/** Sidebar row (desktop). */
export function sidebarSyncHTML() {
  const v = syncView();
  return `<button class="sb-sync tone-${v.tone}" data-act="sync-open" data-sync="sb" title="Google Sheet sync">${sbInner(v)}</button>`;
}

/** Small header button (phone). Only shown while a sheet is connected. */
export function headSyncHTML() {
  if (api.mode() !== 'sheets') return '';
  const v = syncView();
  return `<button class="icon-btn sync-ic tone-${v.tone}" data-act="sync-open" data-sync="ic" aria-label="Sync: ${esc(v.label)}">${ic(v)}</button>`;
}

function paint() {
  const v = syncView();
  document.querySelectorAll('[data-sync]').forEach((el) => {
    el.className = el.className.replace(/\btone-\w+/, `tone-${v.tone}`);
    if (el.dataset.sync === 'sb') el.innerHTML = sbInner(v);
    else { el.innerHTML = ic(v); el.setAttribute('aria-label', `Sync: ${v.label}`); }
  });
}

let started = false;
/** Keeps every indicator on screen up to date. */
export function startSyncIndicator() {
  if (started) return;
  started = true;
  api.onSyncStatus(paint);
  setInterval(paint, 30e3); // "synced 2 min ago"
}

// ---------------------------------------------------------------- panel

export function openSyncPanel() {
  return api.mode() === 'sheets' ? managePanel() : connectPanel();
}

const STEPS = `<ol class="sync-steps">
  <li>Create a new Google Sheet, open <b>Extensions › Apps Script</b>, paste the file <code>backend/Code.gs</code> and run <b>setup</b> once.</li>
  <li><b>Deploy › New deployment › Web app</b>: execute as <b>Me</b>, access <b>Anyone</b>. Copy the URL ending in <code>/exec</code>.</li>
  <li>In the sheet, open <b>TickOff › Connection details</b> and copy the connection code.</li>
</ol>`;

function connectPanel() {
  let step = 'form'; // form → choose
  let found = null;  // ping result
  let creds = null;  // { url, token }
  let busy = '';
  let error = '';
  let codeOrUrl = '';
  let key = '';

  const counts = (c) => {
    const parts = [plural(c.habits || 0, 'habit'), `${(c.logs || 0).toLocaleString()} days logged`, plural(c.journal || 0, 'note')];
    return parts.join(' · ');
  };
  const isEmpty = (c) => !c.habits && !c.logs && !c.journal && !c.categories;

  const draw = () => {
    if (step === 'choose') {
      const c = found.counts || {};
      const opts = isEmpty(c)
        ? `<p class="muted sync-p">The sheet is empty. What should it start with?</p>
           <button class="btn primary block" data-x="upload" ${busy ? 'disabled' : ''}>${icon('cloud_upload')}${busy === 'upload' ? 'Uploading…' : 'Upload this browser’s data'}</button>
           <button class="btn block" style="margin-top:10px" data-x="empty" ${busy ? 'disabled' : ''}>${icon('note_add')}${busy === 'empty' ? 'Setting up…' : 'Start empty'}</button>`
        : `<p class="muted sync-p">The sheet already has data. Which copy do you want to keep?</p>
           <button class="btn primary block" data-x="remote" ${busy ? 'disabled' : ''}>${icon('cloud_download')}${busy === 'remote' ? 'Loading…' : 'Use the sheet’s data'}</button>
           <p class="hint sync-hint">Replaces what is in this browser. Use this on your second device.</p>
           <button class="btn block" style="margin-top:10px" data-x="upload" ${busy ? 'disabled' : ''}>${icon('cloud_upload')}${busy === 'upload' ? 'Uploading…' : 'Replace the sheet with this browser’s data'}</button>`;
      return `<div class="sheet-title">${icon('table_view')}Google Sheet found</div>
        <div class="sync-found">${icon('check_circle')}<div><b>${esc(found.name || 'Your sheet')}</b><span>${esc(counts(c))}</span></div></div>
        ${opts}
        ${error ? `<p class="sync-err">${icon('error')}${esc(error)}</p>` : ''}
        <button class="btn ghost block" style="margin-top:10px" data-x="back" ${busy ? 'disabled' : ''}>Back</button>`;
    }
    const code = api.decodeCode(codeOrUrl);
    return `<div class="sheet-title">${icon('table_view')}Google Sheet sync</div>
      <p class="muted sync-p">Keep your habits in a Google Sheet you own. Your laptop and phone share the same data, it works offline, and you can open the sheet any time.</p>
      <details class="sync-how"><summary>How to set it up (5 minutes)</summary>${STEPS}<p class="hint">Full guide: <code>backend/SETUP.md</code> in the project.</p></details>
      <form class="sync-form" autocomplete="off">
        <label class="field-label" for="sync-code">Connection code or web app URL</label>
        <input id="sync-code" class="input" name="code" placeholder="TICKOFF1:… or https://script.google.com/macros/s/…/exec" value="${esc(codeOrUrl)}" spellcheck="false">
        <div class="sync-key" ${code ? 'hidden' : ''}>
          <label class="field-label" for="sync-key">Secret key</label>
          <input id="sync-key" class="input" name="key" placeholder="From TickOff › Connection details" value="${esc(key)}" spellcheck="false">
        </div>
        ${code ? `<p class="hint sync-hint">${icon('check')}Connection code recognised</p>` : ''}
        ${error ? `<p class="sync-err">${icon('error')}${esc(error)}</p>` : ''}
        <button class="btn primary block" style="margin-top:14px" ${busy ? 'disabled' : ''}>${icon('link')}${busy ? 'Checking…' : 'Check connection'}</button>
      </form>`;
  };

  openSheet({
    html: draw(),
    className: 'sync-sheet',
    onMount: (ui) => {
      const b = ui.body;
      const redraw = () => { b.innerHTML = draw(); };
      b.addEventListener('input', (e) => {
        if (e.target.name === 'code') {
          const had = !!api.decodeCode(codeOrUrl);
          codeOrUrl = e.target.value;
          if (had !== !!api.decodeCode(codeOrUrl)) { const pos = e.target.selectionStart; redraw(); const inp = b.querySelector('#sync-code'); inp.focus(); inp.setSelectionRange(pos, pos); }
        }
        if (e.target.name === 'key') key = e.target.value;
      });
      b.addEventListener('submit', async (e) => {
        e.preventDefault();
        const code = api.decodeCode(codeOrUrl);
        const c = code || { url: codeOrUrl.trim(), token: key.trim() };
        busy = 'check'; error = ''; redraw();
        try {
          found = await api.testConnection(c.url, c.token);
          creds = c;
          step = 'choose';
        } catch (err) { error = err.message; }
        busy = ''; redraw();
      });
      b.addEventListener('click', async (e) => {
        const x = e.target.closest('[data-x]');
        if (!x) return;
        const a = x.dataset.x;
        if (a === 'back') { step = 'form'; error = ''; redraw(); return; }
        if (a === 'upload' && found && !isEmpty(found.counts || {})) {
          const ok = await openDialog({ title: 'Replace the sheet?', message: 'Everything in the Google Sheet will be replaced by the data in this browser.', actions: [{ label: 'Replace the sheet', value: true, kind: 'danger' }, { label: 'Cancel', value: false, kind: 'ghost' }] });
          if (!ok) return;
        }
        busy = a; error = ''; redraw();
        try {
          await actions.connectSheet({ ...creds, initial: a, name: found.name, sheetUrl: found.sheetUrl });
          ui.close();
          toast('Connected to your Google Sheet', { icon: 'cloud_done' });
        } catch (err) {
          busy = ''; error = err.message; redraw();
        }
      });
    },
  });
}

function managePanel() {
  let busy = '';
  const draw = () => {
    const st = api.syncStatus();
    const v = syncView(st);
    const c = api.connection() || {};
    return `<div class="sheet-title">${icon('table_view')}Google Sheet sync</div>
      <div class="sync-state tone-${v.tone}">${ic(v)}<div><b>${esc(v.label)}</b><span>${esc(v.sub)}</span></div></div>
      ${st.state === 'error' && st.error ? `<p class="sync-err">${icon('error')}${esc(st.error)}</p>` : ''}
      <div class="group" style="margin:14px 0">
        <div class="item"><span class="lead">${icon('table_view')}</span><div class="txt"><div class="ttl">${esc(c.name || 'Your Google Sheet')}</div><div class="sub">Connected ${esc(ago(c.connectedAt))}</div></div>
          ${c.sheetUrl ? `<a class="icon-btn sm" href="${esc(c.sheetUrl)}" target="_blank" rel="noopener" aria-label="Open the sheet">${icon('open_in_new')}</a>` : ''}</div>
        <div class="item"><span class="lead">${icon('history')}</span><div class="txt"><div class="ttl">Last synced</div><div class="sub">${esc(st.lastSync ? ago(st.lastSync) : 'not yet')}</div></div></div>
        <div class="item"><span class="lead">${icon('cloud_upload')}</span><div class="txt"><div class="ttl">Waiting to send</div><div class="sub">${st.pending ? plural(st.pending, 'change') : 'Nothing, all saved'}</div></div></div>
      </div>
      <button class="btn primary block" data-x="sync" ${busy ? 'disabled' : ''}>${icon('sync')}${busy === 'sync' ? 'Syncing…' : 'Sync now'}</button>
      <div class="row" style="margin-top:10px">
        <button class="btn block" data-x="code">${icon('devices')}Connect another device</button>
        ${c.sheetUrl ? `<a class="btn block" href="${esc(c.sheetUrl)}" target="_blank" rel="noopener">${icon('open_in_new')}Open sheet</a>` : ''}
      </div>
      <div class="sync-codebox" hidden>
        <p class="hint">Paste this code on your other device in Settings › Google Sheet sync. It contains your secret key, so share it only with yourself.</p>
        <textarea class="input" readonly rows="3">${esc(api.connectionCode())}</textarea>
        <button class="btn block" data-x="copy">${icon('content_copy')}Copy code</button>
      </div>
      <button class="btn ghost block danger-txt" style="margin-top:10px" data-x="disconnect" ${busy ? 'disabled' : ''}>${icon('link_off')}Disconnect</button>`;
  };
  let off = null;
  openSheet({
    html: draw(),
    className: 'sync-sheet',
    onClose: () => off && off(),
    onMount: (ui) => {
      const b = ui.body;
      const redraw = () => { const open = !b.querySelector('.sync-codebox')?.hidden; b.innerHTML = draw(); if (open) b.querySelector('.sync-codebox').hidden = false; };
      off = api.onSyncStatus(() => { if (api.mode() === 'sheets') redraw(); });
      b.addEventListener('click', async (e) => {
        const x = e.target.closest('[data-x]');
        if (!x) return;
        const a = x.dataset.x;
        if (a === 'sync') {
          busy = 'sync'; redraw();
          try { await actions.syncNow(); toast('Up to date', { icon: 'cloud_done' }); } catch (err) { toast(err.message, { icon: 'sync_problem', timeout: 4200 }); }
          busy = ''; redraw();
        }
        if (a === 'code') { const box = b.querySelector('.sync-codebox'); box.hidden = !box.hidden; if (!box.hidden) box.querySelector('textarea').select(); }
        if (a === 'copy') {
          try { await navigator.clipboard.writeText(api.connectionCode()); toast('Code copied', { icon: 'content_copy' }); } catch { b.querySelector('.sync-codebox textarea').select(); toast('Press Ctrl+C to copy', { icon: 'content_copy' }); }
        }
        if (a === 'disconnect') {
          const v = await openDialog({
            title: 'Disconnect the Google Sheet?',
            message: 'The sheet keeps all your data. This browser stops syncing with it.',
            actions: [
              { label: 'Disconnect, keep a copy here', value: 'keep', kind: 'primary' },
              { label: 'Disconnect and clear this browser', value: 'clear', kind: 'danger' },
              { label: 'Cancel', value: null, kind: 'ghost' },
            ],
          });
          if (!v) return;
          off && off();
          await actions.disconnectSheet({ keepCopy: v === 'keep' });
          if (v === 'clear') await actions.resetData('empty');
          ui.close();
          toast('Disconnected. Data now stays in this browser.', { icon: 'link_off' });
        }
      });
    },
  });
}
