import { h, text } from '../shared/dom.js';
import { icon } from '../shared/icons.js';

export function auth_card({ title, subtitle, form, footer }) {
  return h(
    'section',
    { class: 'auth_card', 'aria-labelledby': 'auth_title' },
    h(
      'div',
      { class: 'auth_head' },
      h('span', { class: 'auth_brand' }, icon('tree'), h('span', null, 'Sports Delegation')),
      h('h1', { class: 'auth_title', id: 'auth_title' }, text(title)),
      h('p', { class: 'auth_sub' }, text(subtitle))
    ),
    form,
    h('p', { class: 'auth_foot' }, footer)
  );
}
