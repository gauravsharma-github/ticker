// Tiny DOM helpers used across screens.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

export const icon = (name, cls = '') => `<span class="ic ${cls}" aria-hidden="true">${name}</span>`;

export const uid = (prefix = '') => prefix + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function fmtNum(n) {
  if (n == null || Number.isNaN(n)) return '0';
  const r = Math.round(n * 100) / 100;
  return r.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

/** Inline style string for habit color variables. */
export const habitVars = (color) => `--c:${color};--on-c:${onColor(color)}`;

export function onColor(hex) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return L > 0.36 ? '#000000' : '#FFFFFF';
}

/** Long-press detection that also works with mouse. Calls cb(el, event). */
export function bindLongPress(root, selector, cb, ms = 480) {
  let timer = null;
  let start = null;
  let target = null;
  const cancel = () => { clearTimeout(timer); timer = null; target = null; };
  root.addEventListener('pointerdown', (e) => {
    const el = e.target.closest(selector);
    if (!el || !root.contains(el)) return;
    target = el;
    start = { x: e.clientX, y: e.clientY };
    timer = setTimeout(() => {
      if (!target) return;
      target.dataset.longFired = '1';
      cb(target, e);
      cancel();
    }, ms);
  });
  root.addEventListener('pointermove', (e) => {
    if (timer && start && (Math.abs(e.clientX - start.x) > 8 || Math.abs(e.clientY - start.y) > 8)) cancel();
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => root.addEventListener(t, cancel));
  root.addEventListener('contextmenu', (e) => { if (e.target.closest(selector)) e.preventDefault(); });
}

/** Read an image File, downscale it and return a JPEG data URL (keeps local storage small). */
export function compressImage(file, max = 1080, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

/** Deterministic pseudo-random numbers (for seeded waveforms and sample data). */
export function rng(seed) {
  let a = typeof seed === 'string' ? [...seed].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261) : seed;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
