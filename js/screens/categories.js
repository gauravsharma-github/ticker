// Categories: organize habits into groups (used by the Agenda filter and Habit Score).
import { state, actions, activeHabits } from '../core/store.js';
import { icon, esc, uid, habitVars } from '../core/dom.js';
import { PALETTE } from '../config.js';
import { openSheet, confirmDialog, toast } from '../components/overlays.js';

/** Create or edit a category in a sheet. Resolves with the saved category or null. */
export function editCategory(cat = null) {
  return new Promise((resolve) => {
    const d = cat ? { ...cat } : { id: uid('cat-'), name: '', color: PALETTE[(state.categories.length * 3) % PALETTE.length] };
    let saved = null;
    const html = () => `<div class="sheet-title">${cat ? 'Edit category' : 'New category'}</div>
      <form>
        <label class="field"><span class="field-label">Name</span><input class="input big" name="n" value="${esc(d.name)}" placeholder="e.g. Health" maxlength="30" autocomplete="off"></label>
        <div class="field"><span class="field-label">Color</span><div class="swatches">${PALETTE.map((c) => `<button type="button" class="swatch ${c === d.color ? 'on' : ''}" style="${habitVars(c)}" data-c="${c}" aria-label="Color ${c}">${c === d.color ? icon('check') : ''}</button>`).join('')}</div></div>
        <button class="btn primary block">${cat ? 'Save' : 'Create category'}</button>
      </form>`;
    openSheet({
      html: html(),
      onMount: (api) => {
        const f = api.body.querySelector('form');
        const inp = f.querySelector('input');
        setTimeout(() => inp.focus(), 280);
        f.addEventListener('click', (e) => {
          const s = e.target.closest('[data-c]');
          if (!s) return;
          d.name = inp.value;
          d.color = s.dataset.c;
          api.set(html());
        });
        f.addEventListener('submit', async (e) => {
          e.preventDefault();
          d.name = inp.value.trim();
          if (!d.name) return toast('Name the category', { icon: 'edit' });
          saved = d;
          api.close();
        });
      },
      onClose: async () => {
        if (saved) await actions.saveCategory(saved);
        resolve(saved);
      },
    });
  });
}

export default {
  id: 'categories',
  render() {
    const habits = activeHabits();
    const rows = state.categories.map((c) => {
      const n = habits.filter((h) => h.categoryId === c.id).length;
      return `<div class="item" style="--c:${c.color}">
        <span class="lead col">${icon('label')}</span>
        <div class="txt"><div class="ttl">${esc(c.name)}</div><div class="sub">${n} habit${n === 1 ? '' : 's'}</div></div>
        <button class="icon-btn sm" data-act="edit" data-id="${c.id}" aria-label="Edit ${esc(c.name)}">${icon('edit')}</button>
        <button class="icon-btn sm" data-act="remove" data-id="${c.id}" aria-label="Delete ${esc(c.name)}">${icon('delete')}</button>
      </div>`;
    }).join('');
    return `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Back">${icon('arrow_back')}</button><h1>Categories</h1>
        <button class="pill-btn" data-act="add">${icon('add')}</button></div>
      <div class="scroll">
        ${state.categories.length ? `<div class="group">${rows}</div><p class="hint pad" style="margin-top:12px">Assign a category when you create or edit a habit. Categories power the Agenda filter and your Habit Score breakdown.</p>`
          : `<div class="empty"><div class="art">${icon('category')}</div><h2>No categories yet</h2><p>Group habits like Health, Mind or Work to filter them and see a score for each group.</p><div class="row"><button class="btn primary" data-act="add">${icon('add')}New category</button></div></div>`}
      </div>`;
  },
  actions: {
    add() { editCategory(); },
    edit(el) { editCategory(state.categories.find((c) => c.id === el.dataset.id)); },
    async remove(el) {
      const c = state.categories.find((x) => x.id === el.dataset.id);
      if (await confirmDialog(`Delete ${c.name}?`, 'Habits in this category stay, they just become uncategorized.')) {
        await actions.deleteCategory(c.id);
        toast('Category deleted', { icon: 'delete' });
      }
    },
  },
};
