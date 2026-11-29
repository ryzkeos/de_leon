export const get_theme = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

export function set_theme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem('sd_theme', theme);
  } catch {
    return;
  }
}

export const toggle_theme = () => set_theme(get_theme() === 'dark' ? 'light' : 'dark');
