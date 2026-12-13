// Habit icon library + picker sheet.
import { openSheet } from './overlays.js';
import { esc, icon, habitVars } from '../core/dom.js';

export const ICON_LIBRARY = [
  ['Health', ['favorite', 'monitor_heart', 'water_drop', 'local_drink', 'medication', 'pill', 'vaccines', 'healing', 'spa', 'bedtime', 'sanitizer', 'clean_hands', 'dentistry', 'visibility', 'air', 'glass_cup', 'nutrition', 'eco', 'palette', 'face', 'shower', 'thermostat']],
  ['Fitness', ['fitness_center', 'directions_run', 'directions_walk', 'directions_bike', 'pool', 'sports_gymnastics', 'sports_martial_arts', 'hiking', 'sports_tennis', 'sports_soccer', 'sports_basketball', 'rowing', 'skateboarding', 'downhill_skiing', 'sprint', 'exercise', 'stairs', 'footprint', 'sports_handball', 'surfing']],
  ['Mind', ['self_improvement', 'psychology', 'mood', 'sentiment_satisfied', 'light_mode', 'dark_mode', 'wb_twilight', 'mode_night', 'neurology', 'lightbulb', 'star_shine', 'emoji_nature', 'local_florist', 'park', 'forest', 'waves']],
  ['Learning', ['school', 'menu_book', 'auto_stories', 'book', 'edit_note', 'translate', 'calculate', 'science', 'code', 'terminal', 'language', 'history_edu', 'draw', 'quiz', 'library_books', 'biotech']],
  ['Work & money', ['work', 'laptop_mac', 'task_alt', 'checklist', 'schedule', 'event', 'mail', 'groups', 'campaign', 'trending_up', 'savings', 'payments', 'account_balance', 'credit_card', 'receipt_long', 'timer']],
  ['Home', ['home', 'cleaning_services', 'local_laundry_service', 'kitchen', 'bed', 'chair', 'yard', 'pets', 'potted_plant', 'shopping_cart', 'recycling', 'delete', 'iron', 'dishwasher']],
  ['Food', ['restaurant', 'local_cafe', 'coffee', 'ramen_dining', 'lunch_dining', 'bakery_dining', 'icecream', 'cake', 'local_pizza', 'set_meal', 'rice_bowl', 'egg_alt', 'blender', 'grocery']],
  ['Hobbies', ['music_note', 'piano', 'headphones', 'brush', 'photo_camera', 'movie', 'sports_esports', 'theater_comedy', 'celebration', 'travel_explore', 'flight', 'camping', 'mic', 'videocam', 'extension', 'casino']],
  ['Social', ['call', 'chat', 'volunteer_activism', 'diversity_3', 'family_restroom', 'child_care', 'handshake', 'redeem', 'sentiment_very_satisfied', 'heart_plus', 'group_add', 'forum']],
  ['Quit', ['smoke_free', 'no_drinks', 'no_food', 'phone_disabled', 'do_not_disturb_on', 'block', 'timer_off', 'mobile_off', 'tv_off', 'money_off', 'smoking_rooms', 'sports_bar', 'liquor', 'cancel']],
];

const ALL = [...new Set(ICON_LIBRARY.flatMap(([, list]) => list))];

/** Opens the picker; resolves with the chosen icon name or null. */
export function pickIcon(current, color) {
  return new Promise((resolve) => {
    let chosen = null;
    const grid = (names) => names.map((n) => `<button data-icon="${n}" class="${n === current ? 'on' : ''}" title="${n.replace(/_/g, ' ')}" aria-label="${n.replace(/_/g, ' ')}">${icon(n)}</button>`).join('');
    const full = () => ICON_LIBRARY.map(([cat, list]) => `<div class="ip-cat">${esc(cat)}</div><div class="ip-grid">${grid(list)}</div>`).join('');
    openSheet({
      className: 'full',
      style: habitVars(color),
      html: `<div class="sheet-title">Choose an icon</div>
        <div class="ip-search">${icon('search')}<input class="input" type="search" placeholder="Search icons" autocomplete="off"></div>
        <div class="ip-results">${full()}</div>`,
      onMount: (api) => {
        const res = api.body.querySelector('.ip-results');
        api.body.querySelector('input').addEventListener('input', (e) => {
          const q = e.target.value.trim().toLowerCase().replace(/\s+/g, '_');
          if (!q) { res.innerHTML = full(); return; }
          const hits = ALL.filter((n) => n.includes(q));
          res.innerHTML = hits.length ? `<div class="ip-grid" style="margin-top:8px">${grid(hits)}</div>` : '<p class="muted center" style="padding:30px 0">No icons match</p>';
        });
        res.addEventListener('click', (e) => {
          const b = e.target.closest('[data-icon]');
          if (!b) return;
          chosen = b.dataset.icon;
          api.close();
        });
      },
      onClose: () => resolve(chosen),
    });
  });
}
