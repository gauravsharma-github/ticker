// Journal tab: every note, photo, voice note and streak milestone on one timeline.
import { FEATURES } from '../config.js';
import { state, actions, activeHabits, habitById, today } from '../core/store.js';
import { icon, esc, habitVars } from '../core/dom.js';
import { timelineItems, timelineHTML, timelineActions } from '../components/timeline.js';
import { optionSheet } from '../components/overlays.js';
import { openEntryEditor } from '../components/entry-editor.js';
import { homeHeader } from './home.js';
import { isDesktop, hasRail } from '../core/layout.js';
import { plural } from '../core/stats.js';

const stats = () => ({
  notes: state.entries.length,
  photos: state.entries.reduce((n, e) => n + (e.photos ? e.photos.length : 0), 0),
  voice: state.entries.filter((e) => e.audio).length,
  habits: new Set(state.entries.map((e) => e.habitId)).size,
  month: state.entries.filter((e) => e.date.slice(0, 7) === today().slice(0, 7)).length,
});

function railHTML(hid) {
  const counts = {};
  state.entries.forEach((e) => { counts[e.habitId] = (counts[e.habitId] || 0) + 1; });
  const habits = state.habits.filter((h) => counts[h.id] || !h.archived);
  const st = stats();
  return `<aside class="rail">
    <section class="rail-card"><div class="rail-stats">${FEATURES.media ? `<div><b>${st.notes}</b><span>Notes</span></div><div><b>${st.photos}</b><span>Photos</span></div><div><b>${st.voice}</b><span>Voice notes</span></div>` : `<div><b>${st.notes}</b><span>Notes</span></div><div><b>${st.habits}</b><span>Habits</span></div><div><b>${st.month}</b><span>This month</span></div>`}</div></section>
    <section class="rail-card"><div class="rail-head"><h3>Filter by habit</h3></div>
      <button class="rail-filter ${!hid ? 'on' : ''}" data-act="journal-habit" data-v="">${icon('apps')}All habits<span class="n">${st.notes}</span></button>
      ${habits.map((h) => `<button class="rail-filter ${hid === h.id ? 'on' : ''}" style="${habitVars(h.color)}" data-act="journal-habit" data-v="${h.id}">${icon(h.icon)}<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(h.name)}</span><span class="n">${counts[h.id] || 0}</span></button>`).join('')}
    </section>
    <section class="rail-card"><button class="item" style="padding:0;min-height:0" data-act="toggle-streaks" role="switch" aria-checked="${!state.settings.hideStreaksInTimeline}"><div class="txt"><div class="ttl" style="font-size:15px">Streak milestones</div><div class="sub">Show streaks between your notes</div></div><span class="switch ${state.settings.hideStreaksInTimeline ? '' : 'on'}"></span></button></section>
  </aside>`;
}

async function chooseHabit(title) {
  const habits = activeHabits();
  if (!habits.length) return null;
  return optionSheet({ title, options: habits.map((h) => ({ value: h.id, label: h.name, color: h.color })) });
}

export default {
  id: 'journal',
  layout: 'dash',
  tabbar: true,
  tab: 'journal',
  render() {
    const hid = state.ui.journalHabit;
    const fh = hid && habitById(hid);
    const items = timelineItems({ habitId: fh ? hid : null });
    const desk = isDesktop();
    const side = desk && hasRail();
    const st = stats();
    const header = desk
      ? `<header class="dash-head"><div><h1 class="home-title">Journal</h1><p class="dash-sub">${FEATURES.media ? `${plural(st.notes, 'note')} · ${plural(st.photos, 'photo')} · ${plural(st.voice, 'voice note')}` : `${plural(st.notes, 'note')} · ${st.month} this month`}</p></div>
          <div class="dash-tools">${side ? '' : `<button class="btn sm" data-act="journal-filter">${icon('filter_list')}${fh ? esc(fh.name) : 'All habits'}</button>`}
          <button class="btn sm primary" data-act="new-note">${icon('edit_note')}New note</button></div></header>`
      : homeHeader(today(), { menuAct: 'journal-filter', menuIcon: 'filter_list' });
    const bar = `<div class="${desk ? '' : 'pad '}chips scroll-x" style="padding-bottom:${desk ? 14 : 8}px">
      ${desk ? '' : `<button class="chip" data-act="new-note">${icon('edit_note')}New note</button>`}
      ${fh ? `<button class="chip habit-filter" style="${habitVars(fh.color)};background:color-mix(in srgb,var(--c) 18%,var(--surface))" data-act="clear-filter">${icon(fh.icon)}${esc(fh.name)}${icon('close')}</button>` : ''}
      <button class="chip outline" data-act="toggle-streaks">${icon(state.settings.hideStreaksInTimeline ? 'visibility_off' : 'bolt')}${state.settings.hideStreaksInTimeline ? 'Streaks hidden' : 'Streaks shown'}</button>
    </div>`;
    const body = items.length ? timelineHTML(items)
      : `<div class="empty"><div class="art">${icon('auto_stories')}</div><h2>${fh ? 'No notes yet' : 'Your journal is empty'}</h2>
         <p>${FEATURES.media ? 'Log your journey with notes, photos and voice notes for any habit.' : 'Write short notes about how your habits are going.'} They show up here on a timeline.</p>
         <div class="row"><button class="btn primary" data-act="new-note">${icon('edit_note')}Write a note</button></div></div>`;
    if (desk) {
      return `${header}<div class="scroll" data-keep="journal"><div class="dash-body${side ? ' has-rail' : ''}">
        <div class="dash-main journal-main">${side ? '' : bar}${body}<div class="bottom-space"></div></div>${side ? railHTML(fh ? hid : null) : ''}</div></div>`;
    }
    return `${header}<div class="scroll" data-keep="journal">${bar}${body}<div class="bottom-space"></div></div>`;
  },
  actions: {
    ...timelineActions,
    async 'new-note'() {
      const id = state.ui.journalHabit || await chooseHabit('Write a note for…');
      if (id) openEntryEditor({ habitId: id, date: today() });
    },
    async 'journal-filter'() {
      const habits = state.habits.filter((h) => state.entries.some((e) => e.habitId === h.id) || !h.archived);
      const v = await optionSheet({ title: 'Show notes from', value: state.ui.journalHabit || 'all', options: [
        { value: 'all', label: 'All habits', icon: 'apps' },
        ...habits.map((h) => ({ value: h.id, label: h.name, color: h.color })),
      ] });
      if (v) actions.setUI({ journalHabit: v === 'all' ? null : v });
    },
    'clear-filter'() { actions.setUI({ journalHabit: null }); },
    'journal-habit'(el) { actions.setUI({ journalHabit: el.dataset.v || null }); },
    'toggle-streaks'() { actions.updateSettings({ hideStreaksInTimeline: !state.settings.hideStreaksInTimeline }); },
  },
};
