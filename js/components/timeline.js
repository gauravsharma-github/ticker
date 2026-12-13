// Journal timeline: notes, photos, voice notes and streak milestones grouped by month.
import { FEATURES } from '../config.js';
import { state, habitById, weekStart, actions } from '../core/store.js';
import { streakInfo, plural } from '../core/stats.js';
import { todayKey, monthKey, monthLabel, fmtShort } from '../core/dates.js';
import { icon, esc, habitVars, rng } from '../core/dom.js';
import { optionSheet, confirmDialog, toast, lightbox } from './overlays.js';

export function timelineItems({ habitId = null } = {}) {
  const today = todayKey();
  const ws = weekStart();
  const items = state.entries
    .filter((e) => !habitId || e.habitId === habitId)
    .map((e) => ({ kind: 'entry', date: e.date, sort: `${e.date}T${e.createdAt || ''}`, entry: e, habit: habitById(e.habitId) }))
    .filter((i) => i.habit);
  if (!state.settings.hideStreaksInTimeline) {
    const habits = habitId ? [habitById(habitId)].filter(Boolean) : state.habits.filter((h) => !h.archived);
    for (const h of habits) {
      const info = streakInfo(h, state.logs, today, ws);
      const last = info.runs[info.runs.length - 1];
      for (const run of info.runs) {
        const ongoing = run === last && info.current === run.len && info.current > 0;
        // The habit's own timeline shows short streaks; the shared journal only notable ones.
        const min = habitId ? (info.unit === 'week' ? 2 : ongoing ? 2 : 5) : (info.unit === 'week' ? (ongoing ? 2 : 4) : 7);
        if (run.len < min) continue;
        const date = ongoing ? today : run.end;
        items.push({ kind: 'streak', date, sort: `${date}T`, habit: h, len: run.len, unit: info.unit, ongoing });
      }
    }
  }
  return items.sort((a, b) => (a.sort < b.sort ? 1 : -1));
}

function waveBars(id, n = 34) {
  const r = rng(id);
  return Array.from({ length: n }, () => `<i style="height:${Math.round(18 + r() * 82)}%"></i>`).join('');
}

export const fmtDur = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

export function voiceHTML(id, audio) {
  return `<div class="voice" data-voice="${esc(id)}">
    <button class="play" data-act="voice-play" data-entry="${esc(id)}" aria-label="Play voice note">${icon('play_arrow')}</button>
    <div class="wave">${waveBars(id)}</div><span class="dur">${fmtDur(audio.duration || 0)}</span></div>`;
}

function entryBody(e) {
  const n = FEATURES.media && e.photos ? e.photos.length : 0;
  const photos = n ? `<div class="tl-photos n${Math.min(n, 3)}">${e.photos.map((src, i) => `<img src="${src}" alt="Journal photo ${i + 1}" loading="lazy" data-act="photo" data-entry="${esc(e.id)}" data-i="${i}">`).join('')}</div>` : '';
  return `${photos}${e.title ? `<div class="tl-title">${esc(e.title)}</div>` : ''}${e.text ? `<div class="tl-text">${esc(e.text)}</div>` : ''}${FEATURES.media && e.audio ? voiceHTML(e.id, e.audio) : ''}`;
}

function streakLine(it) {
  if (it.habit.type === 'quit') return it.ongoing ? `${plural(it.len, it.unit)} clean and counting` : `${plural(it.len, it.unit)} clean`;
  return it.ongoing ? `${plural(it.len, it.unit)} streak ongoing` : `${plural(it.len, it.unit)} streak`;
}

export function timelineHTML(items) {
  let month = '';
  let out = '';
  for (const it of items) {
    const mk = monthKey(it.date);
    if (mk !== month) { month = mk; out += `<div class="tl-month">${esc(monthLabel(it.date))}</div>`; }
    const h = it.habit;
    const dot = `<div class="tl-dot">${icon(h.icon)}</div>`;
    if (it.kind === 'streak') {
      out += `<div class="tl-item" style="${habitVars(h.color)}">${dot}<div class="tl-streak">${icon('bolt')}<span class="grow">${esc(streakLine(it))}</span><span class="dt">${esc(fmtShort(it.date))}</span></div></div>`;
    } else {
      out += `<div class="tl-item" style="${habitVars(h.color)}">${dot}<div class="tl-card">
        <div class="tl-head"><span class="nm">${esc(h.name)}</span><span class="dt">${esc(fmtShort(it.date))}</span>
          <button class="tl-more" data-act="entry-menu" data-entry="${esc(it.entry.id)}" aria-label="Note options">${icon('more_horiz')}</button></div>
        <div class="tl-body">${entryBody(it.entry)}</div></div></div>`;
    }
  }
  return `<div class="tl">${out}</div>`;
}

// ---------- voice playback ----------
let player = null;
let playingId = null;
let raf = 0;

function paint() {
  const el = document.querySelector(`[data-voice="${CSS.escape(playingId || '')}"]`);
  if (el && player) {
    const bars = el.querySelectorAll('.wave i');
    const p = player.duration ? player.currentTime / player.duration : 0;
    bars.forEach((b, i) => b.classList.toggle('on', i / bars.length < p));
    el.querySelector('.play .ic').textContent = player.paused ? 'play_arrow' : 'pause';
    el.querySelector('.dur').textContent = fmtDur(player.paused && p === 0 ? player.duration || 0 : player.currentTime);
  }
  if (player && !player.paused) raf = requestAnimationFrame(paint);
}

export function toggleVoice(id, audio) {
  if (playingId === id && player) {
    if (player.paused) player.play().catch(() => toast('Playback blocked by the browser'));
    else player.pause();
    paint();
    return;
  }
  if (player) { player.pause(); const prev = playingId; playingId = null; resetVoice(prev); }
  player = new Audio(audio.src);
  playingId = id;
  player.addEventListener('ended', () => { paint(); resetVoice(id); });
  player.play().then(paint).catch(() => toast('Playback blocked by the browser'));
}

function resetVoice(id) {
  cancelAnimationFrame(raf);
  const el = document.querySelector(`[data-voice="${CSS.escape(id || '')}"]`);
  if (!el) return;
  el.querySelectorAll('.wave i').forEach((b) => b.classList.remove('on'));
  el.querySelector('.play .ic').textContent = 'play_arrow';
}

export const timelineActions = {
  'voice-play'(el) {
    const e = state.entries.find((x) => x.id === el.dataset.entry);
    if (e && e.audio) toggleVoice(e.id, e.audio);
  },
  photo(el) {
    const e = state.entries.find((x) => x.id === el.dataset.entry);
    if (e) lightbox(e.photos[Number(el.dataset.i)]);
  },
  async 'entry-menu'(el) {
    const e = state.entries.find((x) => x.id === el.dataset.entry);
    if (!e) return;
    const c = await optionSheet({ title: e.title || 'Journal note', options: [
      { value: 'edit', label: 'Edit note', icon: 'edit' },
      { value: 'delete', label: 'Delete note', icon: 'delete', danger: true },
    ] });
    if (c === 'edit') { const { openEntryEditor } = await import('./entry-editor.js'); openEntryEditor({ entry: e }); }
    if (c === 'delete' && await confirmDialog('Delete this note?', FEATURES.media ? 'Its text, photos and voice note will be removed.' : 'This note will be removed.')) {
      await actions.deleteEntry(e.id);
      toast('Note deleted', { icon: 'delete', action: 'Undo', onAction: () => actions.saveEntry(e) });
    }
  },
};
