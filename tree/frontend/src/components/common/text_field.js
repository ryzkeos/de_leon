import { h, text, unique_id } from '../../shared/dom.js';
import { icon } from '../../shared/icons.js';
import { open_password_help } from './modal.js';

function build_field({ id, label, control, actions = [], extra_class = '' }) {
  const error_id = `${id}_error`;
  const error_slot = h('p', { class: 'text_field_error', id: error_id, 'aria-live': 'polite' });
  const action_count = actions.length;
  const wrapper = h(
    'div',
    { class: `text_field ${extra_class}${action_count ? ` text_field_actions_${action_count}` : ''}`.trim() },
    h('div', { class: 'text_field_control' }, control, h('label', { class: 'text_field_label', for: id }, text(label)), actions.length ? h('div', { class: 'text_field_actions' }, actions) : null),
    error_slot
  );

  control.setAttribute('aria-describedby', error_id);
  const set_error = (message) => {
    error_slot.textContent = message ? text(message) : '';
    wrapper.classList.toggle('text_field_invalid', Boolean(message));
    if (message) control.setAttribute('aria-invalid', 'true');
    else control.removeAttribute('aria-invalid');
  };
  control.addEventListener('input', () => set_error(''));
  control.addEventListener('change', () => set_error(''));
  return { el: wrapper, input: control, set_error, get value() { return control.value; }, set value(next) { control.value = next; } };
}

export function text_field({ name, label, type = 'text', value = '', autocomplete, required = false, max_length, inputmode, disabled = false, actions = [], id = unique_id('field') }) {
  const input = h('input', {
    class: 'text_field_input',
    id,
    name,
    type,
    value,
    placeholder: ' ',
    autocomplete,
    inputmode,
    maxlength: max_length,
    required,
    disabled
  });
  return build_field({ id, label, control: input, actions });
}

export function select_field({ name, label, options, value = '', id = unique_id('field') }) {
  const select = h(
    'select',
    { class: 'text_field_input text_field_select', id, name },
    ...options.map((option) => h('option', { value: option.value, ...(option.value === value ? { selected: true } : {}) }, option.label))
  );
  select.value = value;
  const field = build_field({ id, label, control: select, actions: [], extra_class: 'select_field' });
  field.el.querySelector('.text_field_control').append(h('span', { class: 'text_field_chevron' }, icon('chevron_down')));
  return field;
}

function icon_action(name, label, on_click, pressed) {
  const props = { type: 'button', class: 'text_field_action', 'aria-label': text(label), title: text(label) };
  if (pressed !== undefined) props['aria-pressed'] = String(pressed);
  const el = h('button', props, icon(name));
  el.addEventListener('click', on_click);
  return el;
}

export function password_field({ name, label, autocomplete, show_help = true, id = unique_id('field') }) {
  const input = h('input', { class: 'text_field_input', id, name, type: 'password', placeholder: ' ', autocomplete, maxlength: 128 });
  const eye = icon_action('eye', 'Show Password', () => {
    const revealed = input.type === 'password';
    input.type = revealed ? 'text' : 'password';
    eye.setAttribute('aria-pressed', String(revealed));
    const label_text = text(revealed ? 'Hide Password' : 'Show Password');
    eye.setAttribute('aria-label', label_text);
    eye.title = label_text;
    eye.replaceChildren(icon(revealed ? 'eye_off' : 'eye'));
  }, false);
  const actions = show_help ? [icon_action('help', 'Password Rules', () => open_password_help()), eye] : [eye];
  return build_field({ id, label, control: input, actions });
}

export function search_field({ name, label, id = unique_id('field'), on_submit }) {
  const input = h('input', { class: 'text_field_input', id, name, type: 'search', placeholder: ' ', autocomplete: 'off', maxlength: 60, role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false' });
  const button_el = icon_action('search', 'Search', () => on_submit?.());
  const field = build_field({ id, label, control: input, actions: [button_el], extra_class: 'search_field' });
  return field;
}
