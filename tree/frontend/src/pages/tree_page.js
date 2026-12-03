import { h, text } from '../shared/dom.js';
import { format_number } from '../shared/format.js';
import { fetch_root, fetch_path } from '../services/tree_api.js';
import { add_pick, count_for_role, has_pick, picks, remove_pick } from '../state/picks.js';
import { set_title } from '../router.js';
import { page_head, section_head } from '../components/common/page_head.js';
import { button } from '../components/common/button.js';
import { toast } from '../components/common/toast.js';
import { async_view } from '../components/common/async_view.js';
import { skeleton } from '../components/common/states.js';
import { create_tree_model } from '../components/tree/tree_model.js';
import { create_tree_canvas, node_name } from '../components/tree/tree_canvas.js';
import { create_node_panel } from '../components/tree/node_panel.js';
import { create_tree_search } from '../components/tree/tree_search.js';
import { create_pick_bar } from '../components/tree/pick_bar.js';

function stat_card(label) {
  const value = h('span', { class: 'stat_card_value' }, '0');
  return { value, el: h('div', { class: 'stat_card' }, h('span', { class: 'stat_card_label' }, text(label)), value) };
}

function tree_skeleton() {
  return h(
    'div',
    { class: 'tree_viewport tree_viewport_loading', role: 'status', 'aria-label': 'Loading the tree' },
    h('div', { class: 'tree_skeleton' }, ...Array.from({ length: 3 }, () => skeleton('tree_skeleton_node')))
  );
}

export function mount_tree_page(container) {
  set_title('Delegation Tree');

  const state = { selected_id: null, focus_id: null, is_picked: has_pick, role_count: count_for_role };
  let canvas = null;
  let view = null;
  let destroyed = false;

  const model = create_tree_model(() => canvas?.render());

  const select = (id) => {
    state.selected_id = id;
    state.focus_id = id;
    canvas?.render();
    panel.update();
    pick_bar.update();
  };

  async function toggle_pick(node) {
    try {
      if (has_pick(node.id)) {
        await remove_pick(node.id);
        toast(`${node.name} was removed from your delegation.`);
      } else {
        await add_pick(node.id);
        toast(`${node.name} was added to your delegation.`);
      }
    } catch (error) {
      toast(error.message, 'error');
    }
  }

  const panel = create_node_panel({ model, state, on_select: (id) => activate(id), on_toggle_pick: toggle_pick, on_created: show_created });
  const pick_bar = create_pick_bar({ model, state, on_toggle_pick: toggle_pick });

  async function expand_with_feedback(id) {
    try {
      await model.expand(id);
      const node = model.get(id);
      canvas?.reveal([id, ...(node.children || [])]);
      return true;
    } catch {
      toast(`Could not load ${node_name(model.get(id))}. Select it to try again.`, 'error');
      return false;
    }
  }

  async function activate(id) {
    const node = model.get(id);
    if (!node) return;
    const was_selected = state.selected_id === id;
    select(id);
    if (node.child_count === 0) return;
    if (model.is_open(id)) {
      if (was_selected) model.collapse(id);
      else model.collapse_below(id);
      canvas?.reveal([id]);
    } else {
      await expand_with_feedback(id);
    }
  }

  async function reveal(id) {
    try {
      const path = await fetch_path(id);
      for (const step of path.slice(0, -1)) await model.expand(step.id);
      if (!model.get(id)) throw new Error('missing');
      select(id);
      if (model.get(id).child_count > 0) await model.expand(id);
      canvas.focus_node(id);
      canvas.reveal([...path.map((step) => step.id), ...(model.get(id).children || [])]);
    } catch {
      toast('Could not open that node. Try again.', 'error');
    }
  }

  async function show_created({ node, parent, stats }) {
    if (destroyed) return;
    toast(`${node.name} was added.`);
    if (parent) model.add_node(parent);
    else model.add_root(node);
    panel.invalidate();
    apply_stats(stats);
    try {
      if (parent) {
        await model.refresh_children(parent.id);
        await model.expand(parent.id);
      }
      select(node.id);
      canvas.focus_node(node.id);
      canvas.reveal(parent ? [parent.id, node.id] : [node.id]);
    } catch {
      toast('The tree could not refresh. Reload the page to see the change.', 'error');
    }
  }

  function on_key(event, id) {
    const node = model.get(id);
    const siblings = model.siblings_of(id);
    const index = siblings.indexOf(id);
    const go = (target) => {
      event.preventDefault();
      if (target !== undefined) canvas.focus_node(target);
    };
    if (event.key === 'ArrowDown') go(siblings[Math.min(index + 1, siblings.length - 1)]);
    else if (event.key === 'ArrowUp') go(siblings[Math.max(index - 1, 0)]);
    else if (event.key === 'Home') go(siblings[0]);
    else if (event.key === 'End') go(siblings[siblings.length - 1]);
    else if (event.key === 'ArrowRight' && node.child_count > 0) {
      event.preventDefault();
      if (model.is_open(id)) canvas.focus_node(node.children[0]);
      else expand_with_feedback(id);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (model.is_open(id) && node.parent_id !== null) model.collapse(id);
      else if (node.parent_id !== null) canvas.focus_node(node.parent_id);
    }
  }

  const search = create_tree_search({ on_reveal: reveal });

  const collapse_button = button({
    label: 'Collapse All',
    short_label: 'Collapse',
    icon: 'collapse',
    variant: 'secondary',
    on_click: () => {
      const event_id = model.path_to(state.selected_id)[0]?.id ?? model.root_ids[0];
      model.collapse_all(event_id);
      select(event_id);
      canvas?.reveal([event_id]);
    }
  });

  const cards = {
    levels: stat_card('Tree Levels'),
    nodes: stat_card('Total Nodes'),
    players: stat_card('Players Available'),
    picked: stat_card('In Your Delegation')
  };
  let tree_levels = 0;
  const apply_stats = (stats) => {
    tree_levels = stats.levels;
    cards.levels.value.textContent = format_number(stats.levels);
    cards.nodes.value.textContent = format_number(stats.nodes);
    cards.players.value.textContent = format_number(stats.players);
  };
  const stat_row = h('div', { class: 'stat_row' }, ...Object.values(cards).map((card) => card.el));

  const tree_body = h('div', { class: 'tree_body' });
  const tree_note = h('span', null, text('Levels'));
  const tree_card = h('section', { class: 'card tree_card', 'aria-label': 'Tree' }, section_head({ title: 'Tree', note: tree_note }), tree_body);

  const update_picked = () => {
    cards.picked.value.textContent = format_number(picks.get().items.length);
    canvas?.render();
    panel.update();
    pick_bar.update();
  };
  const stop_picks = picks.subscribe(update_picked);
  update_picked();

  view = async_view(tree_body, {
    loader: async () => {
      const data = await fetch_root();
      data.roots.forEach(model.add_root);
      await model.expand(data.roots[0].id);
      return data;
    },
    render_loading: tree_skeleton,
    render: (data) => {
      canvas?.destroy();
      apply_stats(data.stats);
      state.selected_id = data.roots[0].id;
      state.focus_id = data.roots[0].id;
      canvas = create_tree_canvas({
        model,
        state,
        on_activate: activate,
        on_key,
        on_layout: (deepest) => {
          tree_note.textContent = text(`Level ${deepest} of ${tree_levels} open`);
        }
      });
      requestAnimationFrame(() => {
        if (destroyed) return;
        canvas.render();
        panel.update();
        pick_bar.update();
      });
      return canvas.el;
    }
  });

  const layout = h('div', { class: 'tree_layout' }, tree_card, panel.el);
  const toolbar = h('div', { class: 'tree_toolbar' }, search.el, collapse_button);

  container.replaceChildren(
    h(
      'div',
      { class: 'page_stack' },
      page_head({
        title: 'Delegation Tree',
        subtitle: 'Open a sport, pick a role, then choose your players.',
        actions: button({ label: 'View Delegation', short_label: 'Delegation', icon: 'clipboard', variant: 'secondary', href: '/delegation' })
      }),
      stat_row,
      toolbar,
      layout
    ),
    pick_bar.el
  );
  panel.update();

  return () => {
    destroyed = true;
    stop_picks();
    view.destroy();
    canvas?.destroy();
    search.destroy();
    pick_bar.destroy();
  };
}
