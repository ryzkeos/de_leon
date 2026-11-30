const number_format = new Intl.NumberFormat('en-US');
const date_format = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

export const format_number = (value) => (Number.isFinite(Number(value)) ? number_format.format(Number(value)) : '0');

export function format_date(iso) {
  if (!iso) return 'Not Yet';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? 'Not Yet' : date_format.format(date);
}

export function format_file_size(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Not Set';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const full_name = (user) => [user?.first_name, user?.last_name].filter(Boolean).join(' ') || 'Guest';

export function initials(user) {
  const letters = [user?.first_name, user?.last_name].map((part) => (part || '').trim().charAt(0).toUpperCase()).join('');
  return letters || '?';
}

export const or_placeholder = (value, placeholder = 'Not Set') =>
  value === null || value === undefined || value === '' || Number.isNaN(value) ? placeholder : String(value);
