// Sample data so every screen has something to show. Dates are relative to today.
import { addDays, todayKey, eachDay, dow, diffDays } from '../core/dates.js';
import { rng } from '../core/dom.js';
import { PHOTOS, guitarVoiceNote } from './sample-media.js';
import { FEATURES } from '../config.js';

export const DEFAULT_SETTINGS = {
  theme: 'dark',            // 'system' | 'dark' | 'light'
  accent: '#FFDB0D',        // app theme color
  homeView: 'streak',       // 'streak' | 'list' | 'agenda'
  weekStart: 1,             // 0 Sun, 1 Mon, 6 Sat
  language: 'en',
  hideStreaksInTimeline: false,
  confetti: true,
  achievementSound: true,
  reminders: true,
  lock: { enabled: false, pin: null }, // kept on each device, never sent to a backend
  premium: false,
  plan: null,
};

export function emptyDb() {
  return {
    schema: 1,
    habits: [],
    logs: {},
    checks: {},
    entries: [],
    categories: [],
    settings: { ...DEFAULT_SETTINGS },
    achievements: {},
  };
}

const CATS = [
  { id: 'cat-health', name: 'Health', color: '#FFDB0D' },
  { id: 'cat-social', name: 'Social', color: '#6CB86A' },
  { id: 'cat-mind', name: 'Mind', color: '#FA4D56' },
  { id: 'cat-growth', name: 'Growth', color: '#E0646F' },
];

const HABITS = [
  { id: 'h-gym', name: 'Go To Gym', icon: 'fitness_center', color: '#FFDB0D', type: 'yesno', frequency: { kind: 'perWeek', times: 4 }, start: 170, p: 0.52, categoryId: 'cat-health', reminders: ['18:30'], description: 'Strength training: push, pull, legs. Four sessions a week is the target.', today: 1 },
  { id: 'h-skin', name: 'Do Skincare', icon: 'palette', color: '#FA4D56', type: 'yesno', frequency: { kind: 'daily' }, start: 160, p: 0.66, categoryId: 'cat-health', checklist: ['Cleanser', 'Vitamin C serum', 'Moisturizer', 'Sunscreen'], forceRecent: 15, today: 1 },
  { id: 'h-rise', name: 'Early Rise', icon: 'light_mode', color: '#00A878', type: 'yesno', frequency: { kind: 'daily' }, start: 150, p: 0.48, categoryId: 'cat-mind', reminders: ['06:00'], forceRecent: 2, today: 1, description: 'Out of bed by 6:00, phone stays in the other room.' },
  { id: 'h-walk', name: 'Walk 10k Steps Daily', icon: 'directions_walk', color: '#3FB59B', type: 'measure', target: 10000, unit: 'Steps', frequency: { kind: 'daily' }, start: 130, p: 0.45, categoryId: 'cat-health', today: 8000 },
  { id: 'h-smoke', name: 'Quit Smoking', icon: 'smoke_free', color: '#90A4AE', type: 'quit', frequency: { kind: 'daily' }, start: 95, slips: [94, 80, 61, 40, 11], categoryId: 'cat-health', today: 0 },
  { id: 'h-water', name: 'Drink 8 Glasses Of Water', icon: 'water_drop', color: '#E0646F', type: 'count', target: 8, unit: 'Glasses', frequency: { kind: 'daily' }, start: 140, p: 0.5, categoryId: 'cat-health', today: 4 },
  { id: 'h-guitar', name: 'Learn Guitar', icon: 'music_note', color: '#F2A03D', type: 'yesno', frequency: { kind: 'weekdays', days: [1, 3, 5] }, start: 110, p: 0.72, categoryId: 'cat-growth', today: 0 },
  { id: 'h-write', name: 'Write Daily', icon: 'school', color: '#F07434', type: 'measure', target: 500, unit: 'Words', frequency: { kind: 'daily' }, start: 85, p: 0.45, categoryId: 'cat-growth', today: 0 },
  { id: 'h-med', name: 'Meditate', icon: 'self_improvement', color: '#B45CF0', type: 'yesno', frequency: { kind: 'daily' }, start: 120, p: 0.5, categoryId: 'cat-mind', reminders: ['21:30'], today: 0 },
  { id: 'h-family', name: 'Call Family', icon: 'call', color: '#4AB3D4', type: 'yesno', frequency: { kind: 'perWeek', times: 2 }, start: 125, p: 0.3, categoryId: 'cat-social', today: 0 },
];

export function buildSeed() {
  const db = emptyDb();
  const today = todayKey();
  const rand = rng(20261115);
  db.categories = CATS.map((c) => ({ ...c }));

  HABITS.forEach((spec, order) => {
    const startDate = addDays(today, -spec.start);
    const habit = {
      id: spec.id,
      name: spec.name,
      description: spec.description || '',
      icon: spec.icon,
      color: spec.color,
      type: spec.type,
      target: spec.target || 1,
      unit: spec.unit || '',
      frequency: spec.frequency,
      startDate,
      reminders: spec.reminders || [],
      categoryId: spec.categoryId || null,
      checklist: (spec.checklist || []).map((text, i) => ({ id: `${spec.id}-c${i}`, text })),
      archived: false,
      order,
      createdAt: new Date(Date.now() - spec.start * 86400000).toISOString(),
    };
    db.habits.push(habit);
    const logs = (db.logs[habit.id] = {});
    let prev = false;
    for (const k of eachDay(startDate, addDays(today, -1))) {
      const ago = diffDays(k, today);
      if (spec.type === 'quit') {
        if (spec.slips.includes(ago)) logs[k] = 1;
        continue;
      }
      if (spec.frequency.kind === 'weekdays' && !spec.frequency.days.includes(dow(k))) continue;
      let p = spec.p + (prev ? 0.08 : -0.08);
      if (spec.forceRecent && ago <= spec.forceRecent) p = 1;
      const done = rand() < p;
      prev = done;
      if (spec.type === 'count') logs[k] = done ? spec.target : (rand() < 0.6 ? 1 + Math.floor(rand() * (spec.target - 1)) : 0);
      else if (spec.type === 'measure') logs[k] = done ? Math.round(spec.target * (1 + rand() * 0.3)) : (rand() < 0.5 ? Math.round(spec.target * (0.2 + rand() * 0.7)) : 0);
      else if (done) logs[k] = 1;
      if (!logs[k]) delete logs[k];
    }
    if (spec.today) logs[today] = spec.today;
    if (habit.checklist.length) {
      db.checks[habit.id] = {};
      Object.keys(logs).forEach((k) => { db.checks[habit.id][k] = habit.checklist.map((c) => c.id); });
    }
  });

  const media = FEATURES.media;
  const voice = media ? guitarVoiceNote() : null;
  const E = (id, habitId, ago, data, plain = {}) => ({
    id, habitId, date: addDays(today, -ago), title: '', text: '', photos: [], audio: null,
    createdAt: new Date(Date.now() - ago * 86400000).toISOString(), ...(media ? data : { ...data, photos: [], audio: null, ...plain }),
  });
  db.entries = [
    E('e1', 'h-rise', 1, { photos: [PHOTOS.sunset] }, { title: 'Sunrise from the balcony', text: 'Up at 5:50 without snoozing. Worth it for that sky.' }),
    E('e2', 'h-skin', 2, { title: 'Morning routine updated', text: '1. Gentle cleanser\n2. Vitamin C serum\n3. SPF 50 before stepping out\n\nSkin feels calmer after two weeks of this.' }),
    E('e3', 'h-gym', 4, { title: 'New best on squats', text: 'Hit 80 kg for 5 clean reps. Taking rest days seriously is paying off.' }),
    E('e4', 'h-med', 6, { text: 'Ten minutes before bed. Mind was racing at first, settled down after the body scan.' }),
    E('e5', 'h-walk', 9, { title: 'Weekend trail', text: '14,200 steps along the ridge. Legs are done.', photos: [PHOTOS.mountain, PHOTOS.meadow] }),
    E('e6', 'h-guitar', 12, { title: 'F barre chord, finally', text: 'Recorded the progression so I can compare in a month.', audio: voice }, { text: 'Clean F barre chord three times in a row. Next: the switch to C without looking.' }),
    E('e7', 'h-smoke', 11, { title: 'Starting over', text: 'Slipped at the party. Threw the pack away the next morning. Counting from today.' }),
    E('e8', 'h-write', 20, { title: 'Morning pages', text: 'Three pages before coffee. Most of it is noise, but one idea for the short story came out of it.', photos: [PHOTOS.coffee] }),
    E('e9', 'h-rise', 34, { title: 'Before sunrise', photos: [PHOTOS.night] }, { text: 'Stars still out when I left for the walk. The quiet hour is the best part of the day.' }),
    E('e10', 'h-skin', 41, { text: 'Switched to a fragrance-free moisturizer. No more redness around the nose.' }),
  ];
  return db;
}
