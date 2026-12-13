// Settings.
import { state, actions, activeHabits, archivedHabits } from '../core/store.js';
import { icon, esc, habitVars } from '../core/dom.js';
import { APP, ACCENTS, LANGUAGES, HOME_VIEWS } from '../config.js';
import { optionSheet, openSheet, openDialog, confirmDialog, toast } from '../components/overlays.js';
import { ACHIEVEMENTS } from '../core/achievements.js';
import { setupPin } from './lock.js';
import { go } from '../core/router.js';
import * as api from '../api/api.js';
import { openSyncPanel, syncView } from '../components/sync.js';

const THEMES = [['system', 'System default', 'brightness_auto'], ['dark', 'Dark', 'dark_mode'], ['light', 'Light', 'light_mode']];
const WEEK = [[1, 'Monday'], [0, 'Sunday'], [6, 'Saturday']];

const item = ({ act, ic, title, sub = '', val = '', chev = true, extra = '', danger = false, data = '' }) =>
  `<button class="item${danger ? ' danger' : ''}" data-act="${act}" ${data}><span class="lead">${icon(ic)}</span>
    <div class="txt"><div class="ttl">${title}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>
    ${val ? `<span class="val">${val}</span>` : ''}${extra}${chev ? icon('chevron_right', 'chev') : ''}</button>`;

const toggle = (key, ic, title, sub = '') => {
  const on = !!state.settings[key];
  return `<button class="item" data-act="toggle" data-key="${key}" role="switch" aria-checked="${on}"><span class="lead">${icon(ic)}</span>
    <div class="txt"><div class="ttl">${title}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div><span class="switch ${on ? 'on' : ''}"></span></button>`;
};

export default {
  id: 'settings',
  render() {
    const s = state.settings;
    const unlocked = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
    const banner = s.premium
      ? `<button class="ult-banner" data-act="go" data-to="ultimate"><span class="ic-wrap">${icon('workspace_premium')}</span><div><b>${esc(APP.name)} Ultimate</b><span>You have every feature unlocked</span></div>${icon('chevron_right', 'chev')}</button>`
      : `<button class="ult-banner" data-act="go" data-to="ultimate"><span class="ic-wrap">${icon('workspace_premium')}</span><div><b>Get ${esc(APP.name)} Ultimate</b><span>Theme colors, unlimited insights and more</span></div>${icon('chevron_right', 'chev')}</button>`;
    return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Back">${icon('arrow_back')}</button><h1>Settings</h1></div>
      <div class="scroll" data-keep="settings">
        ${banner}
        <div class="group-label">General</div>
        <div class="group">
          ${item({ act: 'home-view', ic: 'dashboard', title: 'Home screen', val: esc(HOME_VIEWS.find((v) => v.id === s.homeView)?.label || '') })}
          ${item({ act: 'week-start', ic: 'calendar_view_week', title: 'Week starts on', val: WEEK.find(([d]) => d === s.weekStart)?.[1] || 'Monday' })}
          ${item({ act: 'language', ic: 'language', title: 'Language', val: esc(LANGUAGES.find(([c]) => c === s.language)?.[1] || 'English') })}
        </div>
        <div class="group-label">Appearance</div>
        <div class="group">
          ${item({ act: 'theme', ic: 'contrast', title: 'Theme', val: THEMES.find(([v]) => v === s.theme)?.[1] })}
          ${item({ act: 'accent', ic: 'palette', title: 'App theme color', sub: s.premium ? '' : 'Ultimate', extra: `<span class="color-dot" style="--c:${s.accent}"></span>` })}
        </div>
        <div class="group-label">Habits</div>
        <div class="group">
          ${item({ act: 'go', data: 'data-to="manage-habits"', ic: 'swap_vert', title: 'Manage & reorder habits', val: String(activeHabits().length) })}
          ${item({ act: 'go', data: 'data-to="categories"', ic: 'category', title: 'Categories', val: String(state.categories.length) })}
          ${item({ act: 'go', data: 'data-to="archive"', ic: 'archive', title: 'Archived habits', val: String(archivedHabits().length) })}
        </div>
        <div class="group-label">Journal & celebrations</div>
        <div class="group">
          ${toggle('hideStreaksInTimeline', 'bolt', 'Hide streaks from timeline', 'Only show your notes in the journal')}
          ${toggle('confetti', 'celebration', 'Confetti animation', 'When you complete a habit')}
          ${toggle('achievementSound', 'music_note', 'Achievement sound')}
          ${item({ act: 'go', data: 'data-to="achievements"', ic: 'trophy', title: 'Achievements', val: `${unlocked}/${ACHIEVEMENTS.length}` })}
        </div>
        <div class="group-label">Notifications</div>
        <div class="group">${toggle('reminders', 'notifications', 'Habit reminders', 'Set times per habit when editing it')}</div>
        <div class="group-label">Sync & data</div>
        <div class="group">
          ${syncItem()}
          ${item({ act: 'export', ic: 'download', title: 'Export data', sub: 'Copy or download a JSON backup' })}
          <label class="item" style="position:relative;cursor:pointer"><span class="lead">${icon('upload')}</span><div class="txt"><div class="ttl">Import data</div><div class="sub">Restore from an exported file</div></div>${icon('chevron_right', 'chev')}
            <input type="file" accept="application/json,.json" data-input="import" style="position:absolute;inset:0;opacity:0;cursor:pointer" aria-label="Import data"></label>
          <button class="item" data-act="lock" role="switch" aria-checked="${!!s.lock?.enabled}"><span class="lead">${icon('lock')}</span><div class="txt"><div class="ttl">App lock</div><div class="sub">Require a PIN to open the app</div></div><span class="switch ${s.lock?.enabled ? 'on' : ''}"></span></button>
          ${item({ act: 'reset', ic: 'restart_alt', title: 'Reset data', danger: true, chev: false })}
        </div>
        <div class="group-label">More</div>
        <div class="group">
          ${item({ act: 'go', data: 'data-to="wrapped"', ic: 'auto_awesome_motion', title: `${esc(APP.name)} Wrapped ${new Date().getFullYear()}`, sub: 'Your year in habits' })}
          ${item({ act: 'go', data: 'data-to="share"', ic: 'share', title: 'Share progress' })}
          ${item({ act: 'go', data: 'data-to="widgets"', ic: 'widgets', title: 'Home screen widgets' })}
        </div>
        <div class="group-label">About</div>
        <div class="group">
          ${item({ act: 'rate', ic: 'star', title: `Rate ${esc(APP.name)}` })}
          ${item({ act: 'feedback', ic: 'mail', title: 'Send feedback' })}
          ${item({ act: 'link', data: 'data-k="privacy"', ic: 'shield', title: 'Privacy policy' })}
          ${item({ act: 'link', data: 'data-k="terms"', ic: 'description', title: 'Terms of service' })}
        </div>
        <div class="about">${esc(APP.name)} · ${esc(APP.tagline)}<br>Version ${esc(APP.version)}</div>
      </div>`;
  },
  inputs: {
    async import(el) {
      const f = el.files && el.files[0];
      if (!f) return;
      el.value = '';
      try {
        const data = JSON.parse(await f.text());
        const where = api.mode() === 'sheets' ? ' This also replaces everything in your Google Sheet.' : '';
        if (!(await confirmDialog('Replace all data?', `Your current habits, logs and journal will be replaced by the file you picked.${where}`, 'Import', 'primary'))) return;
        await actions.importData(data);
        toast('Data imported', { icon: 'check_circle' });
      } catch (e) {
        toast(e.message && e.message.includes('export') ? e.message : "That file couldn't be read", { icon: 'error' });
      }
    },
  },
  actions: {
    async 'home-view'() {
      const v = await optionSheet({ title: 'Home screen', value: state.settings.homeView, options: HOME_VIEWS.map((x) => ({ value: x.id, label: x.label, sub: x.sub, icon: x.icon })) });
      if (v) actions.updateSettings({ homeView: v });
    },
    async 'week-start'() {
      const v = await optionSheet({ title: 'Week starts on', value: state.settings.weekStart, options: WEEK.map(([d, l]) => ({ value: d, label: l, icon: 'today' })) });
      if (v !== null && v !== undefined) actions.updateSettings({ weekStart: v });
    },
    async language() {
      const v = await optionSheet({ title: 'Language', value: state.settings.language, options: LANGUAGES.map(([c, l]) => ({ value: c, label: l })) });
      if (v) { actions.updateSettings({ language: v }); if (v !== 'en') toast('Translations are loaded from the backend later. The UI stays in English for now.', { icon: 'translate', timeout: 4200 }); }
    },
    async theme() {
      const v = await optionSheet({ title: 'Theme', value: state.settings.theme, options: THEMES.map(([value, label, ic]) => ({ value, label, icon: ic })) });
      if (v) actions.updateSettings({ theme: v });
    },
    accent() {
      if (!state.settings.premium) { toast('Custom theme colors are part of Ultimate', { icon: 'workspace_premium' }); go('ultimate'); return; }
      const draw = () => `<div class="sheet-title">App theme color</div>
        <div class="swatches" style="grid-template-columns:repeat(5,1fr);gap:16px">${ACCENTS.map((c) => `<button class="swatch ${c === state.settings.accent ? 'on' : ''}" style="${habitVars(c)};width:48px;height:48px" data-c="${c}" aria-label="${c}">${c === state.settings.accent ? icon('check') : ''}</button>`).join('')}</div>
        <p class="hint" style="margin-top:18px">Used for rings, buttons and highlights across the app.</p>`;
      openSheet({ html: draw(), onMount: (api) => api.body.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-c]');
        if (!b) return;
        await actions.updateSettings({ accent: b.dataset.c });
        api.body.innerHTML = draw();
      }) });
    },
    async toggle(el) {
      const key = el.dataset.key;
      const on = !state.settings[key];
      if (key === 'reminders' && on && 'Notification' in window && Notification.permission === 'default') {
        try { await Notification.requestPermission(); } catch { /* ignore */ }
      }
      actions.updateSettings({ [key]: on });
    },
    async lock() {
      if (state.settings.lock?.enabled) {
        if (await confirmDialog('Turn off app lock?', 'Anyone with this device will be able to open the app.', 'Turn off', 'primary')) actions.updateSettings({ lock: { enabled: false, pin: null } });
        return;
      }
      const pin = await setupPin();
      if (pin) { await actions.updateSettings({ lock: { enabled: true, pin } }); toast('App lock is on', { icon: 'lock' }); }
    },
    sync() { openSyncPanel(); },
    async export() {
      const data = await actions.exportData();
      const json = JSON.stringify(data, null, 2);
      const kb = Math.round(new Blob([json]).size / 1024);
      openSheet({
        html: `<div class="sheet-title">${icon('download')}Export data</div>
          <p class="muted" style="margin-bottom:14px">${data.habits.length} habits, ${data.entries.length} journal notes · ${kb.toLocaleString()} KB</p>
          <textarea class="input" readonly rows="8" style="font:12px/1.5 ui-monospace,monospace">${esc(json.slice(0, 4000))}${json.length > 4000 ? '\n…' : ''}</textarea>
          <div class="row" style="margin-top:16px"><button class="btn block" data-copy>${icon('content_copy')}Copy</button><button class="btn primary block" data-dl>${icon('download')}Download</button></div>`,
        onMount: (api) => {
          api.body.querySelector('[data-copy]').addEventListener('click', async () => {
            try { await navigator.clipboard.writeText(json); toast('Copied to clipboard', { icon: 'content_copy' }); } catch { toast("Couldn't copy here", { icon: 'error' }); }
          });
          api.body.querySelector('[data-dl]').addEventListener('click', () => {
            try {
              const a = document.createElement('a');
              a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
              a.download = `${APP.name.toLowerCase()}-backup-${new Date().toISOString().slice(0, 10)}.json`;
              document.body.appendChild(a); a.click(); a.remove();
              toast('Download started', { icon: 'download' });
            } catch { toast('Downloads are blocked here. Use Copy instead.', { icon: 'error' }); }
          });
        },
      });
    },
    async reset() {
      const where = api.mode() === 'sheets' ? 'This replaces everything in your Google Sheet and on every connected device.' : 'This replaces everything stored in this browser.';
      const v = await openDialog({ title: 'Reset data?', message: `Choose what to start with. ${where}`, actions: [
        { label: 'Start fresh (empty)', value: 'empty', kind: 'danger' },
        { label: 'Load sample data', value: 'sample', kind: '' },
        { label: 'Cancel', value: null, kind: 'ghost' },
      ] });
      if (!v) return;
      await actions.resetData(v);
      toast(v === 'empty' ? 'All data cleared' : 'Sample data loaded', { icon: 'restart_alt' });
      go('home', { replace: true });
    },
    rate() { toast(`Thanks for supporting ${APP.name}!`, { icon: 'favorite' }); },
    feedback() {
      openSheet({
        html: `<div class="sheet-title">${icon('mail')}Send feedback</div>
          <form><textarea class="input" rows="5" placeholder="What's working, what isn't, what you'd love to see…" required></textarea>
          <button class="btn primary block" style="margin-top:14px">Send</button></form>`,
        onMount: (api) => api.body.querySelector('form').addEventListener('submit', (e) => {
          e.preventDefault();
          api.close();
          toast('Feedback saved. It will be sent once the backend is connected.', { icon: 'check_circle', timeout: 3600 });
        }),
      });
    },
    link(el) {
      const url = APP.links && APP.links[el.dataset.k];
      if (url) window.open(url, '_blank', 'noopener');
      else toast('Add the URL in js/config.js (APP.links)', { icon: 'link' });
    },
  },
};

function syncItem() {
  const v = syncView();
  const on = api.mode() === 'sheets';
  return item({ act: 'sync', ic: on ? v.icon : 'table_view', title: 'Google Sheet sync', sub: on ? `${v.label} \u00b7 ${v.sub}` : 'Off \u00b7 data stays in this browser' });
}
