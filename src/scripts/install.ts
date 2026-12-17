/**
 * "Install app" button: Chromium browsers fire `beforeinstallprompt` once
 * ShadeTools is installable (manifest + icons). We keep the event and show
 * our own button instead of the browser's mini-infobar; Safari and Firefox
 * never fire it, so the button simply stays hidden there.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;

const show = (visible: boolean) => {
  for (const item of document.querySelectorAll<HTMLElement>('[data-install-app]')) item.hidden = !visible;
};

addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferred = event as BeforeInstallPromptEvent;
  show(true);
});

addEventListener('appinstalled', () => {
  deferred = null;
  show(false);
});

document.addEventListener('click', async (event) => {
  if (!(event.target as Element | null)?.closest('[data-install-app] button') || !deferred) return;
  const prompt = deferred;
  // A prompt event can only be used once; the browser fires a new one if
  // installing becomes possible again (e.g. after the dialog was dismissed).
  deferred = null;
  show(false);
  await prompt.prompt();
});
