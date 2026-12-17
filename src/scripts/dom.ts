/** Small DOM helpers shared by the tool scripts. */

/** Paints the filled part of a `.range` slider (via CSSOM, so CSP-safe). */
export function syncRangeFill(input: HTMLInputElement) {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const pct = ((Number(input.value) - min) / (max - min)) * 100;
  input.style.setProperty('--fill', `${pct}%`);
}

/** Puts text into an `.output` box and stores it for the copy button. */
export function setOutput(element: HTMLElement, value: string) {
  element.dataset.value = value;
  element.toggleAttribute('data-empty', !value);
  element.textContent = value;
}

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function readStrings<T>(root: HTMLElement): T {
  return JSON.parse(root.dataset.strings ?? '{}') as T;
}

export const format = (template: string, n: number | string) => template.replace('{n}', String(n));
