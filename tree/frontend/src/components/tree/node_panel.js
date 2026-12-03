import { h, replace_children, text } from '../../shared/dom.js';
import { icon } from '../../shared/icons.js';
import { LEVELS, MAX_LEVEL, level_for_depth } from '../../shared/constants.js';
import { format_number, or_placeholder } from '../../shared/format.js';
import { fetch_details } from '../../services/tree_api.js';
import { button } from '../common/button.js';
import { empty_state } from '../common/states.js';
import { skeleton } from '../common/states.js';
import { node_name } from './tree_canvas.js';
import { session } from '../../state/session.js';
import { open_node_form } from './node_form.js';

const HINTS = {
  event: 'Open a sport type to start.',
  type: 'Open a sport to see its divisions.',
  sport: 'Open a division to see its roles.',
  division: 'Open a role to see its players.',
  role: 'Open a player to see every stat.',
  player: 'Add this player to your delegation.',
  stat: 'Each stat belongs to one player.'
};

function fact_row(label, value) {
  const content = value instanceof Node ? value : or_placeholder(value);
  return h('div', { class: 'fact_row' }, h('dt', { class: 'fact_key' }, text(label)), h('dd', { class: 'fact_value', title: value instanceof Node ? null : or_placeholder(value) }, content));
}

export function create_node_panel({ model, state, on_select, on_toggle_pick, on_created }) {
  const el = h('section', { class: 'card node_panel', 'aria-label': 'Node details' });
  const cache = new Map();
  let request = 0;

  function path_nav(node) {
    const path = model.path_to(node.id);
    const items = path.map((step, index) => {
      const last = index === path.length - 1;
      const label = node_name(step);
      const content = last
        ? h('span', { class: 'path_current', 'aria-current': 'location' }, label)
        : h('button', { type: 'button', class: 'path_link', on: { click: () => on_select(step.id) } }, label);
      return h('li', { class: 'path_item' }, content, last ? null : icon('chevron_right'));
    });
    return h('nav', { class: 'path_nav', 'aria-label': 'Path from the root' }, h('ol', { class: 'plain_list path_list' }, ...items));
  }

  function facts_block(node, details, failed, retry) {
    const level = level_for_depth(node.depth);
    const parent = model.parent_of(node.id);
    const siblings = parent?.children ? parent.children.length - 1 : 0;
    const waiting = h('span', { class: 'fact_wait' }, skeleton('skeleton_inline'));
    const unavailable = 'Unavailable';
    const rows = [
      fact_row('Level', `${node.depth} of ${MAX_LEVEL}`),
      fact_row('Parent', parent ? node_name(parent) : 'None, this is the root'),
      fact_row('Children', format_number(node.child_count)),
      fact_row('Siblings', parent ? format_number(siblings) : 'None'),
      fact_row('Subtree Size', details ? format_number(details.subtree_size) : failed ? unavailable : waiting.cloneNode(true)),
      fact_row('Height', details ? format_number(details.height) : failed ? unavailable : waiting)
    ];
    const block = h('div', { class: 'node_panel_block' }, h('h3', { class: 'node_panel_subhead' }, text(`${level.label} Facts`)), h('dl', { class: 'fact_list' }, ...rows));
    if (failed) block.append(button({ label: 'Try Again', icon: 'refresh', variant: 'secondary', on_click: retry }));
    return block;
  }

  function role_block(node) {
    const used = state.role_count(node.id);
    const total = node.slots || 0;
    const percent = total ? Math.min(100, Math.round((used / total) * 100)) : 0;
    const bar = h('div', { class: 'meter', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(used), 'aria-label': 'Slots used' }, h('span', { class: 'meter_fill', data_percent: percent }));
    bar.firstChild.style.width = `${percent}%`;
    return h('div', { class: 'node_panel_block' }, h('h3', { class: 'node_panel_subhead' }, text('Slots')), bar, h('p', { class: 'node_panel_note' }, text(`${used} of ${total} slots used.`)));
  }

  function event_block(node) {
    const meta = node.meta || {};
    return h('div', { class: 'node_panel_block' }, h('h3', { class: 'node_panel_subhead' }, text('Event Details')), h('dl', { class: 'fact_list' }, fact_row('Venue', meta.venue), fact_row('Dates', meta.dates), fact_row('Host', meta.host)));
  }

  function player_block(node) {
    const meta = node.meta || {};
    const headline = (meta.headline || []).map((stat) => h('div', { class: 'headline_stat' }, h('span', { class: 'headline_value' }, stat.value), h('span', { class: 'headline_label' }, stat.short)));
    return h(
      'div',
      { class: 'node_panel_block' },
      h('h3', { class: 'node_panel_subhead' }, text('Player Profile')),
      h('dl', { class: 'fact_list' }, fact_row('School', meta.school), fact_row('Year Level', meta.year_level), fact_row('Age', meta.age), fact_row('Jersey', meta.jersey !== undefined ? `#${meta.jersey}` : null), fact_row('Height', meta.height_cm ? `${meta.height_cm} cm` : null)),
      h('h3', { class: 'node_panel_subhead' }, text('Key Stats')),
      h('div', { class: 'headline_row' }, ...headline)
    );
  }

  function stat_block(node) {
    return h('div', { class: 'node_panel_block' }, h('div', { class: 'headline_row' }, h('div', { class: 'headline_stat' }, h('span', { class: 'headline_value' }, node.value), h('span', { class: 'headline_label' }, node.unit))));
  }

  function action_block(node) {
    if (node.kind !== 'player') return null;
    const picked = state.is_picked(node.id);
    const role = model.parent_of(node.id);
    const full = !picked && role?.slots && state.role_count(role.id) >= role.slots;
    const action = button({
      label: picked ? 'Remove From Delegation' : 'Add To Delegation',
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
    return h('div', { class: 'node_panel_action' }, h('div', { class: 'row' }, action), full ? h('p', { class: 'node_panel_note' }, text(`${role.name} is full. Remove a player first.`)) : null);
  }

  function admin_block(node) {
    if (!session.get().user?.is_admin) return null;
    const parent = model.parent_of(node.id);
    const add_button = (target, label) => button({ label, icon: 'plus', variant: 'secondary', on_click: () => open_node_form({ parent: target, on_created }) });
    const buttons = [
      node.depth < MAX_LEVEL ? add_button(node, `Add ${level_for_depth(node.depth + 1).label}`) : null,
      parent ? add_button(parent, `Add Another ${level_for_depth(node.depth).label}`) : null
    ].filter(Boolean);
    return h('div', { class: 'node_panel_block' }, h('h3', { class: 'node_panel_subhead' }, text('Admin')), h('div', { class: 'node_panel_admin' }, ...buttons));
  }

  function update() {
    const node = model.get(state.selected_id);
    if (!node) {
      replace_children(el, empty_state({ icon: 'tree', title: 'Select A Node', body: 'Pick any node in the tree to read its details.' }));
      return;
    }
    const level = level_for_depth(node.depth);
    const token = ++request;
    const cached = cache.get(node.id);

    const render_all = (details, failed) => {
      replace_children(
        el,
        h(
          'div',
          { class: 'node_panel_head' },
          h('span', { class: `node_panel_badge level_${node.depth}` }, icon(level.icon)),
          h('div', { class: 'node_panel_title' }, h('h2', { class: 'node_panel_name', title: node_name(node) }, node_name(node)), h('div', { class: 'node_panel_chips' }, h('span', { class: 'chip' }, text(level.label)), h('span', { class: 'chip' }, `Level ${node.depth}`)))
        ),
        path_nav(node),
        facts_block(node, details, failed, () => load()),
        node.kind === 'event' ? event_block(node) : null,
        node.kind === 'role' ? role_block(node) : null,
        node.kind === 'player' ? player_block(node) : null,
        node.kind === 'stat' ? stat_block(node) : null,
        h('p', { class: 'node_panel_hint' }, text(HINTS[node.kind])),
        action_block(node),
        admin_block(node)
      );
    };

    async function load() {
      render_all(null, false);
      try {
        const details = await fetch_details(node.id);
        cache.set(node.id, details);
        if (token === request) render_all(details, false);
      } catch {
        if (token === request) render_all(null, true);
      }
    }

    if (cached) render_all(cached, false);
    else load();
  }

  return { el, update, invalidate: () => cache.clear() };
}
