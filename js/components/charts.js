// SVG / HTML drawing helpers: progress rings, score gauges and streak heatmaps.
import { addDays, weekStartOf, weekdayOrder } from '../core/dates.js';
import { getVal, progressOf, isScheduled } from '../core/stats.js';

/** Circular progress ring (sits inside a positioned parent). */
export function ring(p, { size = 46, stroke = 3.6, color = null } = {}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, p || 0));
  const style = color ? ` style="stroke:${color}"` : '';
  return `<svg class="ring-svg" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle class="trk" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}"/>
    ${v > 0.001 ? `<circle class="bar" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - v)).toFixed(2)}"${style}/>` : ''}
  </svg>`;
}

const pt = (cx, cy, r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)];
function arc(cx, cy, r, a0, a1) {
  const [x0, y0] = pt(cx, cy, r, a0);
  const [x1, y1] = pt(cx, cy, r, a1);
  const large = Math.abs(a0 - a1) > 180 ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
function needle(cx, cy, len, deg, base = 8) {
  const [tx, ty] = pt(cx, cy, len, deg);
  const [ax, ay] = pt(cx, cy, base, deg + 90);
  const [bx, by] = pt(cx, cy, base, deg - 90);
  return `<path d="M${ax.toFixed(2)} ${ay.toFixed(2)} L${tx.toFixed(2)} ${ty.toFixed(2)} L${bx.toFixed(2)} ${by.toFixed(2)} Z" fill="var(--text-3)"/>
    <circle cx="${cx}" cy="${cy}" r="${base + 1}" fill="var(--text-3)"/>`;
}

export const SCORE_BANDS = [
  { max: 33.34, color: '#E5534B', a0: 196, a1: 140 },
  { max: 66.67, color: '#E2B24C', a0: 128, a1: 52 },
  { max: 101, color: '#3FA266', a0: 40, a1: -16 },
];
export const bandColor = (score) => SCORE_BANDS.find((b) => score < b.max).color;

/** Overall score speedometer: three bands, active one in full color. */
export function bigGauge(score) {
  const cx = 170; const cy = 158; const r = 118; const sw = 30;
  const active = SCORE_BANDS.find((b) => score < b.max);
  const segs = SCORE_BANDS.map((b) => `<path d="${arc(cx, cy, r, b.a0, b.a1)}" fill="none" stroke-width="${sw}" stroke-linecap="round"
    stroke="${b === active ? b.color : `color-mix(in srgb, ${b.color} 42%, var(--surface))`}"/>`).join('');
  const deg = 196 - (Math.max(0, Math.min(100, score)) / 100) * 212;
  return `<svg class="gauge-big" viewBox="0 0 340 214" role="img" aria-label="Score ${score.toFixed(1)} out of 100">${segs}${needle(cx, cy, r * 0.8, deg, 9)}</svg>`;
}

/** Small category gauge: 120° arc, filled share in the category color. */
export function smallGauge(p, color) {
  const cx = 66; const cy = 68; const r = 50; const sw = 14;
  const a0 = 150; const a1 = 30;
  const v = Math.max(0, Math.min(1, p));
  const end = a0 - (a0 - a1) * v;
  return `<svg viewBox="0 0 132 80" aria-hidden="true">
    <path d="${arc(cx, cy, r, a0, a1)}" fill="none" stroke="color-mix(in srgb, ${color} 18%, var(--surface))" stroke-width="${sw}" stroke-linecap="butt"/>
    ${v > 0.005 ? `<path d="${arc(cx, cy, r, a0, end)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="butt"/>` : ''}
    ${needle(cx, cy, r + 2, end, 5)}
  </svg>`;
}

/**
 * GitHub-style streak grid for one habit: 7 rows (weekdays) x `cols` weeks ending this week.
 */
export function heatmap(h, logs, today, ws, cols) {
  const lastWeek = weekStartOf(today, ws);
  const first = addDays(lastWeek, -7 * (cols - 1));
  let out = '';
  for (let c = 0; c < cols; c++) {
    const wk = addDays(first, c * 7);
    for (let r = 0; r < 7; r++) {
      const k = addDays(wk, r);
      if (k > today) { out += '<i class="x"></i>'; continue; }
      if (k < h.startDate) { out += '<i class="pre"></i>'; continue; }
      const p = progressOf(h, getVal(logs, h.id, k));
      if (p >= 1) out += '<i class="on"></i>';
      else if (p > 0 && h.type !== 'quit') out += `<i style="background:color-mix(in srgb, var(--c) ${Math.round(18 + p * 60)}%, var(--surface))"></i>`;
      else out += `<i${isScheduled(h, k) ? '' : ' class="pre"'}></i>`;
    }
  }
  return out;
}

export const weekRowsLabel = (ws) => weekdayOrder(ws);
