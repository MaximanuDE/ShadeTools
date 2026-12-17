/**
 * Remembers an explicit language choice, so the edge redirect on "/"
 * (worker/index.ts) never overrides it. A preference, not tracking.
 */
document.addEventListener('click', (event) => {
  const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[data-lang-switch]');
  const lang = link?.dataset.langSwitch;
  if (lang) document.cookie = `lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax; Secure`;
});
