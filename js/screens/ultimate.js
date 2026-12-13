// TickOff Ultimate (paywall). Purchases are mocked in api.purchase().
import { FEATURES as MEDIA } from '../config.js';
import { state, actions } from '../core/store.js';
import { icon, esc } from '../core/dom.js';
import { APP, PLANS } from '../config.js';
import { toast } from '../components/overlays.js';
import { confettiRain } from '../components/feedback.js';
import { back } from '../core/router.js';

const PERKS = [
  ['palette', 'Custom app theme color', 'Make the app yours'],
  ['query_stats', 'Habit Score & advanced stats', 'Year grids, weekday trends, streak history'],
  ...(MEDIA.media ? [['photo_library', 'Unlimited photos & voice notes', 'Log your journey in full']] : [['edit_note', 'Unlimited journal notes', 'Log your journey in full']]),
  ['widgets', 'All home screen widgets', 'Streak, month and habit list styles'],
  ['auto_awesome_motion', `${APP.name} Wrapped`, 'Your year in habits'],
];

let plan = 'yearly';
let busy = false;

export default {
  id: 'ultimate',
  layout: 'narrow',
  render() {
    const s = state.settings;
    if (s.premium) {
      const p = PLANS.find((x) => x.id === s.plan);
      return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Close">${icon('close')}</button><h1></h1></div>
        <div class="scroll"><div class="pw"><div class="pw-done">
          <div class="app-logo">${icon('workspace_premium')}</div>
          <h1 style="font-size:28px;font-weight:700">You're on Ultimate</h1>
          <p class="muted" style="margin-top:8px">${p ? `${esc(p.title)} plan` : 'All features unlocked'}. Thanks for supporting ${esc(APP.name)}.</p>
        </div>
        <div class="pw-feats" style="margin-top:24px">${PERKS.map(([ic, t, sub]) => `<div class="pw-feat">${icon(ic)}<div class="grow">${esc(t)}<small>${esc(sub)}</small></div>${icon('check_circle')}</div>`).join('')}</div></div></div>`;
    }
    return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Close">${icon('close')}</button><h1></h1>
        <button class="link-btn" data-act="restore" style="padding:0 10px">Restore</button></div>
      <div class="scroll"><div class="pw">
        <div class="pw-hero"><div class="app-logo">${icon('check')}</div>
          <h1>${esc(APP.name)} Ultimate</h1><p>Everything you need to build habits that last.</p></div>
        <div class="pw-feats">${PERKS.map(([ic, t, sub]) => `<div class="pw-feat">${icon(ic)}<div class="grow">${esc(t)}<small>${esc(sub)}</small></div></div>`).join('')}</div>
        <div class="plans" role="radiogroup">${PLANS.map((p) => `<button class="plan ${plan === p.id ? 'on' : ''}" data-act="plan" data-id="${p.id}" role="radio" aria-checked="${plan === p.id}">
          ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}<span class="radio"></span>
          <span class="grow"><b>${esc(p.title)}</b><span>${esc(p.sub)}</span></span><span class="price">${esc(p.price)}</span></button>`).join('')}</div>
        <button class="btn primary block" data-act="buy" ${busy ? 'disabled' : ''}>${busy ? 'Processing…' : 'Continue'}</button>
        <p class="pw-fine">Subscriptions renew automatically until cancelled. Lifetime is a one-time purchase.</p>
      </div></div>`;
  },
  actions: {
    plan(el, e, ctx) { plan = el.dataset.id; ctx.rerender(); },
    async buy(el, e, ctx) {
      busy = true; ctx.rerender();
      try {
        await actions.purchase(plan);
        if (state.settings.confetti) confettiRain();
        toast(`Welcome to ${APP.name} Ultimate`, { icon: 'workspace_premium' });
      } finally { busy = false; ctx.rerender(); }
    },
    async restore() {
      const r = await actions.restorePurchases();
      toast(r.premium ? 'Purchase restored' : 'No previous purchase found', { icon: r.premium ? 'check_circle' : 'info' });
    },
    back() { back(); },
  },
};
