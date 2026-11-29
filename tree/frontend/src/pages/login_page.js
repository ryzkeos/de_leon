import { h } from '../shared/dom.js';
import { button } from '../components/common/button.js';
import { text_field, password_field } from '../components/common/text_field.js';
import { bind_form } from '../components/common/form.js';
import { login } from '../state/session.js';
import { set_title } from '../router.js';
import { auth_card } from './auth_card.js';

export function mount_login_page(container) {
  set_title('Log In');
  const email = text_field({ name: 'email', label: 'Email', type: 'email', autocomplete: 'username', max_length: 254 });
  const password = password_field({ name: 'password', label: 'Password', autocomplete: 'current-password', show_help: false });
  const submit = button({ label: 'Log In', variant: 'primary', type: 'submit' });
  const form = h('form', { novalidate: true }, email.el, password.el, h('div', { class: 'row' }, submit));

  bind_form({
    form,
    submit_button: submit,
    fields: { email, password },
    invalid_login_field: 'password',
    validate: (values) => {
      const problems = {};
      if (!values.email.trim()) problems.email = 'Enter your email address.';
      if (!values.password) problems.password = 'Enter your password.';
      return problems;
    },
    on_submit: (values) => login({ email: values.email.trim(), password: values.password })
  });

  container.replaceChildren(
    auth_card({
      title: 'Welcome Back',
      subtitle: 'Log in to pick your players.',
      form,
      footer: ['No account yet? ', h('a', { href: '/signup', data_link: true }, 'Create One')]
    })
  );
  email.input.focus();
  return () => {};
}
