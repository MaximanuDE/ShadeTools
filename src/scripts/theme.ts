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

/** Browser UI color: the media-based <meta> tags only know the OS theme, not the override. */
const themeColors = Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'), (meta) => ({
  meta,
  theme: (meta.media.includes('dark') ? 'dark' : 'light') as Theme,
  color: meta.content,
}));

function syncThemeColor() {
  const override = root.dataset.theme;
  for (const { meta, theme } of themeColors) {
    meta.content = themeColors.find((entry) => entry.theme === (override ?? theme))!.color;
  }
}
syncThemeColor();

function apply(next: Theme) {
  if (next === systemTheme()) {
    delete root.dataset.theme;
    localStorage.removeItem(STORAGE_KEY);
  } else {
    root.dataset.theme = next;
    localStorage.setItem(STORAGE_KEY, next);
  }
  syncThemeColor();
}

/** Radius that covers the whole viewport from (x, y). */
const coverRadius = (x: number, y: number) => Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

function toggle(button: HTMLElement) {
  const next: Theme = effectiveTheme() === 'dark' ? 'light' : 'dark';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduce) {
    apply(next);
    return;
  }

  // The new theme grows as a circle out of the button.
  const rect = button.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const radius = coverRadius(x, y);

  // Marks the transition so CSS swaps the default crossfade for the reveal
  // and lets the incoming sun/moon icon spin in.
  root.toggleAttribute('data-theme-switching', true);
  const transition = document.startViewTransition(() => apply(next));

  transition.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 560, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    })
    // The animation can be skipped (e.g. tab hidden mid-transition); the theme still applies.
    .catch(() => {});
  transition.finished.finally(() => root.removeAttribute('data-theme-switching'));
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')) {
  button.addEventListener('click', () => toggle(button));
}
