import { toast } from './toast.js';

export function bind_form({ form, submit_button, fields, validate, on_submit, invalid_login_field }) {
  let busy = false;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;

    const values = Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field.value]));
    Object.values(fields).forEach((field) => field.set_error(''));

    const problems = validate ? validate(values) : {};
    const names = Object.keys(problems);
    if (names.length > 0) {
      names.forEach((name) => fields[name]?.set_error(problems[name]));
      fields[names[0]]?.input.focus();
      return;
    }

    busy = true;
    submit_button.set_loading(true);
    try {
      await on_submit(values);
    } catch (error) {
      const field_errors = error.fields ? Object.entries(error.fields).filter(([name]) => fields[name]) : [];
      if (field_errors.length > 0) {
        field_errors.forEach(([name, message]) => fields[name].set_error(message));
        fields[field_errors[0][0]].input.focus();
      } else if (error.code === 'invalid_login' && invalid_login_field) {
        fields[invalid_login_field].set_error(error.message);
      } else {
        toast(error.message, 'error');
      }
    } finally {
      busy = false;
      submit_button.set_loading(false);
    }
  });
}
