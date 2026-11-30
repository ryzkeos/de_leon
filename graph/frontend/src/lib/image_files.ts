const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/png', 'image/webp'];
const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.jfif', '.png', '.webp'];

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';
export const IMAGE_FORMAT_HINT = 'Use a JPG, PNG or WebP Image.';

export function isAcceptedImage(file: File): boolean {
  const type = file.type.toLowerCase();
  if (ACCEPTED_MIME_TYPES.includes(type)) return true;
  if (type !== '' && type !== 'application/octet-stream') return false;
  const name = file.name.toLowerCase();
  return ACCEPTED_EXTENSIONS.some(extension => name.endsWith(extension));
}
