import { h, text, unique_id } from '../../shared/dom.js';
import { icon } from '../../shared/icons.js';
import { level_for_kind } from '../../shared/constants.js';
import { search_tree } from '../../services/tree_api.js';
import { search_field } from '../common/text_field.js';
import { button } from '../common/button.js';
import { skeleton } from '../common/states.js';
import { node_name } from './tree_canvas.js';

export function create_tree_search({ on_reveal }) {
  const list_id = unique_id('search_results');
  const field = search_field({ name: 'search', label: 'Search Players and Roles', on_submit: () => run(field.input.value) });
  const input = field.input;
  input.setAttribute('aria-controls', list_id);
  const results = h('ul', { class: 'plain_list search_results', id: list_id, role: 'listbox', 'aria-label': 'Search results', hidden: true });
  const el = h('div', { class: 'tree_search' }, field.el, results);

  let timer = 0;
  let controller = null;
  let options = [];
  let active = -1;

  function open_list() {
    results.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function close_list() {
    results.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }

  function set_active(next) {
    options.forEach((option, index) => option.el.setAttribute('aria-selected', String(index === next)));
    active = next;
    if (next >= 0) {
      input.setAttribute('aria-activedescendant', options[next].el.id);
      options[next].el.scrollIntoView({ block: 'nearest' });
    } else input.removeAttribute('aria-activedescendant');
  }

  function message_row(...children) {
    return h('li', { class: 'search_message', role: 'presentation' }, ...children);
  }

  function choose(item) {
    close_list();
    input.value = '';
    input.dispatchEvent(new Event('input'));
    on_reveal(item.node.id);
  }

  function render_results(items) {
    options = [];
    results.replaceChildren();
    if (items.length === 0) {
      results.append(message_row(h('span', null, text('No matches. Try another name.'))));
      return;
    }
    items.forEach((item, index) => {
      const level = level_for_kind(item.node.kind);
      const path = item.path.slice(1).join(' / ');
      const row = h(
        'li',
        { class: 'search_option', role: 'option', id: `${list_id}_${index}`, 'aria-selected': 'false' },
        h('span', { class: `search_badge level_${item.node.depth}` }, icon(level.icon)),
        h('span', { class: 'search_text' }, h('span', { class: 'search_name', title: node_name(item.node) }, node_name(item.node)), h('span', { class: 'search_path', title: path }, path || 'IT Olympics')),
        h('span', { class: 'chip' }, text(level.label))
      );
      row.addEventListener('mousedown', (event) => event.preventDefault());
      row.addEventListener('click', () => choose(item));
      options.push({ el: row, item });
      results.append(row);
    });
  }

  async function run(term) {
    const value = term.trim();
    controller?.abort();
    if (value.length < 2) {
      close_list();
      return;
    }
    controller = new AbortController();
    const current = controller;
    options = [];
    results.replaceChildren(message_row(skeleton('skeleton_inline'), skeleton('skeleton_inline skeleton_short')));
    results.setAttribute('aria-busy', 'true');
    open_list();
    try {
      const items = await search_tree(value, current.signal);
      if (current.signal.aborted) return;
      render_results(items);
    } catch (error) {
      if (current.signal.aborted) return;
      options = [];
      results.replaceChildren(message_row(h('span', null, text(error.message)), button({ label: 'Try Again', icon: 'refresh', variant: 'secondary', on_click: () => run(input.value) })));
    } finally {
      if (!current.signal.aborted) results.removeAttribute('aria-busy');
    }
  }

  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => run(input.value), 250);
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' && options.length) {
      event.preventDefault();
      if (results.hidden) open_list();
      set_active((active + 1) % options.length);
    } else if (event.key === 'ArrowUp' && options.length) {
      event.preventDefault();
      set_active((active - 1 + options.length) % options.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (active >= 0) choose(options[active].item);
      else {
        clearTimeout(timer);
        run(input.value);
      }
    } else if (event.key === 'Escape' && !results.hidden) {
      event.preventDefault();
      close_list();
    }
  });
  input.addEventListener('focus', () => {
    if (options.length && input.value.trim().length >= 2) open_list();
  });

  const on_outside = (event) => {
    if (!el.contains(event.target)) close_list();
  };
  document.addEventListener('pointerdown', on_outside);

  return {
    el,
    destroy() {
      clearTimeout(timer);
      controller?.abort();
      document.removeEventListener('pointerdown', on_outside);
    }
  };
}
