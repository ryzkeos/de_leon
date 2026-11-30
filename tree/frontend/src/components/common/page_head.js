import { h, text } from '../../shared/dom.js';

export function page_head({ title, subtitle, actions }) {
  return h(
    'div',
    { class: 'page_head' },
    h('div', { class: 'page_head_text' }, h('h1', { class: 'page_head_title' }, text(title)), subtitle ? h('p', { class: 'page_head_subtitle' }, text(subtitle)) : null),
    actions ? h('div', { class: 'page_head_actions' }, actions) : null
  );
}

export function section_head({ title, note }) {
  return h('div', { class: 'section_head' }, h('h2', { class: 'section_head_title' }, text(title)), note ? h('span', { class: 'section_head_note' }, note) : null);
}
