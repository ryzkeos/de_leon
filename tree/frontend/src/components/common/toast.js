import { h, text } from '../../shared/dom.js';
import { icon } from '../../shared/icons.js';

export function toast(message, kind = 'success') {
  const region = document.getElementById('toast_region');
  if (!region) return;
  const is_error = kind === 'error';
  const el = h(
    'div',
    { class: `toast toast_${kind}`, role: is_error ? 'alert' : 'status' },
    icon(is_error ? 'alert' : 'check_circle'),
    h('span', { class: 'toast_text' }, text(message))
  );
  region.append(el);
  while (region.children.length > 3) region.firstElementChild.remove();
  setTimeout(() => el.remove(), is_error ? 6000 : 3800);
}
