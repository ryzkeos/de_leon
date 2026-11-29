import { h } from '../../shared/dom.js';
import { initials } from '../../shared/format.js';

export function avatar(user, size = 'sm') {
  const el = h('span', { class: `avatar avatar_${size}` });
  if (user?.avatar_url) {
    const image = h('img', { class: 'avatar_image', src: user.avatar_url, alt: '', width: '96', height: '96' });
    image.addEventListener('error', () => el.replaceChildren(initials(user)));
    el.append(image);
  } else {
    el.textContent = initials(user);
  }
  return el;
}
