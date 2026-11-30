import { h, text } from '../../shared/dom.js';
import { icon } from '../../shared/icons.js';
import { full_name, or_placeholder } from '../../shared/format.js';
import { avatar } from '../common/avatar.js';

export function profile_menu({ on_logout, on_navigate }) {
  const popout_id = 'profile_popout';
  const trigger = h('button', { class: 'profile_trigger', type: 'button', id: 'profile_trigger', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-controls': popout_id });
  const summary = h('div', { class: 'profile_summary' });

  const home_item = h('a', { class: 'menu_item', role: 'menuitem', href: '/', data_link: true, tabindex: '-1' }, icon('home'), h('span', null, text('Home')));
  const profile_item = h('a', { class: 'menu_item', role: 'menuitem', href: '/profile', data_link: true, tabindex: '-1' }, icon('user'), h('span', null, text('Profile')));
  const logout_item = h('button', { class: 'menu_item', role: 'menuitem', type: 'button', tabindex: '-1' }, icon('logout'), h('span', null, text('Log Out')));
  const items = [home_item, profile_item, logout_item];

  const popout = h(
    'div',
    { class: 'profile_popout', id: popout_id, hidden: true },
    summary,
    h('div', { class: 'profile_items', role: 'menu', 'aria-labelledby': 'profile_trigger' }, ...items)
  );
  const el = h('div', { class: 'profile_menu' }, trigger, popout);

  const is_open = () => !popout.hidden;

  function open(focus_first = true) {
    popout.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    if (focus_first) items[0].focus();
  }

  function close(return_focus = false) {
    if (!is_open()) return;
    popout.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (return_focus) trigger.focus();
  }

  trigger.addEventListener('click', () => (is_open() ? close(true) : open()));
  trigger.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      open();
    }
  });

  popout.addEventListener('keydown', (event) => {
    const index = items.indexOf(document.activeElement);
    const move = (next) => {
      event.preventDefault();
      items[(next + items.length) % items.length].focus();
    };
    if (event.key === 'ArrowDown') move(index + 1);
    else if (event.key === 'ArrowUp') move(index - 1);
    else if (event.key === 'Home') move(0);
    else if (event.key === 'End') move(items.length - 1);
    else if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
    } else if (event.key === 'Tab') close(false);
  });

  const on_outside = (event) => {
    if (is_open() && !el.contains(event.target)) close(false);
  };
  document.addEventListener('pointerdown', on_outside);

  popout.addEventListener('click', (event) => {
    if (event.target.closest('a[data-link]')) close(false);
  });
  logout_item.addEventListener('click', () => {
    close(false);
    on_logout();
  });

  function update(user) {
    const name = full_name(user);
    trigger.setAttribute('aria-label', `${name} account menu`);
    trigger.replaceChildren(avatar(user, 'sm'), h('span', { class: 'profile_name' }, name), icon('chevron_down'));
    summary.replaceChildren(
      avatar(user, 'lg'),
      h(
        'div',
        { class: 'profile_summary_text' },
        h('span', { class: 'profile_summary_name', title: name }, name),
        h('span', { class: 'profile_summary_line', title: user.email }, user.email),
        h('span', { class: 'profile_summary_line', title: or_placeholder(user.school) }, text(or_placeholder(user.school)))
      )
    );
  }

  return { el, update, close, destroy: () => document.removeEventListener('pointerdown', on_outside) };
}
