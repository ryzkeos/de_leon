import { h } from '../shared/dom.js';
import { button } from '../components/common/button.js';
import { text_field, password_field } from '../components/common/text_field.js';
import { bind_form } from '../components/common/form.js';
import { register } from '../state/session.js';
import { set_title } from '../router.js';
import { auth_card } from './auth_card.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function mount_signup_page(container) {
  set_title('Create Account');
  const first_name = text_field({ name: 'first_name', label: 'First Name', autocomplete: 'given-name', max_length: 60 });
  const last_name = text_field({ name: 'last_name', label: 'Last Name', autocomplete: 'family-name', max_length: 60 });
  const email = text_field({ name: 'email', label: 'Email', type: 'email', autocomplete: 'username', max_length: 254 });
  const password = password_field({ name: 'password', label: 'Password', autocomplete: 'new-password' });
  const confirm = password_field({ name: 'confirm', label: 'Confirm Password', autocomplete: 'new-password' });
  const submit = button({ label: 'Create Account', variant: 'primary', type: 'submit' });
  const form = h('form', { novalidate: true }, h('div', { class: 'row row_fields' }, first_name.el, last_name.el), email.el, password.el, confirm.el, h('div', { class: 'row' }, submit));

  bind_form({
    form,
    submit_button: submit,
    fields: { first_name, last_name, email, password, confirm },
    validate: (values) => {
      const problems = {};
      if (!values.first_name.trim()) problems.first_name = 'Enter your first name.';
      if (!values.last_name.trim()) problems.last_name = 'Enter your last name.';
      if (!EMAIL_PATTERN.test(values.email.trim())) problems.email = 'Enter a valid email address.';
      if (values.password.length < 8) problems.password = 'Use at least 8 characters.';
      else if (!/[A-Z]/.test(values.password)) problems.password = 'Add an uppercase letter.';
      else if (!/[a-z]/.test(values.password)) problems.password = 'Add a lowercase letter.';
      else if (!/[0-9]/.test(values.password)) problems.password = 'Add a number.';
      if (values.confirm !== values.password) problems.confirm = 'The passwords do not match.';
      return problems;
    },
    on_submit: (values) =>
      register({ first_name: values.first_name, last_name: values.last_name, email: values.email.trim(), password: values.password })
  });

  container.replaceChildren(
    auth_card({
      title: 'Create Account',
      subtitle: 'Join to build your delegation.',
      form,
      footer: ['Already registered? ', h('a', { href: '/login', data_link: true }, 'Log In')]
    })
  );
  first_name.input.focus();
  return () => {};
}
