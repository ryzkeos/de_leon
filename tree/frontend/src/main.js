import { h } from './shared/dom.js';
import { icon } from './shared/icons.js';
import { load_session, session } from './state/session.js';
import { load_picks, reset_picks } from './state/picks.js';
import { navigate, register_route, resolve_route, start_links } from './router.js';
import { create_header } from './components/navigation/header.js';
import { error_state } from './components/common/states.js';
import { mount_login_page } from './pages/login_page.js';
import { mount_signup_page } from './pages/signup_page.js';
import { mount_tree_page } from './pages/tree_page.js';
import { mount_delegation_page } from './pages/delegation_page.js';
import { mount_profile_page } from './pages/profile_page.js';
import { mount_not_found_page } from './pages/not_found_page.js';

register_route('/', { page: mount_tree_page, access: 'user' });
register_route('/delegation', { page: mount_delegation_page, access: 'user' });
register_route('/profile', { page: mount_profile_page, access: 'user' });
register_route('/login', { page: mount_login_page, access: 'guest' });
register_route('/signup', { page: mount_signup_page, access: 'guest' });
register_route('*', { page: mount_not_found_page, access: 'any' });

const app_root = document.getElementById('app_root');
let header = null;
let page_cleanup = null;

function dispose_page() {
  page_cleanup?.();
  page_cleanup = null;
}

function render_splash() {
  dispose_page();
  header?.destroy();
  header = null;
  app_root.replaceChildren(h('main', { id: 'main', class: 'app_main app_main_auth' }, h('div', { class: 'splash', role: 'status', 'aria-label': 'Loading' }, icon('tree'))));
}

function render_offline() {
  dispose_page();
  app_root.replaceChildren(h('main', { id: 'main', class: 'app_main app_main_auth' }, error_state({ message: 'The server cannot be reached. Check your connection and try again.', on_retry: boot })));
}

function render_route() {
  const state = session.get();
  if (state.status === 'loading') return render_splash();
  if (state.status === 'offline') return render_offline();

  const resolved = resolve_route();
  if (resolved.redirect) return navigate(resolved.redirect, { replace: true });

  const authed = Boolean(state.user);
  const shell_kind = authed ? 'user' : 'guest';

  dispose_page();
  const needs_shell = !app_root.dataset.shell || app_root.dataset.shell !== shell_kind;
  let main;
  if (needs_shell) {
    header?.destroy();
    header = null;
    const skip = h('a', { class: 'skip_link', href: '#main' }, 'Skip to Content');
    main = h('main', { id: 'main', class: authed ? 'app_main' : 'app_main app_main_auth', tabindex: '-1' });
    if (authed) {
      header = create_header();
      app_root.replaceChildren(skip, header.el, main);
    } else {
      app_root.replaceChildren(main);
    }
    app_root.dataset.shell = shell_kind;
  } else {
    main = document.getElementById('main');
    main.replaceChildren();
  }

  page_cleanup = resolved.entry.page(main, { user: state.user });
  window.scrollTo(0, 0);
}

let was_authed = null;
session.subscribe((state) => {
  const authed = Boolean(state.user);
  if (state.status === 'ready' && was_authed !== authed) {
    was_authed = authed;
    if (authed) load_picks().catch(() => {});
    else reset_picks();
    delete app_root.dataset.shell;
    render_route();
  }
});

window.addEventListener('app_navigate', render_route);
start_links();

async function boot() {
  render_splash();
  await load_session();
  if (session.get().status === 'offline') render_offline();
}

boot();
