import { h, text } from '../shared/dom.js';
import { format_date, full_name, or_placeholder } from '../shared/format.js';
import { SCHOOLS } from '../shared/constants.js';
import { session, set_user } from '../state/session.js';
import { picks } from '../state/picks.js';
import { change_password, remove_avatar, update_profile, upload_avatar } from '../services/profile_api.js';
import { set_title } from '../router.js';
import { page_head, section_head } from '../components/common/page_head.js';
import { button } from '../components/common/button.js';
import { text_field, password_field, select_field } from '../components/common/text_field.js';
import { bind_form } from '../components/common/form.js';
import { image_field } from '../components/common/image_field.js';
import { toast } from '../components/common/toast.js';

function info_row(label, value) {
  return h('div', { class: 'fact_row' }, h('dt', { class: 'fact_key' }, text(label)), h('dd', { class: 'fact_value', title: value }, value));
}

export function mount_profile_page(container) {
  set_title('Profile');
  const user = session.get().user;

  const photo = image_field({
    alt: `Photo of ${full_name(user)}`,
    on_upload: async (file) => {
      set_user(await upload_avatar(file));
      photo.update(session.get().user);
      toast('Your photo was saved.');
    },
    on_remove: async () => {
      set_user(await remove_avatar());
      photo.update(session.get().user);
      toast('Your photo was removed.');
    }
  });
  photo.update(user);

  const first_name = text_field({ name: 'first_name', label: 'First Name', value: user.first_name, autocomplete: 'given-name', max_length: 60 });
  const last_name = text_field({ name: 'last_name', label: 'Last Name', value: user.last_name, autocomplete: 'family-name', max_length: 60 });
  const email = text_field({ name: 'email', label: 'Email', value: user.email, disabled: true });
  const school = select_field({ name: 'school', label: 'School or College', value: user.school, options: [{ value: '', label: 'Not Set' }, ...SCHOOLS.map((name) => ({ value: name, label: name }))] });
  const phone = text_field({ name: 'phone', label: 'Phone', type: 'tel', value: user.phone, autocomplete: 'tel', inputmode: 'tel', max_length: 30 });
  const save = button({ label: 'Save Changes', icon: 'check', variant: 'primary', type: 'submit' });
  const details_form = h('form', { novalidate: true }, h('div', { class: 'row row_fields' }, first_name.el, last_name.el), email.el, school.el, phone.el, h('div', { class: 'row' }, save));

  bind_form({
    form: details_form,
    submit_button: save,
    fields: { first_name, last_name, school, phone },
    validate: (values) => {
      const problems = {};
      if (!values.first_name.trim()) problems.first_name = 'Enter your first name.';
      if (!values.last_name.trim()) problems.last_name = 'Enter your last name.';
      if (values.phone && !/^[0-9+()\-\s]{7,30}$/.test(values.phone)) problems.phone = 'Use digits, spaces, plus or dashes.';
      return problems;
    },
    on_submit: async (values) => {
      set_user(await update_profile(values));
      toast('Your profile was saved.');
    }
  });

  const current = password_field({ name: 'current_password', label: 'Current Password', autocomplete: 'current-password', show_help: false });
  const next = password_field({ name: 'new_password', label: 'New Password', autocomplete: 'new-password' });
  const confirm = password_field({ name: 'confirm', label: 'Confirm New Password', autocomplete: 'new-password' });
  const change = button({ label: 'Change Password', icon: 'check', variant: 'primary', type: 'submit' });
  const password_form = h('form', { novalidate: true }, current.el, next.el, confirm.el, h('div', { class: 'row' }, change));

  bind_form({
    form: password_form,
    submit_button: change,
    fields: { current_password: current, new_password: next, confirm },
    validate: (values) => {
      const problems = {};
      if (!values.current_password) problems.current_password = 'Enter your current password.';
      if (values.new_password.length < 8) problems.new_password = 'Use at least 8 characters.';
      else if (!/[A-Z]/.test(values.new_password)) problems.new_password = 'Add an uppercase letter.';
      else if (!/[a-z]/.test(values.new_password)) problems.new_password = 'Add a lowercase letter.';
      else if (!/[0-9]/.test(values.new_password)) problems.new_password = 'Add a number.';
      if (values.confirm !== values.new_password) problems.confirm = 'The passwords do not match.';
      return problems;
    },
    on_submit: async (values) => {
      await change_password({ current_password: values.current_password, new_password: values.new_password });
      [current, next, confirm].forEach((field) => {
        field.value = '';
      });
      toast('Your password was changed.');
    }
  });

  const account_rows = h('dl', { class: 'fact_list' });
  const refresh_account = () => {
    const now = session.get().user;
    account_rows.replaceChildren(info_row('Email', now.email), info_row('Member Since', format_date(now.created_at)), info_row('Last Login', format_date(now.last_login_at)), info_row('Players Picked', String(picks.get().items.length)), info_row('School', or_placeholder(now.school)));
  };
  refresh_account();
  const stops = [session.subscribe(refresh_account), picks.subscribe(refresh_account)];

  container.replaceChildren(
    h(
      'div',
      { class: 'page_stack' },
      page_head({ title: 'Profile', subtitle: 'Manage your photo and account details.' }),
      h(
        'div',
        { class: 'card_row' },
        h('section', { class: 'card', 'aria-label': 'Profile photo' }, section_head({ title: 'Photo', note: 'PNG, JPG or WebP, 2 MB max' }), photo.el),
        h('section', { class: 'card', 'aria-label': 'Account details' }, section_head({ title: 'Details' }), details_form)
      ),
      h(
        'div',
        { class: 'card_row' },
        h('section', { class: 'card', 'aria-label': 'Password' }, section_head({ title: 'Password' }), password_form),
        h('section', { class: 'card', 'aria-label': 'Account summary' }, section_head({ title: 'Account' }), account_rows)
      )
    )
  );
  return () => stops.forEach((stop) => stop());
}
