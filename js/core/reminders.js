// Habit reminders while the web app is open. The backend / push service takes over later
// (send `habit.reminders` times to it and deliver real push notifications).
import { state, activeHabits, weekStart } from './store.js';
import { isDueOn } from './stats.js';
import { todayKey } from './dates.js';

const fired = new Set();
const pad = (n) => String(n).padStart(2, '0');

export function startReminders(onRemind) {
  const tick = () => {
    if (!state.ready || !state.settings.reminders) return;
    const now = new Date();
    const hhmm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const k = todayKey();
    for (const h of activeHabits()) {
      for (const r of h.reminders || []) {
        const key = `${h.id}|${k}|${r}`;
        if (r !== hhmm || fired.has(key)) continue;
        fired.add(key);
        if (!isDueOn(h, state.logs, k, weekStart())) continue;
        onRemind(h);
        try {
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(h.name, { body: 'Time to tick it off.', tag: key });
          }
        } catch { /* notifications unavailable */ }
      }
    }
  };
  setInterval(tick, 15000);
  tick();
}
