// Manage & reorder habits (drag the handle, or use the arrows).
import { actions, activeHabits } from '../core/store.js';
import { frequencyText } from '../core/stats.js';
import { icon, esc, habitVars } from '../core/dom.js';
import { archiveHabit } from '../components/habit-ui.js';

export default {
  id: 'manage',
  render() {
    const hs = activeHabits();
    return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Back">${icon('arrow_back')}</button><h1>Manage habits</h1>
        <button class="pill-btn" data-act="go" data-to="new-habit">${icon('add')}</button></div>
      <div class="scroll" data-keep="manage">
        <p class="pad muted small" style="margin:0 4px 12px">Drag to change the order on your home screen.</p>
        <div class="mlist">${hs.map((h, i) => `<div class="mrow" data-id="${h.id}" style="${habitVars(h.color)}">
          <span class="handle" data-handle aria-hidden="true">${icon('drag_indicator')}</span>
          <div class="hicon">${icon(h.icon)}</div>
          <div class="htext" data-act="go" data-to="edit-${h.id}"><div class="hname" style="font-size:16px">${esc(h.name)}</div><div class="hsub" style="font-size:13px">${esc(frequencyText(h))}</div></div>
          <button class="icon-btn sm" data-act="move" data-id="${h.id}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Move up">${icon('keyboard_arrow_up')}</button>
          <button class="icon-btn sm" data-act="move" data-id="${h.id}" data-d="1" ${i === hs.length - 1 ? 'disabled' : ''} aria-label="Move down">${icon('keyboard_arrow_down')}</button>
        </div>`).join('')}</div>
        ${hs.length ? '' : '<div class="empty"><p>No active habits.</p></div>'}
      </div>`;
  },
  mount(root) {
    const listEl = root.querySelector('.mlist');
    if (!listEl) return;
    let drag = null;
    listEl.addEventListener('pointerdown', (e) => {
      const hnd = e.target.closest('[data-handle]');
      if (!hnd) return;
      const row = hnd.closest('.mrow');
      drag = { row, y0: e.clientY };
      row.classList.add('dragging');
      row.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    listEl.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dy = e.clientY - drag.y0;
      drag.row.style.transform = `translateY(${dy}px)`;
      const rows = [...listEl.children];
      const i = rows.indexOf(drag.row);
      const h = drag.row.offsetHeight + 8;
      if (dy > h * 0.6 && rows[i + 1]) { rows[i + 1].after(drag.row); drag.y0 += h; drag.row.style.transform = `translateY(${e.clientY - drag.y0}px)`; }
      if (dy < -h * 0.6 && rows[i - 1]) { rows[i - 1].before(drag.row); drag.y0 -= h; drag.row.style.transform = `translateY(${e.clientY - drag.y0}px)`; }
    });
    const end = () => {
      if (!drag) return;
      drag.row.classList.remove('dragging');
      drag.row.style.transform = '';
      drag = null;
      actions.reorder([...listEl.children].map((r) => r.dataset.id));
    };
    listEl.addEventListener('pointerup', end);
    listEl.addEventListener('pointercancel', end);
  },
  actions: {
    move(el) {
      const ids = activeHabits().map((h) => h.id);
      const i = ids.indexOf(el.dataset.id);
      const j = i + Number(el.dataset.d);
      if (j < 0 || j >= ids.length) return;
      [ids[i], ids[j]] = [ids[j], ids[i]];
      actions.reorder(ids);
    },
    arch(el) { archiveHabit(activeHabits().find((h) => h.id === el.dataset.id)); },
  },
};
