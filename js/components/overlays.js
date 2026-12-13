// Bottom sheets, dialogs, popovers, toasts and the photo lightbox.
import { esc, icon } from '../core/dom.js';

const host = () => document.getElementById('overlays');
const stack = [];

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && stack.length) stack[stack.length - 1].dismiss();
});

/**
 * Open a bottom sheet.
 * @param {{html:string, className?:string, onMount?:Function, onClose?:Function, dismissible?:boolean}} o
 * @returns {{el:HTMLElement, body:HTMLElement, close:Function, set:Function}}
 */
export function openSheet({ html, className = '', onMount, onClose, dismissible = true, style = '' }) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="scrim"></div><section class="sheet ${className}" role="dialog" aria-modal="true" style="${style}"><div class="grab"></div><div class="sheet-body"></div></section>`;
  host().appendChild(wrap);
  const el = wrap.querySelector('.sheet');
  const body = wrap.querySelector('.sheet-body');
  let closed = false;
  const api = {
    el, body,
    close() {
      if (closed) return;
      closed = true;
      stack.splice(stack.indexOf(entry), 1);
      wrap.classList.remove('open');
      setTimeout(() => wrap.remove(), 260);
      onClose && onClose();
    },
    set(newHtml) { body.innerHTML = newHtml; onMount && onMount(api); },
  };
  const entry = { dismiss: () => dismissible && api.close() };
  stack.push(entry);
  wrap.querySelector('.scrim').addEventListener('click', entry.dismiss);
  body.innerHTML = html;
  onMount && onMount(api);
  requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('open')));
  return api;
}

/** Centered dialog. Resolves with the chosen action value (or null when dismissed). */
export function openDialog({ title, message = '', actions = [{ label: 'OK', value: true, kind: 'primary' }] }) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'dialog-wrap';
    wrap.innerHTML = `<div class="scrim"></div><div class="dialog" role="alertdialog" aria-modal="true">
      <h3>${esc(title)}</h3>${message ? `<p>${message}</p>` : ''}
      <div class="actions">${actions.map((a, i) => `<button class="btn block ${a.kind || ''}" data-i="${i}">${esc(a.label)}</button>`).join('')}</div></div>`;
    host().appendChild(wrap);
    const entry = { dismiss: () => done(null) };
    stack.push(entry);
    function done(v) {
      stack.splice(stack.indexOf(entry), 1);
      wrap.classList.remove('open');
      setTimeout(() => wrap.remove(), 200);
      resolve(v);
    }
    wrap.querySelector('.scrim').addEventListener('click', () => done(null));
    wrap.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => done(actions[Number(b.dataset.i)].value)));
    requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('open')));
  });
}

export const confirmDialog = (title, message, label = 'Delete', kind = 'danger') =>
  openDialog({ title, message, actions: [{ label, value: true, kind }, { label: 'Cancel', value: false, kind: 'ghost' }] });

/** Single-choice list in a sheet. Resolves with the chosen value or null. */
export function optionSheet({ title, options, value }) {
  return new Promise((resolve) => {
    let chosen = null;
    const s = openSheet({
      html: `<div class="sheet-title">${esc(title)}</div>${options.map((o, i) => `
        <button class="opt ${o.danger ? 'danger' : ''}" data-i="${i}">
          ${o.icon ? icon(o.icon) : ''}${o.color ? `<span class="color-dot" style="--c:${o.color}"></span>` : ''}
          <span class="grow">${esc(o.label)}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</span>
          ${o.value === value ? icon('check', 'tick') : ''}
        </button>`).join('')}`,
      onMount: (api) => api.body.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => {
        chosen = options[Number(b.dataset.i)].value;
        api.close();
      })),
      onClose: () => resolve(chosen),
    });
    return s;
  });
}

/** Text / number input in a sheet. Resolves with the string or null. */
export function promptSheet({ title, value = '', type = 'text', placeholder = '', unit = '', confirm = 'Save', hint = '', inputmode }) {
  return new Promise((resolve) => {
    let result = null;
    openSheet({
      html: `<div class="sheet-title">${esc(title)}</div>
        <form class="prompt-form">
          <div class="row"><input class="input big grow" name="v" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${inputmode ? `inputmode="${inputmode}"` : ''} ${type === 'number' ? 'step="any" min="0"' : ''} autocomplete="off">
          ${unit ? `<span class="muted" style="font-size:16px">${esc(unit)}</span>` : ''}</div>
          ${hint ? `<p class="hint">${esc(hint)}</p>` : ''}
          <button class="btn primary block" style="margin-top:18px">${esc(confirm)}</button>
        </form>`,
      onMount: (api) => {
        const f = api.body.querySelector('form');
        const inp = f.querySelector('input');
        setTimeout(() => { inp.focus(); inp.select && inp.select(); }, 280);
        f.addEventListener('submit', (e) => { e.preventDefault(); result = inp.value; api.close(); });
      },
      onClose: () => resolve(result),
    });
  });
}

/** Small menu anchored to an element. items: [{label, icon, value, on}] */
export function popover(anchor, items) {
  return new Promise((resolve) => {
    const r = anchor.getBoundingClientRect();
    const wrap = document.createElement('div');
    wrap.className = 'popover-wrap';
    const right = Math.max(8, window.innerWidth - r.right);
    wrap.innerHTML = `<div class="popover" style="top:${r.bottom + 6}px;right:${right}px">${items.map((it, i) => `
      <button data-i="${i}" class="${it.on ? 'on' : ''}">${icon(it.icon)}<span class="grow">${esc(it.label)}</span>${it.on ? icon('check') : ''}</button>`).join('')}</div>`;
    host().appendChild(wrap);
    const entry = { dismiss: () => done(null) };
    stack.push(entry);
    function done(v) { stack.splice(stack.indexOf(entry), 1); wrap.remove(); resolve(v); }
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      done(b ? items[Number(b.dataset.i)].value : null);
    });
  });
}

let toastHost = null;
export function toast(message, { icon: ic = '', action, onAction, timeout = 2800 } = {}) {
  if (!toastHost) {
    toastHost = document.createElement('div');
    toastHost.className = 'toast-host';
    document.body.appendChild(toastHost);
  }
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.innerHTML = `${ic ? icon(ic) : ''}<span class="grow">${esc(message)}</span>${action ? `<button>${esc(action)}</button>` : ''}`;
  toastHost.appendChild(t);
  const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 220); };
  if (action) t.querySelector('button').addEventListener('click', () => { onAction && onAction(); kill(); });
  setTimeout(kill, timeout);
  while (toastHost.children.length > 3) toastHost.firstChild.remove();
}

export function lightbox(src) {
  const wrap = document.createElement('div');
  wrap.className = 'lightbox';
  wrap.innerHTML = `<img src="${src}" alt=""><button class="icon-btn" aria-label="Close">${icon('close')}</button>`;
  host().appendChild(wrap);
  const entry = { dismiss: () => close() };
  stack.push(entry);
  function close() { stack.splice(stack.indexOf(entry), 1); wrap.remove(); }
  wrap.addEventListener('click', close);
}
