import { h, text } from '../../shared/dom.js';
import { level_for_depth } from '../../shared/constants.js';
import { create_child, create_event } from '../../services/tree_api.js';
import { button } from '../common/button.js';
import { bind_form } from '../common/form.js';
import { open_modal } from '../common/modal.js';
import { text_field } from '../common/text_field.js';
import { node_name } from './tree_canvas.js';

const EXTRA_FIELDS = {
  event: [
    { name: 'venue', label: 'Venue', max_length: 80 },
    { name: 'dates', label: 'Dates', max_length: 60 },
    { name: 'host', label: 'Host', max_length: 80 }
  ],
  role: [{ name: 'slots', label: 'Slots', inputmode: 'numeric', max_length: 2 }],
  player: [
    { name: 'school', label: 'School', max_length: 80 },
    { name: 'year_level', label: 'Year Level', inputmode: 'numeric', max_length: 1 }
  ],
  stat: [
    { name: 'value', label: 'Value', max_length: 20 },
    { name: 'unit', label: 'Short Label', max_length: 10 }
  ]
};

export function open_node_form({ parent, on_created }) {
  const level = level_for_depth(parent ? parent.depth + 1 : 1);
  const specs = [{ name: 'name', label: `${level.label} Name`, max_length: 60 }, ...(EXTRA_FIELDS[level.kind] || [])];
  const fields = Object.fromEntries(specs.map((spec) => [spec.name, text_field({ ...spec, autocomplete: 'off' })]));
  fields.name.input.setAttribute('data-autofocus', '');

  const cancel = button({ label: 'Cancel', variant: 'secondary' });
  const submit = button({ label: `Add ${level.label}`, variant: 'primary', type: 'submit' });
  const form = h(
    'form',
    { class: 'node_form', novalidate: true },
    parent ? h('p', { class: 'modal_message' }, `Under ${node_name(parent)}`) : null,
    ...Object.values(fields).map((field) => field.el),
    h('div', { class: 'row' }, cancel, submit)
  );
  const instance = open_modal({ title: `Add ${level.label}`, body: form });
  cancel.addEventListener('click', () => instance.close(false));

  bind_form({
    form,
    submit_button: submit,
    fields,
    validate: (values) => Object.fromEntries(specs.filter((spec) => !values[spec.name].trim()).map((spec) => [spec.name, text('This field is required.')])),
    on_submit: async (values) => {
      const result = await (parent ? create_child(parent.id, values) : create_event(values));
      instance.close(true);
      await on_created(result);
    }
  });
}
