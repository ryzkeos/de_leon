import { h } from '../../shared/dom.js';

export function table_wrapper({ label, table }) {
  return h('div', { class: 'table_wrapper', role: 'region', 'aria-label': label, tabindex: '0' }, table);
}
