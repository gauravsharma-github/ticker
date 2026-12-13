// Archived habits: hidden from home, history kept. Restore or delete.
import { state, actions, archivedHabits, today, weekStart } from '../core/store.js';
import { streakInfo, totals } from '../core/stats.js';
import { icon, esc, habitVars } from '../core/dom.js';
import { toast } from '../components/overlays.js';
import { deleteHabit } from '../components/habit-ui.js';

export default {
  id: 'archive',
  render() {
    const list = archivedHabits();
    const rows = list.map((h) => {
      const t = totals(h, state.logs, today());
      const best = streakInfo(h, state.logs, today(), weekStart()).best;
      return `<div class="item" style="${habitVars(h.color)}">
        <span class="lead col" data-act="open-habit" data-id="${h.id}">${icon(h.icon)}</span>
        <div class="txt" data-act="open-habit" data-id="${h.id}" style="cursor:pointer"><div class="ttl">${esc(h.name)}</div><div class="sub">${t.done} check-ins · best streak ${best}</div></div>
        <button class="icon-btn sm" data-act="restore" data-id="${h.id}" aria-label="Restore ${esc(h.name)}">${icon('unarchive')}</button>
        <button class="icon-btn sm" data-act="remove" data-id="${h.id}" aria-label="Delete ${esc(h.name)}">${icon('delete')}</button>
      </div>`;
    }).join('');
    return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Back">${icon('arrow_back')}</button><h1>Archived habits</h1></div>
      <div class="scroll">${list.length ? `<div class="group">${rows}</div><p class="hint pad" style="margin-top:12px">Archived habits keep their streaks and journal. Restore one to bring it back to your home screen.</p>`
        : `<div class="empty"><div class="art">${icon('inventory_2')}</div><h2>Nothing archived</h2><p>Archive a habit you've paused to hide it from home while keeping its history.</p></div>`}</div>`;
  },
  actions: {
    async restore(el) {
      await actions.archiveHabit(el.dataset.id, false);
      toast('Habit restored', { icon: 'unarchive' });
    },
    remove(el) { deleteHabit(state.habits.find((h) => h.id === el.dataset.id)); },
  },
};
