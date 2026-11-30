const key = 'dcr-theme';
let system;
let preference;

function savedTheme() {
  try {
    const value = localStorage.getItem(key);
    return value === 'dark' || value === 'light' ? value : null;
  } catch { return null; }
}

export function isDarkTheme() {
  return document.documentElement.dataset.theme === 'dark';
}

function apply() {
  const theme = preference || (system.matches ? 'dark' : 'light');
  const changed = document.documentElement.dataset.theme !== theme;
  document.documentElement.dataset.theme = theme;
  document.querySelector('[data-theme-switch]')?.setAttribute('aria-checked', String(theme === 'dark'));
  if (changed) window.dispatchEvent(new Event('dcr-theme-change'));
}

export function initializeTheme() {
  system = window.matchMedia('(prefers-color-scheme: dark)');
  preference = savedTheme();
  system.addEventListener('change', apply);
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    preference = savedTheme();
    apply();
  });
  apply();
}

export function bindThemeSwitch() {
  document.querySelector('[data-theme-switch]')?.addEventListener('click', () => {
    preference = isDarkTheme() ? 'light' : 'dark';
    try { localStorage.setItem(key, preference); } catch {}
    apply();
  });
}
