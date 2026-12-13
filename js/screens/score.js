// Habit Score: overall speedometer plus per-category or per-habit gauges.
import { state, activeHabits, today } from '../core/store.js';
import { overallScore, habitScore } from '../core/stats.js';
import { icon, esc, habitVars } from '../core/dom.js';
import { bigGauge, smallGauge, bandColor } from '../components/charts.js';
import { openSheet, popover } from '../components/overlays.js';

let mode = 'categories';

export default {
  id: 'score',
  layout: 'wide',
  render() {
    const habits = activeHabits();
    const t = today();
    const score = overallScore(habits, state.logs, t);
    const cats = state.categories.map((c) => ({ ...c, habits: habits.filter((h) => h.categoryId === c.id) })).filter((c) => c.habits.length);
    const loose = habits.filter((h) => !h.categoryId || !state.categories.some((c) => c.id === h.categoryId));
    if (loose.length && cats.length) cats.push({ id: 'none', name: 'Uncategorized', color: '#90A4AE', habits: loose });
    if (!cats.length) mode = 'habits';
    const cards = mode === 'categories'
      ? cats.map((c) => {
        const p = overallScore(c.habits, state.logs, t);
        return `<div class="sg-card" style="${habitVars(c.color)}">${smallGauge(p / 100, c.color)}<div class="nm">${esc(c.name)}</div><span class="pct">${p.toFixed(1)}%</span></div>`;
      }).join('')
      : habits.map((h) => {
        const p = habitScore(h, state.logs, t) * 100;
        return `<button class="sg-card" style="${habitVars(h.color)}" data-act="open-habit" data-id="${h.id}">${smallGauge(p / 100, h.color)}<div class="nm">${esc(h.name)}</div><span class="pct">${p.toFixed(1)}%</span></button>`;
      }).join('');
    return `<div class="topbar">
        <button class="icon-btn" data-act="back" aria-label="Back">${icon('arrow_back')}</button>
        <h1>Habit Score <button class="icon-btn sm" data-act="info" aria-label="How the score works" style="color:var(--text-3)">${icon('info')}</button></h1>
        <button class="icon-btn circle" data-act="go" data-to="share" aria-label="Share">${icon('share')}</button>
      </div>
      <div class="scroll" data-keep="score"><div class="score-layout">
        <div class="score-card" style="--gc:${bandColor(score)}">
          <h3>Overall Score</h3>
          ${bigGauge(score)}
          <span class="score-chip">${score.toFixed(2)} out of 100</span>
        </div>
        <div class="score-right">${habits.length ? `<div class="score-toggle"><button class="link-btn" data-act="mode">${mode === 'categories' ? `Categories (${cats.length})` : `Habits (${habits.length})`}${icon('arrow_drop_down')}</button></div>
        <div class="score-grid">${cards}</div>` : '<div class="empty"><p>Add habits to start building your score.</p></div>'}</div></div>
        <div class="bottom-space"></div>
      </div>`;
  },
  actions: {
    async mode(el, e, ctx) {
      const v = await popover(el, [
        { label: 'By category', icon: 'category', value: 'categories', on: mode === 'categories' },
        { label: 'By habit', icon: 'checklist', value: 'habits', on: mode === 'habits' },
      ]);
      if (v) { mode = v; ctx.rerender(); }
    },
    info() {
      openSheet({ html: `<div class="sheet-title">${icon('speed')}How Habit Score works</div>
        <p style="line-height:1.6">Each habit has a score from 0 to 100 that rises a little every time you complete it and falls when you miss a scheduled day. Recent days count more than old ones, so a comeback shows up quickly.</p>
        <p style="line-height:1.6;margin-top:12px">Habits on a weekly target are scored against their target, not every day. The overall score is the average of your habits, with older habits weighing more than new ones.</p>
        <div class="row" style="margin-top:18px;gap:16px;flex-wrap:wrap">
          <span class="row" style="gap:6px"><i class="color-dot" style="--c:#E5534B"></i>0–33 Building</span>
          <span class="row" style="gap:6px"><i class="color-dot" style="--c:#E2B24C"></i>33–66 Forming</span>
          <span class="row" style="gap:6px"><i class="color-dot" style="--c:#3FA266"></i>66–100 Strong</span>
        </div>` });
    },
  },
};
