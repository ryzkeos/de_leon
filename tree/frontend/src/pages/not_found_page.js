import { h } from '../shared/dom.js';
import { button } from '../components/common/button.js';
import { empty_state } from '../components/common/states.js';
import { set_title } from '../router.js';

export function mount_not_found_page(container) {
  set_title('Not Found');
  container.replaceChildren(
    h('div', { class: 'page_stack' }, empty_state({ icon: 'search', title: 'Page Not Found', body: 'The page you opened does not exist.', action: button({ label: 'Go Home', icon: 'home', variant: 'primary', href: '/' }) }))
  );
  return () => {};
}
