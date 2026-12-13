// Achievements gallery and the unlock celebration.
import { state } from '../core/store.js';
import { ACHIEVEMENTS } from '../core/achievements.js';
import { fmtMedium } from '../core/dates.js';
import { icon, esc } from '../core/dom.js';
import { ring } from '../components/charts.js';
import { openSheet } from '../components/overlays.js';
import { chime, confettiRain } from '../components/feedback.js';

const medal = (a) => `<div class="medal">${icon(a.icon)}${a.num ? `<span class="num">${a.num.toLocaleString()}</span>` : ''}</div>`;

/** Shown when the store reports newly unlocked achievements. */
export function celebrateAchievements(ids) {
  const list = ids.map((id) => ACHIEVEMENTS.find((a) => a.id === id)).filter(Boolean);
  if (!list.length) return;
  if (state.settings.achievementSound) chime();
  if (state.settings.confetti) confettiRain(['#FFDB0D', '#FFF3A6', '#FFFFFF', '#C9A800']);
  const a = list[0];
  openSheet({
    html: `<div class="celebrate">${medal(a)}
      <p class="muted" style="font-weight:600;margin-bottom:6px">Achievement unlocked</p>
      <h2 style="font-size:26px;font-weight:700">${esc(a.title)}</h2>
      <p class="muted" style="margin-top:6px">${esc(a.desc)}</p>
      ${list.length > 1 ? `<p class="small dim" style="margin-top:10px">+${list.length - 1} more unlocked</p>` : ''}
      <div class="row" style="margin-top:24px"><button class="btn block" data-go>See all</button><button class="btn primary block" data-ok>Nice!</button></div></div>`,
    onMount: (api) => {
      api.body.querySelector('[data-ok]').addEventListener('click', () => api.close());
      api.body.querySelector('[data-go]').addEventListener('click', () => { api.close(); location.hash = 'achievements'; });
    },
  });
}

export default {
  id: 'achievements',
  render() {
    const got = state.achievements;
    const n = ACHIEVEMENTS.filter((a) => got[a.id]).length;
    const tiles = ACHIEVEMENTS.map((a) => {
      const on = !!got[a.id];
      return `<div class="ach ${on ? '' : 'locked'}">${on ? medal(a) : `<div class="medal">${icon('lock')}</div>`}
        <b>${esc(a.title)}</b><span>${esc(a.desc)}</span>${on ? `<span class="when">${esc(fmtMedium(got[a.id]))}</span>` : ''}</div>`;
    }).join('');
    return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Back">${icon('arrow_back')}</button><h1>Achievements</h1></div>
      <div class="scroll" data-keep="ach">
        <div class="ach-hero"><div class="rbtn">${ring(n / ACHIEVEMENTS.length, { size: 76, stroke: 6 })}<span>${n}</span></div>
          <div><b>${n} of ${ACHIEVEMENTS.length} unlocked</b><span>Keep your streaks going to earn the rest.</span></div></div>
        <div class="ach-grid">${tiles}</div><div class="bottom-space"></div>
      </div>`;
  },
};
