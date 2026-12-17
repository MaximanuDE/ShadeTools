/**
 * Clipboard buttons, wired by event delegation so buttons created later
 * (e.g. password history rows) work too.
 *
 *   <button data-copy data-copy-from="#output">…</button>   copies the target's data-value
 *   <button data-copy data-copy-text="abc">…</button>         copies the literal text
 *
 * A successful copy sets data-state="copied" for a moment and dispatches a
 * bubbling `st:copied` event carrying the copied text.
 */
export interface CopiedDetail {
  text: string;
}

const timers = new WeakMap<HTMLElement, number>();

function announce(message: string) {
  const status = document.getElementById('sr-status');
  if (!status) return;
  status.textContent = '';
  requestAnimationFrame(() => (status.textContent = message));
}

function resolveText(button: HTMLElement): string {
  if (button.dataset.copyText !== undefined) return button.dataset.copyText;
  const target = button.dataset.copyFrom ? document.querySelector<HTMLElement>(button.dataset.copyFrom) : null;
  return target?.dataset.value ?? '';
}

async function copy(button: HTMLElement) {
  const text = resolveText(button);
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    announce(document.documentElement.dataset.copyFailed ?? 'Copy failed');
    return;
  }
  button.dataset.state = 'copied';
  announce(document.documentElement.dataset.copied ?? 'Copied');
  button.dispatchEvent(new CustomEvent<CopiedDetail>('st:copied', { bubbles: true, detail: { text } }));
  clearTimeout(timers.get(button));
  timers.set(
    button,
    window.setTimeout(() => delete button.dataset.state, 1600),
  );
}

document.addEventListener('click', (event) => {
  const button = (event.target as Element | null)?.closest<HTMLElement>('[data-copy]');
  if (button) void copy(button);
});
