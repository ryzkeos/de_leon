import { h, text } from '../../shared/dom.js';
import { icon } from '../../shared/icons.js';

export function button({
  label,
  short_label,
  icon: icon_name,
  variant = 'secondary',
  type = 'button',
  icon_only = false,
  href,
  on_click,
  disabled = false,
  disabled_reason,
  class: extra_class = '',
  attrs = {}
}) {
  const formatted = text(label);
  const classes = ['btn', `btn_${variant}`, icon_only ? 'btn_icon' : '', extra_class].filter(Boolean).join(' ');
  const props = { class: classes, ...attrs };

  if (href) {
    props.href = href;
    props.data_link = true;
  } else {
    props.type = type;
  }
  if (icon_only) {
    props['aria-label'] = formatted;
    props.title = formatted;
  } else if (short_label) {
    props['aria-label'] = formatted;
  }

  const children = [];
  if (icon_name) children.push(icon(icon_name));
  if (!icon_only) {
    if (short_label) {
      children.push(h('span', { class: 'btn_label_long' }, formatted), h('span', { class: 'btn_label_short' }, text(short_label)));
    } else {
      children.push(h('span', { class: 'btn_label' }, formatted));
    }
  }

  const el = h(href ? 'a' : 'button', props, ...children);
  if (disabled) {
    el.disabled = true;
    el.setAttribute('aria-disabled', 'true');
    if (disabled_reason) el.title = disabled_reason;
  }
  if (on_click) el.addEventListener('click', on_click);

  el.set_loading = (loading) => {
    el.classList.toggle('btn_loading', loading);
    el.toggleAttribute('aria-busy', loading);
    el.disabled = loading;
  };
  return el;
}

export function button_row(...buttons) {
  return h('div', { class: 'row' }, ...buttons);
}
