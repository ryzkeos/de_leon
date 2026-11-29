import { h, text } from '../../shared/dom.js';
import { icon } from '../../shared/icons.js';
import { button } from './button.js';

export function empty_state({ icon: icon_name = 'info', title, body, action }) {
  return h(
    'div',
    { class: 'empty_state' },
    h('span', { class: 'empty_state_badge' }, icon(icon_name)),
    h('h3', { class: 'empty_state_title' }, text(title)),
    body ? h('p', { class: 'empty_state_body' }, text(body)) : null,
    action || null
  );
}

export function error_state({ message, on_retry }) {
  return h(
    'div',
    { class: 'empty_state error_state', role: 'alert' },
    h('span', { class: 'empty_state_badge empty_state_badge_error' }, icon('alert')),
    h('h3', { class: 'empty_state_title' }, text('Something Went Wrong')),
    h('p', { class: 'empty_state_body' }, text(message || 'Please try again.')),
    on_retry ? button({ label: 'Try Again', icon: 'refresh', variant: 'primary', on_click: on_retry }) : null
  );
}

export function skeleton(class_name = '') {
  return h('span', { class: `skeleton ${class_name}`.trim(), 'aria-hidden': 'true' });
}

export function skeleton_lines(count = 3) {
  return h('div', { class: 'skeleton_lines', role: 'status', 'aria-label': 'Loading' }, ...Array.from({ length: count }, (_, index) => skeleton(index === count - 1 ? 'skeleton_short' : '')));
}
