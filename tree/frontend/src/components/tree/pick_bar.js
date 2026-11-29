import { h, text } from '../../shared/dom.js';
import { button } from '../common/button.js';
import { node_name } from './tree_canvas.js';

export function create_pick_bar({ model, state, on_toggle_pick }) {
  const name = h('span', { class: 'pick_bar_name' });
  const line = h('span', { class: 'pick_bar_line' });
  const slot = h('div', { class: 'pick_bar_action' });
  const el = h('div', { class: 'pick_bar', role: 'region', 'aria-label': 'Selected player', hidden: true }, h('div', { class: 'pick_bar_text' }, name, line), slot);

  function update() {
    const node = model.get(state.selected_id);
    if (!node || node.kind !== 'player') {
      el.hidden = true;
      document.body.classList.remove('has_pick_bar');
      return;
    }
    const role = model.parent_of(node.id);
    const picked = state.is_picked(node.id);
    const full = !picked && role?.slots && state.role_count(role.id) >= role.slots;
    name.textContent = node.name;
    line.textContent = role ? text(role.name) : '';
    const action = button({
      label: picked ? 'Remove' : 'Add To Delegation',
      short_label: picked ? 'Remove' : 'Add',
      icon: picked ? 'trash' : 'plus',
      variant: picked ? 'danger' : 'primary',
      disabled: Boolean(full),
      disabled_reason: full ? `${role.name} is full. Remove a player first.` : undefined
    });
    action.addEventListener('click', async () => {
      action.set_loading(true);
      try {
        await on_toggle_pick(node);
      } finally {
        action.set_loading(false);
      }
    });
    slot.replaceChildren(action);
    el.hidden = false;
    document.body.classList.add('has_pick_bar');
  }

  return { el, update, destroy: () => document.body.classList.remove('has_pick_bar') };
}
