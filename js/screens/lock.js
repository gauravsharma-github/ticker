// App lock: 4-digit PIN screen and PIN setup sheet.
import { icon } from '../core/dom.js';
import { openSheet, toast } from '../components/overlays.js';
import { APP } from '../config.js';

// Lightweight hash so the PIN isn't stored as plain text in the mock DB.
// The backend / native app should use the platform keystore instead.
export const hashPin = (pin) => [...`${APP.name}:${pin}`].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261).toString(36);

function keypad() {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del'];
  return `<div class="keypad">${keys.map((k) => {
    if (k === 'bio') return `<button data-k="bio" aria-label="Use biometrics">${icon('fingerprint')}</button>`;
    if (k === 'del') return `<button data-k="del" aria-label="Delete">${icon('backspace')}</button>`;
    return `<button data-k="${k}">${k}</button>`;
  }).join('')}</div>`;
}
const dots = (n) => `<div class="pin-dots">${[0, 1, 2, 3].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;

/** Full-screen lock. Resolves when the right PIN is entered. */
export function showLock(pinHash) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'lock';
    let pin = '';
    const draw = (msg = 'Enter your PIN') => {
      el.innerHTML = `<div class="app-logo" style="width:64px;height:64px;border-radius:18px;margin:0">${icon('check')}</div><h2>${msg}</h2><div class="dots">${dots(pin.length)}</div>${keypad()}`;
    };
    draw();
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]');
      if (!b) return;
      const k = b.dataset.k;
      if (k === 'bio') { toast('Biometric unlock is available in the mobile app', { icon: 'fingerprint' }); return; }
      if (k === 'del') pin = pin.slice(0, -1); else if (pin.length < 4) pin += k;
      el.querySelector('.dots').innerHTML = dots(pin.length);
      if (pin.length === 4) {
        if (hashPin(pin) === pinHash) { el.remove(); resolve(); return; }
        pin = '';
        const d = el.querySelector('.dots');
        d.classList.add('shake');
        setTimeout(() => draw('Wrong PIN, try again'), 420);
      }
    });
  });
}

/** Two-step PIN setup in a sheet. Resolves with the PIN hash or null. */
export function setupPin() {
  return new Promise((resolve) => {
    let first = null;
    let pin = '';
    let result = null;
    const body = (title) => `<div class="center" style="display:grid;justify-items:center;gap:22px;padding:6px 0 10px">
      <div class="sheet-title" style="margin:0">${title}</div><div class="dots">${dots(pin.length)}</div>${keypad().replace('data-k="bio"', 'data-k="none" class="blank" disabled').replace(icon('fingerprint'), '')}</div>`;
    openSheet({
      html: body('Choose a 4-digit PIN'),
      onMount: (api) => {
        api.body.onclick = (e) => {
          const b = e.target.closest('[data-k]');
          if (!b || b.dataset.k === 'none') return;
          if (b.dataset.k === 'del') pin = pin.slice(0, -1); else if (pin.length < 4) pin += b.dataset.k;
          api.body.querySelector('.dots').innerHTML = dots(pin.length);
          if (pin.length < 4) return;
          if (!first) { first = pin; pin = ''; setTimeout(() => { api.body.innerHTML = body('Confirm your PIN'); }, 150); return; }
          if (pin === first) { result = hashPin(pin); api.close(); return; }
          first = null; pin = '';
          setTimeout(() => { api.body.innerHTML = body("PINs didn't match. Choose a PIN"); }, 150);
        };
      },
      onClose: () => resolve(result),
    });
  });
}
