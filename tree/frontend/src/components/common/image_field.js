import { h, text } from '../../shared/dom.js';
import { icon } from '../../shared/icons.js';
import { format_file_size, or_placeholder } from '../../shared/format.js';
import { AVATAR_MAX_BYTES, AVATAR_TYPES } from '../../shared/constants.js';
import { button } from './button.js';
import { confirm_dialog } from './modal.js';
import { toast } from './toast.js';

function info_row(label, value) {
  return h('div', { class: 'image_field_row', title: value }, h('dt', { class: 'image_field_key' }, text(label)), h('dd', { class: 'image_field_value' }, value));
}

export function image_field({ alt, on_upload, on_remove }) {
  const input = h('input', { type: 'file', accept: AVATAR_TYPES.join(','), tabindex: '-1', 'aria-hidden': 'true' });
  const el = h('div', { class: 'image_field' });
  let busy = false;

  input.addEventListener('change', async () => {
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    if (!AVATAR_TYPES.includes(file.type)) return toast('Choose a PNG, JPG or WebP image.', 'error');
    if (file.size > AVATAR_MAX_BYTES) return toast('Choose an image of 2 MB or less.', 'error');
    await run(() => on_upload(file));
  });

  async function run(task) {
    if (busy) return;
    busy = true;
    try {
      await task();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      busy = false;
    }
  }

  function update(user) {
    const choose = (variant, label) => {
      const control = button({ label, icon: 'upload', variant });
      control.addEventListener('click', () => input.click());
      return control;
    };

    if (!user.avatar_url) {
      const choose_button = choose('primary', 'Choose Photo');
      el.replaceChildren(
        input,
        h('div', { class: 'image_field_empty' }, h('span', { class: 'empty_state_badge' }, icon('image')), h('p', null, text('No photo yet. Choose an image to add one.'))),
        h('div', { class: 'row' }, choose_button)
      );
      return;
    }

    const replace = choose('secondary', 'Replace');
    const remove = button({ label: 'Remove', icon: 'trash', variant: 'danger' });
    remove.addEventListener('click', async () => {
      const confirmed = await confirm_dialog({ title: 'Remove Photo', message: 'Your photo will be removed from your profile.', confirm_label: 'Remove Photo', danger: true });
      if (!confirmed) return;
      remove.set_loading(true);
      await run(on_remove);
      remove.set_loading(false);
    });

    el.replaceChildren(
      input,
      h(
        'div',
        { class: 'image_field_card' },
        h('img', { class: 'image_field_preview', src: user.avatar_url, alt, width: '136', height: '136' }),
        h('dl', { class: 'image_field_info' }, info_row('Name', or_placeholder(user.avatar_name)), info_row('Size', format_file_size(user.avatar_size)), info_row('Path', user.avatar_url))
      ),
      h('div', { class: 'row' }, replace, remove)
    );
  }

  return { el, update };
}
