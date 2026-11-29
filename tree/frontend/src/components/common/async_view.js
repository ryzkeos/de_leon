import { replace_children } from '../../shared/dom.js';
import { error_state } from './states.js';

export function async_view(container, { loader, render, render_loading, is_empty, render_empty }) {
  let token = 0;

  async function load() {
    const current = ++token;
    replace_children(container, render_loading());
    container.setAttribute('aria-busy', 'true');
    try {
      const data = await loader();
      if (current !== token) return;
      container.removeAttribute('aria-busy');
      replace_children(container, is_empty?.(data) ? render_empty(data) : render(data, load));
    } catch (error) {
      if (current !== token) return;
      container.removeAttribute('aria-busy');
      replace_children(container, error_state({ message: error.message, on_retry: load }));
    }
  }

  load();
  return { reload: load, destroy: () => { token += 1; } };
}
