// Achievement definitions and evaluation.
import { FEATURES } from '../config.js';
import { streakInfo, isDone, getVal, dayProgress } from './stats.js';
import { eachDay } from './dates.js';

const ALL = [
  { id: 'first-habit', icon: 'flag', title: 'First step', desc: 'Create your first habit', test: (s) => s.habits >= 1 },
  { id: 'first-check', icon: 'check_circle', title: 'Ticked off', desc: 'Complete a habit once', test: (s) => s.checks >= 1 },
  { id: 'streak-3', icon: 'bolt', num: 3, title: 'Warming up', desc: 'Reach a 3-day streak', test: (s) => s.bestDays >= 3 },
  { id: 'streak-7', icon: 'local_fire_department', num: 7, title: 'One week strong', desc: 'Reach a 7-day streak', test: (s) => s.bestDays >= 7 },
  { id: 'streak-14', icon: 'local_fire_department', num: 14, title: 'Fortnight', desc: 'Reach a 14-day streak', test: (s) => s.bestDays >= 14 },
  { id: 'streak-21', icon: 'whatshot', num: 21, title: 'Habit forming', desc: 'Reach a 21-day streak', test: (s) => s.bestDays >= 21 },
  { id: 'streak-30', icon: 'military_tech', num: 30, title: 'Monthly master', desc: 'Reach a 30-day streak', test: (s) => s.bestDays >= 30 },
  { id: 'streak-66', icon: 'psychology', num: 66, title: 'On autopilot', desc: 'Reach a 66-day streak', test: (s) => s.bestDays >= 66 },
  { id: 'streak-100', icon: 'workspace_premium', num: 100, title: 'Centurion', desc: 'Reach a 100-day streak', test: (s) => s.bestDays >= 100 },
  { id: 'streak-200', icon: 'diamond', num: 200, title: 'Unstoppable', desc: 'Reach a 200-day streak', test: (s) => s.bestDays >= 200 },
  { id: 'streak-365', icon: 'trophy', num: 365, title: 'Year of you', desc: 'Reach a 365-day streak', test: (s) => s.bestDays >= 365 },
  { id: 'perfect-day', icon: 'star', title: 'Perfect day', desc: 'Finish every due habit in one day', test: (s) => s.perfectDays >= 1 },
  { id: 'perfect-week', icon: 'stars', title: 'Perfect week', desc: 'Seven perfect days in a row', test: (s) => s.perfectRun >= 7 },
  { id: 'checks-50', icon: 'done_all', num: 50, title: 'Fifty', desc: '50 check-ins', test: (s) => s.checks >= 50 },
  { id: 'checks-250', icon: 'done_all', num: 250, title: 'Committed', desc: '250 check-ins', test: (s) => s.checks >= 250 },
  { id: 'checks-1000', icon: 'done_all', num: 1000, title: 'Thousandaire', desc: '1,000 check-ins', test: (s) => s.checks >= 1000 },
  { id: 'first-note', icon: 'edit_note', title: 'Dear diary', desc: 'Write your first journal note', test: (s) => s.notes >= 1 },
  { id: 'notes-25', icon: 'menu_book', num: 25, title: 'Storyteller', desc: 'Write 25 journal notes', test: (s) => s.notes >= 25 },
  { id: 'first-photo', icon: 'photo_camera', title: 'Picture this', desc: 'Add a photo to your journal', test: (s) => s.photos >= 1, media: true },
  { id: 'first-voice', icon: 'mic', title: 'Say it out loud', desc: 'Record a voice note', test: (s) => s.voice >= 1, media: true },
];
export const ACHIEVEMENTS = ALL.filter((a) => FEATURES.media || !a.media);

export function summarize(state, today, ws) {
  const habits = state.habits;
  let checks = 0;
  let bestDays = 0;
  let first = today;
  for (const h of habits) {
    if (h.startDate < first) first = h.startDate;
    const logs = state.logs[h.id] || {};
    if (h.type !== 'quit') for (const k in logs) if (k <= today && isDone(h, logs[k])) checks++;
    const info = streakInfo(h, state.logs, today, ws);
    bestDays = Math.max(bestDays, info.unit === 'week' ? info.best * 7 : info.best);
  }
  const active = habits.filter((h) => !h.archived);
  let perfectDays = 0;
  let run = 0;
  let perfectRun = 0;
  for (const k of eachDay(first, today)) {
    const d = dayProgress(active, state.logs, k, ws);
    if (d.perfect) { perfectDays++; run++; perfectRun = Math.max(perfectRun, run); } else if (k !== today) run = 0;
  }
  return {
    habits: habits.length,
    checks,
    bestDays,
    perfectDays,
    perfectRun,
    notes: state.entries.length,
    photos: state.entries.filter((e) => e.photos && e.photos.length).length,
    voice: state.entries.filter((e) => e.audio).length,
  };
}

export function evaluate(state, today, ws) {
  const s = summarize(state, today, ws);
  return ACHIEVEMENTS.filter((a) => a.test(s)).map((a) => a.id);
}

export { getVal };
