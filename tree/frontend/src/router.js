import { h } from './shared/dom.js';
import { session } from './state/session.js';

const routes = new Map();

export function register_route(path, { page, access }) {
  routes.set(path, { page, access });
}

export function set_title(title) {
  document.title = title ? `${title} | Sports Delegation` : 'Sports Delegation';
}

export function navigate(path, { replace = false } = {}) {
  if (path === location.pathname + location.search) return;
  history[replace ? 'replaceState' : 'pushState'](null, '', path);
  window.dispatchEvent(new Event('app_navigate'));
}

export function resolve_route() {
  const { user } = session.get();
  const entry = routes.get(location.pathname) || routes.get('*');
  if (entry.access === 'user' && !user) return { redirect: '/login' };
  if (entry.access === 'guest' && user) return { redirect: '/' };
  return { entry, guest: !user };
}

export function start_links() {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-link]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    event.preventDefault();
    navigate(url.pathname + url.search);
    const main = document.getElementById('main');
    if (main) main.focus({ preventScroll: true });
  });
  window.addEventListener('popstate', () => window.dispatchEvent(new Event('app_navigate')));
}

export const main_element = (class_name) => h('main', { id: 'main', class: class_name, tabindex: '-1' });
