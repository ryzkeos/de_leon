import { h, text, unique_id, focusable_in } from '../../shared/dom.js';
import { icon } from '../../shared/icons.js';
import { button } from './button.js';

const stack = [];

function set_app_inert(value) {
  const app = document.getElementById('app_root');
  if (app) app.inert = value;
}

export function open_modal({ title, body, footer }) {
  const root = document.getElementById('modal_root');
  const trigger = document.activeElement;
  const title_id = unique_id('modal_title');

  const close_button = button({ label: 'Close', icon: 'x', variant: 'ghost', icon_only: true });
  const panel = h(
    'div',
    { class: 'modal_panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': title_id, tabindex: '-1' },
    h('div', { class: 'modal_head' }, h('h2', { class: 'modal_title', id: title_id }, text(title)), close_button),
    h('div', { class: 'modal_body' }, body),
    footer ? h('div', { class: 'modal_footer' }, footer) : null
  );
  const backdrop = h('div', { class: 'modal_backdrop' }, panel);
  const instance = { el: backdrop, closed: false, close };

  function close(result) {
    if (instance.closed) return;
    instance.closed = true;
    stack.splice(stack.indexOf(instance), 1);
    backdrop.remove();
    if (stack.length === 0) set_app_inert(false);
    if (trigger && document.contains(trigger)) trigger.focus();
    instance.on_close?.(result);
  }

  close_button.addEventListener('click', () => close(false));
  backdrop.addEventListener('mousedown', (event) => {
    if (event.target === backdrop) close(false);
  });

  stack.push(instance);
  set_app_inert(true);
  root.append(backdrop);
  const first = panel.querySelector('[data-autofocus]') || focusable_in(panel).find((el) => el !== close_button) || close_button;
  first.focus();
  return instance;
}

document.addEventListener(
  'keydown',
  (event) => {
    const top = stack[stack.length - 1];
    if (!top) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      top.close(false);
      return;
    }
    if (event.key === 'Tab') {
      const items = focusable_in(top.el);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  },
  true
);

export function confirm_dialog({ title, message, confirm_label, danger = false }) {
  return new Promise((resolve) => {
    const cancel = button({ label: 'Cancel', variant: 'secondary' });
    const confirm = button({ label: confirm_label, variant: danger ? 'danger' : 'primary', attrs: { data_autofocus: true } });
    const instance = open_modal({ title, body: h('p', { class: 'modal_message' }, text(message)), footer: h('div', { class: 'row' }, cancel, confirm) });
    instance.on_close = (result) => resolve(result === true);
    cancel.addEventListener('click', () => instance.close(false));
    confirm.addEventListener('click', () => instance.close(true));
  });
}

export function open_password_help() {
  const done = button({ label: 'Got It', variant: 'primary', attrs: { data_autofocus: true } });
  const list = h(
    'ul',
    { class: 'modal_list' },
    h('li', null, text('Use at least 8 characters.')),
    h('li', null, text('Add an uppercase letter.')),
    h('li', null, text('Add a lowercase letter.')),
    h('li', null, text('Add a number.'))
  );
  const instance = open_modal({ title: 'Password Rules', body: list, footer: h('div', { class: 'row' }, done) });
  done.addEventListener('click', () => instance.close(true));
}
