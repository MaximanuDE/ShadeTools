/**
 * Theme toggle. The page follows the OS by default; clicking flips to the
 * opposite of what's currently shown. An override that matches the OS is
 * dropped again, so the page goes back to following the system.
 */
const STORAGE_KEY = 'theme';
const root = document.documentElement;
const systemDark = matchMedia('(prefers-color-scheme: dark)');

type Theme = 'light' | 'dark';

const systemTheme = (): Theme => (systemDark.matches ? 'dark' : 'light');
const effectiveTheme = (): Theme => (root.dataset.theme as Theme | undefined) ?? systemTheme();

function apply(next: Theme) {
  if (next === systemTheme()) {
    delete root.dataset.theme;
    localStorage.removeItem(STORAGE_KEY);
  } else {
    root.dataset.theme = next;
    localStorage.setItem(STORAGE_KEY, next);
  }
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')) {
  button.addEventListener('click', () => {
    const next: Theme = effectiveTheme() === 'dark' ? 'light' : 'dark';
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !reduce) {
      // The animation can be skipped (e.g. tab hidden mid-transition); the theme still applies.
      document.startViewTransition(() => apply(next)).ready.catch(() => {});
    } else {
      apply(next);
    }
  });
}
