import { format_text } from './format_text.js';

export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'on') for (const [name, handler] of Object.entries(value)) el.addEventListener(name, handler);
    else if (key === 'value' || key === 'checked') el[key] = value;
    else if (key.startsWith('data_')) el.dataset[key.slice(5)] = value === true ? '' : String(value);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  append_children(el, children);
  return el;
}

export function append_children(parent, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    parent.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

export function text(value) {
  return format_text(value);
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

export function replace_children(el, ...children) {
  clear(el);
  append_children(el, children);
  return el;
}

let id_counter = 0;
export const unique_id = (prefix = 'id') => `${prefix}_${++id_counter}`;

export function focusable_in(root) {
  return [...root.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(
    (el) => !el.hidden && el.offsetParent !== null
  );
}
