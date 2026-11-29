import { h, text } from '../../shared/dom.js';
import { icon } from '../../shared/icons.js';
import { LEVELS, level_for_depth } from '../../shared/constants.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const DURATION_MS = 240;

const reduce_motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease_out = (t) => 1 - (1 - t) ** 3;

export function node_caption(node) {
  if (node.kind === 'player') {
    const headline = node.meta?.headline || [];
    return headline.slice(0, 2).map((stat) => h('span', { class: 'tree_stat_mini' }, h('b', null, stat.value), ` ${stat.short}`));
  }
  if (node.kind === 'stat') return [`${node.value} ${node.unit}`];
  if (node.child_count === 0) return [];
  const child_level = level_for_depth(node.depth + 1);
  return [`${node.child_count} ${node.child_count === 1 ? child_level.label : child_level.plural}`];
}

export function node_name(node) {
  return node.kind === 'player' ? node.name : text(node.name);
}

export function create_tree_canvas({ model, state, on_activate, on_key, on_layout }) {
  const probe = h('div', { class: 'tree_probe', 'aria-hidden': 'true' });
  const ruler = h('div', { class: 'tree_ruler', 'aria-hidden': 'true' });
  const edge_layer = document.createElementNS(SVG_NS, 'svg');
  edge_layer.setAttribute('class', 'tree_edges');
  edge_layer.setAttribute('aria-hidden', 'true');
  const node_layer = h('div', { class: 'tree_nodes', role: 'tree', 'aria-label': 'Delegation tree' });
  const canvas = h('div', { class: 'tree_canvas' }, probe, ruler, edge_layer, node_layer);
  const viewport = h('div', { class: 'tree_viewport' }, canvas);

  const ruler_cells = LEVELS.map((level) => {
    const cell = h('div', { class: `tree_ruler_cell level_${level.depth}` }, h('span', { class: 'tree_ruler_level' }, `Level ${level.depth}`), h('span', { class: 'tree_ruler_label' }, text(level.label)));
    ruler.append(cell);
    return cell;
  });

  const node_elements = new Map();
  const edge_elements = new Map();
  let drawn = new Map();
  let frame = 0;
  let last_layout = null;

  function read_metrics() {
    const style = getComputedStyle(probe);
    return {
      w: parseFloat(style.width),
      h: parseFloat(style.height),
      gap_x: parseFloat(style.marginLeft),
      gap_y: parseFloat(style.marginTop),
      pad: parseFloat(style.paddingLeft),
      ruler: parseFloat(style.paddingTop)
    };
  }

  function create_node_element(id) {
    const badge = h('span', { class: 'tree_node_badge' });
    const name = h('span', { class: 'tree_node_name' });
    const caption = h('span', { class: 'tree_node_caption' });
    const end = h('span', { class: 'tree_node_end' });
    const el = h('button', { class: 'tree_node', type: 'button', role: 'treeitem', data_id: id, tabindex: '-1' }, badge, h('span', { class: 'tree_node_text' }, name, caption), end);
    el.refs = { badge, name, caption, end };
    el.style.opacity = '0';
    node_layer.append(el);
    node_elements.set(id, el);
    return el;
  }

  function update_node_element(el, node) {
    const level = level_for_depth(node.depth);
    const is_selected = state.selected_id === node.id;
    const open = model.is_open(node.id);
    const picked = node.kind === 'player' && state.is_picked(node.id);
    const siblings = model.siblings_of(node.id);

    el.className = `tree_node level_${node.depth}${is_selected ? ' is_selected' : ''}${picked ? ' is_picked' : ''}${open ? ' is_open' : ''}`;
    el.setAttribute('aria-level', String(node.depth));
    el.setAttribute('aria-selected', String(is_selected));
    el.setAttribute('aria-posinset', String(siblings.indexOf(node.id) + 1));
    el.setAttribute('aria-setsize', String(siblings.length));
    if (node.child_count > 0) el.setAttribute('aria-expanded', String(open));
    else el.removeAttribute('aria-expanded');
    el.toggleAttribute('aria-busy', node.loading);
    el.tabIndex = state.focus_id === node.id ? 0 : -1;

    const name = node_name(node);
    el.title = node.kind === 'stat' ? `${name}: ${node.value} ${node.unit}` : `${name}, ${level.label}`;
    el.refs.badge.replaceChildren(icon(level.icon));
    el.refs.name.textContent = name;
    el.refs.caption.replaceChildren(...node_caption(node).map((part) => (typeof part === 'string' ? document.createTextNode(part) : part)));

    const end = [];
    if (node.loading) end.push(h('span', { class: 'tree_spinner', role: 'status', 'aria-label': 'Loading' }));
    else if (node.failed) end.push(h('span', { class: 'tree_node_flag tree_node_flag_error', title: 'Could not load. Select to try again.' }, icon('alert')));
    else {
      if (picked) end.push(h('span', { class: 'tree_node_tag tree_node_tag_picked' }, icon('check'), 'Picked'));
      if (node.kind === 'role' && node.slots) end.push(h('span', { class: 'tree_node_tag', title: `${state.role_count(node.id)} of ${node.slots} slots used` }, `${state.role_count(node.id)}/${node.slots}`));
      if (node.child_count > 0) end.push(h('span', { class: 'tree_node_chevron' }, icon('chevron_right')));
    }
    el.refs.end.replaceChildren(...end);
  }

  function edge_path(from, to, metrics) {
    const x1 = from.x + metrics.w;
    const y1 = from.y + metrics.h / 2;
    const x2 = to.x;
    const y2 = to.y + metrics.h / 2;
    const bend = (x2 - x1) / 2;
    return `M${x1} ${y1} C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`;
  }

  function paint(positions, opacities, edges, metrics) {
    for (const [id, pos] of positions) {
      const el = node_elements.get(id);
      el.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
      el.style.opacity = String(opacities.get(id) ?? 1);
    }
    const active = new Set(model.path_to(state.selected_id ?? -1).map((node) => node.id));
    for (const [parent, child] of edges) {
      const path = edge_elements.get(child);
      const from = positions.get(parent);
      const to = positions.get(child);
      if (!path || !from || !to) continue;
      path.setAttribute('d', edge_path(from, to, metrics));
      path.setAttribute('class', `tree_edge${active.has(child) ? ' tree_edge_active' : ''}`);
      path.style.opacity = String(opacities.get(child) ?? 1);
    }
  }

  function render() {
    const metrics = read_metrics();
    const result = model.layout(metrics);
    last_layout = { ...result, metrics };
    on_layout?.(result.deepest);
    const visible = new Set(result.order);

    for (const [id, el] of node_elements) {
      if (!visible.has(id)) {
        el.remove();
        node_elements.delete(id);
        drawn.delete(id);
      }
    }
    for (const [child, path] of edge_elements) {
      if (!visible.has(child)) {
        path.remove();
        edge_elements.delete(child);
      }
    }

    const from = new Map();
    const opacity_from = new Map();
    for (const id of result.order) {
      const node = model.get(id);
      let el = node_elements.get(id);
      const is_new = !el;
      if (is_new) el = create_node_element(id);
      update_node_element(el, node);
      if (is_new) {
        const origin = drawn.get(node.parent_id) || result.positions.get(id);
        from.set(id, { ...origin });
        opacity_from.set(id, 0);
      } else {
        from.set(id, { ...(drawn.get(id) || result.positions.get(id)) });
        opacity_from.set(id, Number(el.style.opacity || 1));
      }
    }
    for (const [parent, child] of result.edges) {
      void parent;
      if (!edge_elements.has(child)) {
        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('class', 'tree_edge');
        edge_layer.append(path);
        edge_elements.set(child, path);
      }
    }

    canvas.style.width = `${result.width}px`;
    canvas.style.height = `${result.height}px`;
    edge_layer.setAttribute('width', String(result.width));
    edge_layer.setAttribute('height', String(result.height));
    ruler.style.width = `${result.width}px`;
    ruler_cells.forEach((cell, index) => {
      cell.style.left = `${metrics.pad + index * (metrics.w + metrics.gap_x)}px`;
      cell.style.width = `${metrics.w}px`;
      cell.classList.toggle('is_reached', index + 1 <= result.deepest);
    });
    const selected = model.get(state.selected_id);
    ruler_cells.forEach((cell, index) => cell.classList.toggle('is_current', selected?.depth === index + 1));

    cancelAnimationFrame(frame);
    const target = result.positions;
    if (reduce_motion()) {
      drawn = new Map([...target].map(([id, pos]) => [id, { ...pos }]));
      paint(drawn, new Map(), result.edges, metrics);
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / DURATION_MS, 1);
      const k = ease_out(t);
      const current = new Map();
      const opacities = new Map();
      for (const [id, to] of target) {
        const origin = from.get(id) || to;
        current.set(id, { x: origin.x + (to.x - origin.x) * k, y: origin.y + (to.y - origin.y) * k });
        const o_from = opacity_from.get(id) ?? 1;
        opacities.set(id, o_from + (1 - o_from) * k);
      }
      drawn = current;
      paint(current, opacities, result.edges, metrics);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  function reveal(ids, behavior = 'smooth') {
    if (!last_layout) return;
    const { positions, metrics } = last_layout;
    const boxes = ids.map((id) => positions.get(id)).filter(Boolean);
    if (boxes.length === 0) return;
    const left = Math.min(...boxes.map((p) => p.x));
    const right = Math.max(...boxes.map((p) => p.x + metrics.w));
    const top = Math.min(...boxes.map((p) => p.y));
    const bottom = Math.max(...boxes.map((p) => p.y + metrics.h));
    const margin = metrics.pad;
    const ruler_h = metrics.ruler;

    let next_left = viewport.scrollLeft;
    if (right + margin > next_left + viewport.clientWidth) next_left = right + margin - viewport.clientWidth;
    if (left - margin < next_left) next_left = left - margin;

    let next_top = viewport.scrollTop;
    if (bottom + margin > next_top + viewport.clientHeight) next_top = bottom + margin - viewport.clientHeight;
    if (top - ruler_h - margin < next_top) next_top = top - ruler_h - margin;

    viewport.scrollTo({ left: Math.max(0, next_left), top: Math.max(0, next_top), behavior: reduce_motion() ? 'auto' : behavior });
  }

  node_layer.addEventListener('click', (event) => {
    const el = event.target.closest('.tree_node');
    if (el) on_activate(Number(el.dataset.id));
  });
  node_layer.addEventListener('keydown', (event) => {
    const el = event.target.closest('.tree_node');
    if (el) on_key(event, Number(el.dataset.id));
  });

  const observer = new ResizeObserver(() => {
    if (last_layout) render();
  });
  observer.observe(viewport);

  function focus_node(id) {
    state.focus_id = id;
    node_elements.forEach((el, key) => {
      el.tabIndex = key === id ? 0 : -1;
    });
    node_elements.get(id)?.focus();
  }

  return {
    el: viewport,
    render,
    reveal,
    focus_node,
    element_for: (id) => node_elements.get(id),
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
    }
  };
}
